import { afterEach, describe, expect, it } from 'bun:test';
import { activeLocale, setLocale } from '@studio/i18n';
import { cleanupTempFixtures, makeStateRoot } from '@studio/fixtures';

const { chooseLocale } = await import('./index.js');
const { resetSettingsCache, setSettingsLocale } = await import('../settings/state.js');
const electron = (await import('electron')) as unknown as { app: Record<string, unknown> };

const saved = { STUDIO_STATE_ROOT: process.env['STUDIO_STATE_ROOT'], STUDIO_LOCALE: process.env['STUDIO_LOCALE'] };

function preferred(languages: string[]): void {
  electron.app['getPreferredSystemLanguages'] = (): string[] => languages;
}

/** An isolated profile, so the suite never reads or writes the machine's own settings. */
function useOwnStateRoot(name: string): void {
  process.env['STUDIO_STATE_ROOT'] = makeStateRoot({ name });
  delete process.env['STUDIO_LOCALE'];
  resetSettingsCache();
}

afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  resetSettingsCache();
  setLocale(undefined);
  cleanupTempFixtures();
});

describe('the language the app opens in', () => {
  it('opens in Simplified Chinese when nobody chose and the system asks for nothing it follows', () => {
    useOwnStateRoot('locale-default');
    preferred(['de-DE', 'fr-FR']);
    chooseLocale();
    expect(activeLocale()).toBe('zh-CN');
  });

  it('opens in Simplified Chinese on a system that ranks English first', () => {
    useOwnStateRoot('locale-default-english');
    preferred(['en-GB', 'ja-JP']);
    chooseLocale();
    expect(activeLocale()).toBe('zh-CN');
  });

  it('still follows a system set to Japanese', () => {
    useOwnStateRoot('locale-system-ja');
    preferred(['ja-JP', 'en-US']);
    chooseLocale();
    expect(activeLocale()).toBe('ja');
  });

  it('lets a stored choice beat both the default and the system', () => {
    useOwnStateRoot('locale-stored');
    preferred(['ja-JP']);
    setSettingsLocale('en');
    chooseLocale();
    expect(activeLocale()).toBe('en');
  });

  it('lets STUDIO_LOCALE beat a stored choice', () => {
    useOwnStateRoot('locale-override');
    preferred(['ja-JP']);
    setSettingsLocale('en');
    process.env['STUDIO_LOCALE'] = 'zh-CN';
    chooseLocale();
    expect(activeLocale()).toBe('zh-CN');
  });
});
