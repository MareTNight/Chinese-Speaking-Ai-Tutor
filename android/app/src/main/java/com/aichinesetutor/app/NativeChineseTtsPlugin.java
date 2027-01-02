package com.aichinesetutor.app;

import android.Manifest;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Comparator;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import okio.ByteString;
import org.json.JSONObject;

/**
 * Native Android Chinese TTS & Microphone Permission Plugin:
 * 1. Fish Audio (Voice Kafka & s3-pro-free / s3-pro) — direct HTTPS POST, zero CORS.
 * 2. Microsoft Edge Neural TTS (Free 5 native Mandarin voices) — direct OkHttp WebSocket
 *    with Sec-MS-GEC v2 checksum & local MP3 LRU cache, zero CORS.
 * 3. Offline Android TextToSpeech (Locale.SIMPLIFIED_CHINESE) — zero-network fallback.
 */
@CapacitorPlugin(
    name = "NativeChineseTts",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class NativeChineseTtsPlugin extends Plugin {

    private static final String KAFKA_FISH_REF = "4c0be7e14fa24928b4f2541ca49b57d0";
    private static final String DEFAULT_EDGE_VOICE = "zh-CN-XiaoxiaoNeural";
    private static final String TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
    private static final String EDGE_WSS_URL =
        "wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1";
    private static final String EDGE_SEC_MS_GEC_VERSION = "2-143.0.3650.96";
    private static final String EDGE_COPYRIGHT =
        "Copyright (C) Microsoft Corporation. All rights reserved.";
    private static final String EDGE_USER_AGENT =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0";
    private static final String EDGE_ORIGIN =
        "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold";
    private static final byte[] AUDIO_DELIM_BYTES =
        "Path:audio\r\n".getBytes(StandardCharsets.UTF_8);
    private static final Pattern VOICE_LANG_PATTERN = Pattern.compile("\\b[a-z]{2}-[A-Z]{2}\\b");
    private static final int MAX_CACHE_FILES = 160;

    private static final int SWAP1_WORD = 0xEF0569FB;
    private static final int SWAP1_SUM = 0x76F50F34;
    private static final int SWAP1_PRODUCT = 0xC3EFEA97;
    private static final int SWAP2_WORD = 0xC31713DB;
    private static final int SWAP2_SUM = 0x1881CE3C;
    private static final int SWAP2_PRODUCT = 0x35BD1EC9;
    private static final int[] MIX_FIRST = new int[] {
        0xCF98B111, 0x87085B9F, 0x12CEB96D, 0x257E1D83
    };
    private static final int[] MIX_SECOND = new int[] {
        0xA27416F5, 0xD38396FF, 0x7C932B89, 0xBFA49F69
    };

    private static volatile long clockOffsetMs = 0L;

    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final OkHttpClient httpClient = new OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(12, TimeUnit.SECONDS)
        .build();

    private TextToSpeech offlineTts;
    private volatile boolean offlineTtsReady = false;

    @Override
    public void load() {
        super.load();
        try {
            offlineTts = new TextToSpeech(getContext(), status -> {
                if (status == TextToSpeech.SUCCESS && offlineTts != null) {
                    int res = offlineTts.setLanguage(Locale.SIMPLIFIED_CHINESE);
                    offlineTtsReady =
                        res != TextToSpeech.LANG_MISSING_DATA &&
                        res != TextToSpeech.LANG_NOT_SUPPORTED;
                }
            });
        } catch (Exception ignored) {
            offlineTtsReady = false;
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (offlineTts != null) {
            try {
                offlineTts.stop();
                offlineTts.shutdown();
            } catch (Exception ignored) {
            }
            offlineTts = null;
        }
        executor.shutdownNow();
    }

    @PluginMethod
    public void ensureMicPermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("microphone", call, "micPermissionCallback");
    }

    @PermissionCallback
    private void micPermissionCallback(PluginCall call) {
        boolean granted = getPermissionState("microphone") == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void synthesize(PluginCall call) {
        String rawText = call.getString("text", "");
        final String cleanText = rawText == null ? "" : rawText.trim();
        if (cleanText.isEmpty()) {
            call.reject("TTS text is empty.");
            return;
        }

        final String provider = call.getString("provider", "edge-neural");
        final String edgeVoiceRaw = call.getString("edgeVoice", DEFAULT_EDGE_VOICE);
        final String edgeVoice =
            (edgeVoiceRaw == null || edgeVoiceRaw.trim().isEmpty())
                ? DEFAULT_EDGE_VOICE
                : edgeVoiceRaw.trim();
        final Double rawRateObj = call.getDouble("rate", 1.0);
        final double rawRate = rawRateObj != null ? rawRateObj : 1.0;
        final double rate = Math.max(0.5, Math.min(1.5, Double.isNaN(rawRate) ? 1.0 : rawRate));
        final String fishApiKey = call.getString("fishApiKey", "");
        final String fishRefRaw = call.getString("fishReferenceId", KAFKA_FISH_REF);
        final String fishRef =
            (fishRefRaw == null || fishRefRaw.trim().isEmpty())
                ? KAFKA_FISH_REF
                : fishRefRaw.trim();
        final String fishModelRaw = call.getString("fishModel", "s3-pro-free");
        final String fishModel = "s3-pro".equals(fishModelRaw) ? "s3-pro" : "s3-pro-free";

        executor.execute(() -> {
            File cacheDir = new File(getContext().getCacheDir(), "tts-cache");
            String fallbackNotice = null;

            // 1. Try Fish Audio if selected and key provided
            if ("fish-audio".equals(provider)) {
                String cleanFishKey = fishApiKey == null ? "" : fishApiKey.trim();
                if (!cleanFishKey.isEmpty()) {
                    String fishKey = makeCacheKey("fish", fishModel, fishRef, cleanText);
                    byte[] cached = readCachedBytes(cacheDir, fishKey, ".mp3");
                    if (cached != null) {
                        resolveAudio(
                            call,
                            "audio/mpeg",
                            cached,
                            "fish-audio",
                            KAFKA_FISH_REF.equals(fishRef) ? "Kafka (Fish Audio)" : "Fish Audio",
                            true,
                            null
                        );
                        return;
                    }
                    try {
                        byte[] fishBuf = synthesizeFishAudio(cleanText, cleanFishKey, fishRef, fishModel);
                        writeCachedBytes(cacheDir, fishKey, ".mp3", fishBuf);
                        resolveAudio(
                            call,
                            "audio/mpeg",
                            fishBuf,
                            "fish-audio",
                            KAFKA_FISH_REF.equals(fishRef) ? "Kafka (Fish Audio)" : "Fish Audio",
                            false,
                            null
                        );
                        return;
                    } catch (Exception e) {
                        fallbackNotice =
                            (e.getMessage() != null ? e.getMessage() : "Fish Audio error") +
                            " Switched to Microsoft Edge Neural Chinese voice.";
                    }
                } else {
                    fallbackNotice =
                        "Fish Audio API Key not configured yet; using Microsoft Edge Neural voice.";
                }
            }

            // 2. Microsoft Edge Neural TTS (Free, native Mandarin voices)
            String rateKey = String.format(Locale.US, "%.2f", rate);
            String edgeCacheKey = makeCacheKey("edge", edgeVoice, rateKey, cleanText);
            byte[] cachedEdge = readCachedBytes(cacheDir, edgeCacheKey, ".mp3");
            if (cachedEdge != null) {
                resolveAudio(call, "audio/mpeg", cachedEdge, "edge-neural", edgeVoice, true, fallbackNotice);
                return;
            }

            try {
                byte[] edgeBuf = synthesizeEdgeNeural(cleanText, edgeVoice, rate, true);
                writeCachedBytes(cacheDir, edgeCacheKey, ".mp3", edgeBuf);
                resolveAudio(call, "audio/mpeg", edgeBuf, "edge-neural", edgeVoice, false, fallbackNotice);
                return;
            } catch (Exception edgeErr) {
                // 3. Offline Android TextToSpeech fallback (works without internet!)
                try {
                    byte[] wavBuf = synthesizeOfflineAndroidTts(cleanText, (float) rate);
                    String notice =
                        "Edge Neural unavailable (" +
                        (edgeErr.getMessage() != null ? edgeErr.getMessage() : "offline") +
                        "). Using Android built-in Chinese voice.";
                    resolveAudio(call, "audio/wav", wavBuf, "edge-neural", "Android zh-CN", false, notice);
                } catch (Exception offlineErr) {
                    call.reject(
                        "TTS synthesis failed: " +
                        (edgeErr.getMessage() != null ? edgeErr.getMessage() : offlineErr.getMessage())
                    );
                }
            }
        });
    }

    private void resolveAudio(
        PluginCall call,
        String mimeType,
        byte[] bytes,
        String providerUsed,
        String voiceUsed,
        boolean cached,
        String fallbackNotice
    ) {
        String b64 = Base64.encodeToString(bytes, Base64.NO_WRAP);
        JSObject ret = new JSObject();
        ret.put("dataUrl", "data:" + mimeType + ";base64," + b64);
        ret.put("providerUsed", providerUsed);
        ret.put("voiceUsed", voiceUsed);
        ret.put("cached", cached);
        if (fallbackNotice != null && !fallbackNotice.isEmpty()) {
            ret.put("fallbackNotice", fallbackNotice);
        }
        call.resolve(ret);
    }

    private byte[] synthesizeFishAudio(
        String text,
        String apiKey,
        String referenceId,
        String model
    ) throws Exception {
        JSONObject payload = new JSONObject();
        payload.put("text", text);
        payload.put("reference_id", referenceId);
        payload.put("format", "mp3");

        RequestBody body = RequestBody.create(
            payload.toString(),
            MediaType.parse("application/json; charset=utf-8")
        );
        Request req = new Request.Builder()
            .url("https://api.fish.audio/v1/tts")
            .header("Authorization", "Bearer " + apiKey)
            .header("model", model)
            .post(body)
            .build();

        try (Response resp = httpClient.newCall(req).execute()) {
            byte[] data = resp.body() != null ? resp.body().bytes() : new byte[0];
            if (!resp.isSuccessful()) {
                int code = resp.code();
                if (code == 401 || code == 403) {
                    throw new IOException("Fish Audio API Key invalid (HTTP " + code + ").");
                }
                if (code == 402 || code == 429) {
                    throw new IOException("Fish Audio quota limit reached (HTTP " + code + ").");
                }
                throw new IOException("Fish Audio HTTP " + code);
            }
            if (data.length < 256) {
                throw new IOException("Fish Audio returned empty audio.");
            }
            return data;
        }
    }

    private byte[] synthesizeEdgeNeural(
        String text,
        String voiceName,
        double rate,
        boolean allowClockRetry
    ) throws Exception {
        String connId = UUID.randomUUID().toString();
        String secMsGec = generateSecMsGec();
        String wsUrl =
            EDGE_WSS_URL +
            "?TrustedClientToken=" + TRUSTED_CLIENT_TOKEN +
            "&Sec-MS-GEC=" + secMsGec +
            "&Sec-MS-GEC-Version=" + EDGE_SEC_MS_GEC_VERSION +
            "&ConnectionId=" + connId;

        String locale = "zh-CN";
        Matcher m = VOICE_LANG_PATTERN.matcher(voiceName);
        if (m.find()) {
            locale = m.group();
        }

        int ratePct = (int) Math.round((rate - 1.0) * 100.0);
        String rateStr = (ratePct >= 0 ? "+" : "") + ratePct + "%";
        String requestId = UUID.randomUUID().toString().replace("-", "");

        String speechConfigFrame =
            "Content-Type:application/json; charset=utf-8\r\n" +
            "Path:speech.config\r\n\r\n" +
            "{\"context\":{\"synthesis\":{\"audio\":{\"metadataoptions\":{\"sentenceBoundaryEnabled\":\"false\",\"wordBoundaryEnabled\":\"false\"},\"outputFormat\":\"audio-24khz-48kbitrate-mono-mp3\"}}}}";

        String ssmlBody =
            "<speak version=\"1.0\" xmlns=\"http://www.w3.org/2001/10/synthesis\" " +
            "xmlns:mstts=\"https://www.w3.org/2001/mstts\" xml:lang=\"" + locale + "\">" +
            "<voice name=\"" + escapeXml(voiceName) + "\">" +
            "<prosody pitch=\"+0Hz\" rate=\"" + rateStr + "\" volume=\"+0%\">" +
            escapeXml(text) +
            "</prosody></voice></speak>";

        String ssmlFrame =
            "X-RequestId:" + requestId + "\r\n" +
            "Content-Type:application/ssml+xml\r\n" +
            "Path:ssml\r\n\r\n" +
            ssmlBody;

        ByteArrayOutputStream audioOut = new ByteArrayOutputStream();
        CountDownLatch latch = new CountDownLatch(1);
        AtomicReference<Throwable> failureRef = new AtomicReference<>();
        AtomicReference<Integer> statusCodeRef = new AtomicReference<>(0);
        AtomicReference<String> serverDateRef = new AtomicReference<>(null);

        Request request = new Request.Builder()
            .url(wsUrl)
            .header("User-Agent", EDGE_USER_AGENT)
            .header("Origin", EDGE_ORIGIN)
            .build();

        WebSocket ws = httpClient.newWebSocket(request, new WebSocketListener() {
            @Override
            public void onOpen(WebSocket webSocket, Response response) {
                webSocket.send(speechConfigFrame);
                webSocket.send(ssmlFrame);
            }

            @Override
            public void onMessage(WebSocket webSocket, String msg) {
                if (msg.contains("Path:turn.end")) {
                    latch.countDown();
                    webSocket.close(1000, "done");
                }
            }

            @Override
            public void onMessage(WebSocket webSocket, ByteString bytes) {
                byte[] raw = bytes.toByteArray();
                int idx = indexOf(raw, AUDIO_DELIM_BYTES);
                if (idx >= 0) {
                    int start = idx + AUDIO_DELIM_BYTES.length;
                    if (start < raw.length) {
                        synchronized (audioOut) {
                            audioOut.write(raw, start, raw.length - start);
                        }
                    }
                }
            }

            @Override
            public void onFailure(WebSocket webSocket, Throwable t, Response response) {
                if (response != null) {
                    statusCodeRef.set(response.code());
                    serverDateRef.set(response.header("Date"));
                }
                failureRef.compareAndSet(null, t);
                latch.countDown();
            }

            @Override
            public void onClosed(WebSocket webSocket, int code, String reason) {
                latch.countDown();
            }
        });

        boolean completed = latch.await(15, TimeUnit.SECONDS);
        ws.cancel();

        if (!completed) {
            throw new IOException("Microsoft Edge Neural TTS timed out.");
        }

        Throwable err = failureRef.get();
        if (err != null && audioOut.size() < 256) {
            Integer status = statusCodeRef.get();
            String serverDate = serverDateRef.get();
            if (allowClockRetry && status != null && status == 403 && serverDate != null) {
                long parsedServerMs = parseHttpDateMs(serverDate);
                if (parsedServerMs > 0) {
                    clockOffsetMs = parsedServerMs - System.currentTimeMillis();
                    return synthesizeEdgeNeural(text, voiceName, rate, false);
                }
            }
            throw new IOException("Edge Neural WebSocket error: " + err.getMessage(), err);
        }

        byte[] result = audioOut.toByteArray();
        if (result.length < 256) {
            throw new IOException("Edge Neural returned empty audio.");
        }
        return result;
    }

    private byte[] synthesizeOfflineAndroidTts(String text, float rate) throws Exception {
        if (offlineTts == null || !offlineTtsReady) {
            throw new IOException("Android offline Chinese TTS not ready.");
        }

        File outFile = new File(
            getContext().getCacheDir(),
            "offline_tts_" + UUID.randomUUID().toString().replace("-", "") + ".wav"
        );
        String utteranceId = UUID.randomUUID().toString();
        CountDownLatch latch = new CountDownLatch(1);
        AtomicReference<Boolean> okRef = new AtomicReference<>(false);

        offlineTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) {}

            @Override
            public void onDone(String id) {
                if (utteranceId.equals(id)) {
                    okRef.set(true);
                    latch.countDown();
                }
            }

            @Override
            public void onError(String id) {
                if (utteranceId.equals(id)) {
                    latch.countDown();
                }
            }
        });

        offlineTts.setSpeechRate(rate);
        Bundle params = new Bundle();
        int queued = offlineTts.synthesizeToFile(text, params, outFile, utteranceId);
        if (queued != TextToSpeech.SUCCESS) {
            outFile.delete();
            throw new IOException("Android TextToSpeech synthesizeToFile failed.");
        }

        boolean done = latch.await(12, TimeUnit.SECONDS);
        try {
            if (!done || !Boolean.TRUE.equals(okRef.get()) || !outFile.exists() || outFile.length() < 64) {
                throw new IOException("Android TextToSpeech produced no audio.");
            }
            return readAllBytes(outFile);
        } finally {
            outFile.delete();
        }
    }

    private static String generateSecMsGec() throws Exception {
        long ticks = (System.currentTimeMillis() + clockOffsetMs) / 1000L + 11644473600L;
        long rounded = ticks - (ticks % 300L);
        long windowsTicks = rounded * 10000000L;
        String input = EDGE_COPYRIGHT + windowsTicks + TRUSTED_CLIENT_TOKEN;
        byte[] message = input.getBytes(StandardCharsets.UTF_8);

        MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
        byte[] digest = sha256.digest(message);
        byte[] checksum = computeCs64(message, digest);

        return toUpperHex(checksum) + "-" + toUpperHex(digest);
    }

    private static byte[] computeCs64(byte[] message, byte[] digest) {
        ByteBuffer digestBuf = ByteBuffer.wrap(digest).order(ByteOrder.LITTLE_ENDIAN);
        int firstKey = digestBuf.getInt(0) | 1;
        int secondKey = digestBuf.getInt(4) | 1;

        int paddedLen = ((message.length + 7) / 8) * 8;
        byte[] padded = new byte[paddedLen];
        System.arraycopy(message, 0, padded, 0, message.length);
        ByteBuffer words = ByteBuffer.wrap(padded).order(ByteOrder.LITTLE_ENDIAN);

        int swapSum = 0;
        int lastSwap = 0;
        int mix = 0;
        int mixSum = 0;

        for (int offset = 0; offset < paddedLen; offset += 8) {
            int firstWord = words.getInt(offset);
            int secondWord = words.getInt(offset + 4);

            int firstSwap = swapTerm(firstWord, firstKey, SWAP1_WORD, SWAP1_SUM, SWAP1_PRODUCT);
            lastSwap = swapTerm(secondWord, secondKey, SWAP2_WORD, SWAP2_SUM, SWAP2_PRODUCT);
            swapSum = swapSum + firstSwap + lastSwap;

            mix = swapAndMultiply((mix + firstWord) * firstKey, MIX_FIRST);
            mixSum = mixSum + mix;
            mix = swapAndMultiply((mix + secondWord) * secondKey, MIX_SECOND);
            mixSum = mixSum + mix;
        }

        byte[] out = new byte[8];
        ByteBuffer outBuf = ByteBuffer.wrap(out).order(ByteOrder.LITTLE_ENDIAN);
        outBuf.putInt(0, lastSwap ^ mix);
        outBuf.putInt(4, swapSum ^ mixSum);
        return out;
    }

    private static int swapTerm(int word, int key, int swappedWord, int swappedSum, int swappedProduct) {
        int sum = (word * key) + (Integer.rotateLeft(word, 16) * swappedWord);
        int product = Integer.rotateLeft(sum, 16) * swappedSum;
        return (Integer.rotateLeft(product, 16) * swappedProduct) + product;
    }

    private static int swapAndMultiply(int value, int[] multipliers) {
        int v = value;
        for (int multiplier : multipliers) {
            v = Integer.rotateLeft(v, 16) * multiplier;
        }
        return v;
    }

    private static String toUpperHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format(Locale.US, "%02X", b & 0xFF));
        }
        return sb.toString();
    }

    private static long parseHttpDateMs(String dateHeader) {
        try {
            SimpleDateFormat fmt = new SimpleDateFormat("EEE, dd MMM yyyy HH:mm:ss zzz", Locale.US);
            fmt.setTimeZone(TimeZone.getTimeZone("GMT"));
            Date parsed = fmt.parse(dateHeader);
            return parsed != null ? parsed.getTime() : -1L;
        } catch (Exception e) {
            return -1L;
        }
    }

    private static String escapeXml(String raw) {
        return raw
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;")
            .replace("'", "&apos;");
    }

    private static int indexOf(byte[] haystack, byte[] needle) {
        outer:
        for (int i = 0; i <= haystack.length - needle.length; i++) {
            for (int j = 0; j < needle.length; j++) {
                if (haystack[i + j] != needle[j]) {
                    continue outer;
                }
            }
            return i;
        }
        return -1;
    }

    private static String makeCacheKey(String... parts) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < parts.length; i++) {
                if (i > 0) sb.append('|');
                sb.append(parts[i]);
            }
            byte[] hash = md.digest(sb.toString().getBytes(StandardCharsets.UTF_8));
            return toUpperHex(hash).substring(0, 32).toLowerCase(Locale.US);
        } catch (Exception e) {
            return String.valueOf(Arrays.hashCode(parts));
        }
    }

    private static byte[] readCachedBytes(File cacheDir, String key, String ext) {
        try {
            File file = new File(cacheDir, key + ext);
            if (file.exists() && file.length() > 256) {
                return readAllBytes(file);
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private static void writeCachedBytes(File cacheDir, String key, String ext, byte[] data) {
        try {
            if (!cacheDir.exists()) {
                cacheDir.mkdirs();
            }
            File file = new File(cacheDir, key + ext);
            try (FileOutputStream fos = new FileOutputStream(file)) {
                fos.write(data);
            }
            File[] files = cacheDir.listFiles((dir, name) -> name.endsWith(".mp3"));
            if (files != null && files.length > MAX_CACHE_FILES) {
                Arrays.sort(files, Comparator.comparingLong(File::lastModified));
                for (int i = 0; i < files.length - MAX_CACHE_FILES; i++) {
                    files[i].delete();
                }
            }
        } catch (Exception ignored) {
        }
    }

    private static byte[] readAllBytes(File file) throws IOException {
        try (FileInputStream fis = new FileInputStream(file);
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = fis.read(buf)) != -1) {
                bos.write(buf, 0, len);
            }
            return bos.toByteArray();
        }
    }
}
