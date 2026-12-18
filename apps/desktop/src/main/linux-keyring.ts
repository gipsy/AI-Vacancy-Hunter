import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Бэкенд Chromium, работающий через keyring libsecret. */
export const GNOME_LIBSECRET_BACKEND = 'gnome-libsecret';

export interface PreferredPasswordStoreOptions {
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  uid?: number | undefined;
  keyringSocketExists?: (path: string) => boolean;
}

/**
 * Chromium выбирает хранилище паролей по `XDG_CURRENT_DESKTOP`. На незнакомых
 * рабочих столах (Hyprland, Sway, i3) он откатывается к plaintext-бэкенду
 * `basic_text`, где `safeStorage.isEncryptionAvailable()` возвращает false и
 * API-ключ AI не сохраняется.
 *
 * Если в системе поднят keyring libsecret, возвращаем бэкенд, который нужно
 * запросить явно. В остальных случаях возвращаем `undefined` и не мешаем
 * Chromium выбрать самому (например, kwallet в KDE или basic там, где keyring
 * действительно нет).
 */
export function preferredPasswordStore(
  options: PreferredPasswordStoreOptions = {},
): string | undefined {
  const platform = options.platform ?? process.platform;
  if (platform !== 'linux') return undefined;

  const env = options.env ?? process.env;
  const uid = 'uid' in options ? options.uid : process.getuid?.();
  const keyringDir =
    env['GNOME_KEYRING_CONTROL'] ?? (uid === undefined ? undefined : `/run/user/${uid}/keyring`);
  if (!keyringDir) return undefined;

  const socketExists = options.keyringSocketExists ?? existsSync;
  return socketExists(join(keyringDir, 'control')) ? GNOME_LIBSECRET_BACKEND : undefined;
}
