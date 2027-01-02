import type { HanziStrokeData } from '../types/tutor';

let strokeMapPromise: Promise<Record<string, HanziStrokeData> | null> | null = null;

async function loadWebStrokeBundle(): Promise<Record<string, HanziStrokeData> | null> {
  if (strokeMapPromise) return strokeMapPromise;

  strokeMapPromise = (async () => {
    try {
      if (typeof DecompressionStream === 'undefined') return null;
      const res = await fetch('./dictionaries/hanzi-strokes.json.gz');
      if (!res.ok || !res.body) return null;
      const ds = new DecompressionStream('gzip');
      const text = await new Response(res.body.pipeThrough(ds)).text();
      const parsed = JSON.parse(text) as Record<string, HanziStrokeData>;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  })();

  return strokeMapPromise;
}

export async function lookupWebOfflineStrokeData(char: string): Promise<HanziStrokeData | null> {
  const clean = Array.from(char.trim())[0];
  if (!clean) return null;
  const bundle = await loadWebStrokeBundle();
  if (!bundle) return null;
  const found = bundle[clean];
  return found && Array.isArray(found.strokes) && found.strokes.length > 0 ? found : null;
}
