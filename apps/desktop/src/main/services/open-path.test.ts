import { describe, expect, it, vi } from 'vitest';
import { openPathBounded } from './open-path';

// В тестовом окружении `electron` недоступен — подменяем модуль заглушкой.
// Тесты передают свой `shellImpl`, мок нужен только для безопасного импорта.
vi.mock('electron', () => ({
  shell: { openPath: vi.fn(), showItemInFolder: vi.fn() },
}));

function createShell(openPath: (path: string) => Promise<string>) {
  return { openPath, showItemInFolder: vi.fn() };
}

describe('openPathBounded', () => {
  it('reports success when the shell opens the path', async () => {
    const shellImpl = createShell(async () => '');
    await expect(openPathBounded('/tmp/file.png', { shellImpl })).resolves.toEqual({
      opened: true,
    });
  });

  it('passes through the error string returned by the shell', async () => {
    const shellImpl = createShell(async () => 'Failed to open file');
    await expect(openPathBounded('/tmp/file.png', { shellImpl })).resolves.toEqual({
      opened: false,
      message: 'Failed to open file',
    });
  });

  it('still waits for a slow open that finishes within the timeout', async () => {
    const shellImpl = createShell(
      () => new Promise<string>((resolve) => setTimeout(() => resolve(''), 5)),
    );
    await expect(openPathBounded('/tmp/file.png', { shellImpl, timeoutMs: 200 })).resolves.toEqual({
      opened: true,
    });
    expect(shellImpl.showItemInFolder).not.toHaveBeenCalled();
  });

  it('answers instead of hanging when opening never settles', async () => {
    const shellImpl = createShell(() => new Promise<string>(() => undefined));

    const result = await openPathBounded('/tmp/file.png', { shellImpl, timeoutMs: 10 });

    expect(result.opened).toBe(false);
    expect(result.message).toContain('Превышено время ожидания');
    expect(shellImpl.showItemInFolder).toHaveBeenCalledWith('/tmp/file.png');
  });
});
