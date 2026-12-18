import { describe, expect, it } from 'vitest';
import { GNOME_LIBSECRET_BACKEND, preferredPasswordStore } from './linux-keyring';

const exists = (): boolean => true;
const missing = (): boolean => false;

describe('preferredPasswordStore', () => {
  it('uses gnome-libsecret on Linux when the keyring control socket exists', () => {
    expect(
      preferredPasswordStore({
        platform: 'linux',
        env: {},
        uid: 1000,
        keyringSocketExists: exists,
      }),
    ).toBe(GNOME_LIBSECRET_BACKEND);
  });

  it('honours GNOME_KEYRING_CONTROL instead of the default directory', () => {
    let probed = '';
    const result = preferredPasswordStore({
      platform: 'linux',
      env: { GNOME_KEYRING_CONTROL: '/custom/keyring' },
      uid: 1000,
      keyringSocketExists: (path) => {
        probed = path;
        return true;
      },
    });

    expect(probed).toBe('/custom/keyring/control');
    expect(result).toBe(GNOME_LIBSECRET_BACKEND);
  });

  it('leaves the choice to Chromium when no keyring socket is present', () => {
    expect(
      preferredPasswordStore({
        platform: 'linux',
        env: {},
        uid: 1000,
        keyringSocketExists: missing,
      }),
    ).toBeUndefined();
  });

  it('does nothing when the uid is unknown and no control directory is set', () => {
    expect(preferredPasswordStore({ platform: 'linux', env: {}, uid: undefined })).toBeUndefined();
  });

  it('does nothing on macOS and Windows', () => {
    for (const platform of ['darwin', 'win32'] as const) {
      expect(
        preferredPasswordStore({ platform, env: {}, uid: 1000, keyringSocketExists: exists }),
      ).toBeUndefined();
    }
  });
});
