import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CedictDictionaryEngine,
  convertCedictPinyin,
  parseCedictLine,
} from '../electron/cedictEngine';

describe('CC-CEDICT offline dictionary engine (Yomitan Longest-Match)', () => {
  it('converts numbered CC-CEDICT pinyin (including u: -> ü and tone placement) accurately', () => {
    expect(convertCedictPinyin('han4 zi4')).toEqual({
      pinyinDisplay: 'hàn zì',
      tones: [4, 4],
    });
    expect(convertCedictPinyin('lu:3 you2')).toEqual({
      pinyinDisplay: 'lǚ yóu',
      tones: [3, 2],
    });
    expect(convertCedictPinyin('xie4 xie5')).toEqual({
      pinyinDisplay: 'xiè xie',
      tones: [4, 5],
    });
    expect(convertCedictPinyin('liu2 xue2')).toEqual({
      pinyinDisplay: 'liú xué',
      tones: [2, 2],
    });
  });

  it('parses standard CC-CEDICT lines including classifiers', () => {
    const entry = parseCedictLine('漢字 汉字 [han4 zi4] /Chinese character/CL:個|个[ge4]/');
    expect(entry).not.toBeNull();
    expect(entry?.traditional).toBe('漢字');
    expect(entry?.simplified).toBe('汉字');
    expect(entry?.pinyinDisplay).toBe('hàn zì');
    expect(entry?.definitions).toEqual(['Chinese character']);
    expect(entry?.classifiers).toEqual(['個|个[ge4]']);
  });

  it('loads the real downloaded CC-CEDICT gzip (>100k entries) and performs Longest-Match lookups', () => {
    const gzPath = path.resolve(
      process.cwd(),
      'resources/dictionaries/cedict_1_0_ts_utf-8_mdbg.txt.gz'
    );
    const engine = new CedictDictionaryEngine();
    const count = engine.loadFromGzipFile(gzPath);

    expect(count).toBeGreaterThan(100_000);
    expect(engine.isLoaded()).toBe(true);

    // Longest-match on "咖啡" starting at index 7 ("咖") inside "请给我一杯冰美式咖啡，谢谢"
    const sentence = '请给我一杯冰美式咖啡，谢谢';
    const kaOffset = sentence.indexOf('咖');
    const lookup = engine.lookupAtOffset(sentence, kaOffset);
    expect(lookup.matchedTerm).toBe('咖啡');
    expect(lookup.matches[0].entries[0].pinyinDisplay).toBe('kā fēi');
    expect(lookup.matches[0].entries[0].definitions.join(' ').toLowerCase()).toContain('coffee');

    // Clicking the 2nd character "啡" of "咖啡" still detects compound "咖啡"
    const feiLookup = engine.lookupAtOffset(sentence, kaOffset + 1);
    expect(feiLookup.matchedTerm).toBe('咖啡');

    // Traditional lookup works too
    const tradLookup = engine.lookupAtOffset('繁體漢字', 2);
    expect(tradLookup.matchedTerm).toBe('漢字');
    expect(tradLookup.matches[0].entries[0].simplified).toBe('汉字');
  }, 25_000);
});
