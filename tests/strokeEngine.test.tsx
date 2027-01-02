import path from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HanziStrokeEngine } from '../electron/strokeEngine';
import { HanziStrokeViewer } from '../src/components/HanziStrokeViewer';

describe('Offline Hanzi Stroke Engine & 3-in-1 HanziStrokeViewer', () => {
  it('loads the packed offline hanzi-strokes.json.gz (>9,000 characters) and retrieves stroke & median data', () => {
    const gzPath = path.resolve(process.cwd(), 'resources/dictionaries/hanzi-strokes.json.gz');
    const engine = new HanziStrokeEngine();
    const count = engine.loadFromGzipFile(gzPath);

    expect(engine.isLoaded()).toBe(true);
    expect(count).toBeGreaterThan(9000);

    const ni = engine.getStrokeData('你');
    expect(ni).not.toBeNull();
    expect(ni!.strokes.length).toBe(7);
    expect(ni!.medians.length).toBe(7);

    const ka = engine.getStrokeData('咖');
    expect(ka).not.toBeNull();
    expect(ka!.strokes.length).toBe(8);

    const tradHan = engine.getStrokeData('漢');
    expect(tradHan).not.toBeNull();
    expect(tradHan!.strokes.length).toBeGreaterThan(10);
  }, 25_000);

  it('renders HanziStrokeViewer with character tabs for compounds and switches to step-by-step order', async () => {
    const mockStroke = {
      strokes: ['M 100 100 L 200 200', 'M 200 100 L 300 200'],
      medians: [
        [
          [100, 100],
          [200, 200],
        ],
        [
          [200, 100],
          [300, 200],
        ],
      ],
      radStrokes: [0],
    };

    window.desktopRuntime = {
      isDesktopApp: true,
      platform: 'win32',
      getStrokeData: vi.fn().mockResolvedValue(mockStroke),
    };

    render(<HanziStrokeViewer word="咖啡" uiLanguage="vi" />);

    expect(screen.getByRole('button', { name: '咖' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '啡' })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('2 nét')).toBeTruthy();
    });

    // Switch to Steps 1->N tab
    fireEvent.click(screen.getByRole('button', { name: /Thứ tự 1→N/i }));
    expect(screen.getByText(/Nét màu đỏ là nét viết ở bước hiện tại/)).toBeTruthy();

    delete window.desktopRuntime;
  });
});
