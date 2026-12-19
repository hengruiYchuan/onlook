import { app } from 'electron';
import { LOCALES, resolveLocale, setLocale, systemLocale, type Locale } from '@studio/i18n';
import { log } from '../log/index.js';
import { devSwitches } from '../env/dev-switches.js';
import { settingsLocale } from '../settings/state.js';

/** The language this build opens in when nobody chose one and the system asks for nothing it follows. */
const DEFAULT_LOCALE: Locale = 'zh-CN';

function forcedLocale(): Locale | undefined {
  return resolveLocale({ override: devSwitches.locale, preferred: [], supported: LOCALES });
}

/**
 * Before `ready`: Chromium reads `--lang` only at startup, and `pseudo` is no language Chromium has.
 * Only the switch, never the stored choice: this runs before main pins `userData`, so reading settings here would read another profile's.
 */
export function applyChromiumLanguage(): void {
  const forced = forcedLocale();
  if (forced !== undefined && forced !== 'pseudo') app.commandLine.appendSwitch('lang', forced);
}

/** After `primeFlags` and before the first view: every view reads the choice once, as it loads. */
export function chooseLocale(): void {
  const override = devSwitches.locale;
  const forced = forcedLocale();
  const chosen = settingsLocale();
  const locale = forced ?? chosen ?? systemLocale(app.getPreferredSystemLanguages()) ?? DEFAULT_LOCALE;
  setLocale(locale);
  const logger = log('locale');
  if (override !== undefined && override.trim() !== '' && forced === undefined) {
    logger.warn('STUDIO_LOCALE names no supported language', { supported: LOCALES.join(',') });
  }
  logger.info('language chosen', {
    locale,
    source: forced !== undefined ? 'override' : chosen !== undefined ? 'settings' : locale === DEFAULT_LOCALE ? 'default' : 'system',
  });
}
