import { shell } from 'electron';

/** Сколько ждём открытие файла внешним приложением, прежде чем ответить пользователю. */
export const OPEN_PATH_TIMEOUT_MS = 5_000;

/** Минимальная часть `shell`, нужная для ограниченного открытия (упрощает тесты). */
export interface OpenPathShell {
  openPath(path: string): Promise<string>;
  showItemInFolder(path: string): void;
}

export interface OpenPathResult {
  opened: boolean;
  message?: string;
}

const TIMEOUT = Symbol('open-path-timeout');

/**
 * `shell.openPath` не отклоняется: он возвращает пустую строку при успехе или строку
 * с ошибкой. На Linux он уходит в `xdg-open`, который может ждать внешний
 * просмотрщик (особенно если не запущен `xdg-desktop-portal`) и не завершаться.
 * Тогда обработчик IPC не отвечает, и renderer получает «reply was never sent»
 * (Electron's `ReplyChannel::EnsureReplySent`).
 *
 * Ограничиваем ожидание, чтобы invoke всегда получал ответ. По таймауту открытие не
 * отменяется, но пользователь получает ответ и подсказку: файл показываем в файловом
 * менеджере.
 */
export async function openPathBounded(
  path: string,
  options: { timeoutMs?: number; shellImpl?: OpenPathShell } = {},
): Promise<OpenPathResult> {
  const timeoutMs = options.timeoutMs ?? OPEN_PATH_TIMEOUT_MS;
  const shellImpl = options.shellImpl ?? shell;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMEOUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMEOUT), timeoutMs);
  });

  try {
    const result = await Promise.race([shellImpl.openPath(path), timeout]);
    if (result === TIMEOUT) {
      shellImpl.showItemInFolder(path);
      return {
        opened: false,
        message: 'Превышено время ожидания открытия. Файл показан в файловом менеджере.',
      };
    }
    return result ? { opened: false, message: result } : { opened: true };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
