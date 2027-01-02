import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MobileBottomNav } from '../src/components/MobileBottomNav';
import { compareSemver } from '../src/services/platformRuntime';
import { WebCedictEngine } from '../src/utils/webCedictEngine';

describe('Android / Mobile runtime & UI parity', () => {
  it('parses offline CC-CEDICT lines in WebCedictEngine and runs Longest-Match lookup', () => {
    const engine = new WebCedictEngine();
    const loaded = engine.loadFromText(
      [
        '# CC-CEDICT sample',
        '咖啡 咖啡 [ka1 fei1] /coffee/CL:杯[bei1]/',
        '咖 咖 [ka1] /coffee (loanword)/',
        '啡 啡 [fei1] /morphine; coffee/',
        '旅遊 旅游 [lu:3 you2] /trip/journey/travel/',
      ].join('\n')
    );

    expect(loaded).toBe(4);
    expect(engine.isLoaded()).toBe(true);

    // Clicking first char of compound 咖啡 matches 2-char compound first
    const hit1 = engine.lookupAtOffset('我喜欢喝咖啡！', 4);
    expect(hit1.matchedTerm).toBe('咖啡');
    expect(hit1.matches[0].entries[0].pinyinDisplay).toBe('kā fēi');
    expect(hit1.matches[0].entries[0].classifiers).toEqual(['杯[bei1]']);

    // Clicking second char 啡 still recovers 2-char compound 咖啡
    const hit2 = engine.lookupAtOffset('我喜欢喝咖啡！', 5);
    expect(hit2.matchedTerm).toBe('咖啡');

    // Correctly converts u: -> ü with tone mark
    const hit3 = engine.lookupAtOffset('去旅游', 1);
    expect(hit3.matchedTerm).toBe('旅游');
    expect(hit3.matches[0].entries[0].pinyinDisplay).toBe('lǚ yóu');
  });

  it('compares semver versions accurately for Android GitHub APK update checks', () => {
    expect(compareSemver('1.1.0', '1.0.1')).toBe(1);
    expect(compareSemver('v1.2.0', '1.1.9')).toBe(1);
    expect(compareSemver('1.1.0', '1.1.0')).toBe(0);
    expect(compareSemver('1.0.1', '1.1.0')).toBe(-1);
  });

  it('renders MobileBottomNav with 5 thumb-friendly tabs, badge count, and mode switching', () => {
    const onModeChange = vi.fn();
    render(
      <MobileBottomNav
        activeMode="shadowing"
        onModeChange={onModeChange}
        notebookCount={12}
        uiLanguage="vi"
      />
    );

    expect(screen.getByText('Shadowing')).toBeTruthy();
    expect(screen.getByText('Nghe')).toBeTruthy();
    expect(screen.getByText('Roleplay')).toBeTruthy();
    expect(screen.getByText('Chat AI')).toBeTruthy();
    expect(screen.getByText('Sổ ôn')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();

    fireEvent.click(screen.getByText('Chat AI'));
    expect(onModeChange).toHaveBeenCalledWith('companion');
  });
});
