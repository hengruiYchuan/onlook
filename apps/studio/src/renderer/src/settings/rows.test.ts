import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { HarnessId } from '@studio/events';
import { t } from '@studio/i18n';
import { effortLevelsFor } from './derive.js';
import { MODEL_CATALOGS } from './fixtures.js';
import { READINESS, type Readiness } from './readiness.js';
import { DefaultAgentRow, LanguageRow, effortSelectorFor, modelSelectorFor, SETTINGS_TESTIDS } from './rows.js';

describe('DefaultAgentRow', () => {
  const labels: Record<Readiness, string> = {
    ready: 'Ready',
    'not-installed': 'Not installed',
    'not-signed-in': 'Not signed in',
    'sign-in-incomplete': 'Not finished',
    'needs-attention': 'Needs attention',
    checking: 'Checking…',
  };

  for (const agent of ['claude', 'codex'] as const satisfies readonly HarnessId[]) {
    for (const readiness of READINESS) {
      if (agent === 'codex' && readiness === 'sign-in-incomplete') continue;
      it(`${agent} ${readiness} shows its status and action`, () => {
        const markup = renderToStaticMarkup(createElement(DefaultAgentRow, {
          value: agent,
          readiness: { claude: 'sign-in-incomplete', codex: 'not-signed-in', [agent]: readiness },
          onChange: () => {},
          onSetUp: () => {},
        }));
        expect(markup).toContain(`data-readiness="${readiness}"`);
        expect(markup).toContain(labels[readiness]);
        const button = markup.match(/<button\b[^>]*data-testid="settings-agent-setup"[^>]*>[\s\S]*?<\/button>/)?.[0];
        if (readiness === 'ready') {
          expect(button).toBeUndefined();
          return;
        }
        expect(button).toBeDefined();
        const action = agent === 'claude' && readiness === 'not-signed-in'
          ? 'Sign in with Claude'
          : agent === 'claude' && readiness === 'sign-in-incomplete'
            ? 'Continue sign-in'
            : 'Set up';
        expect(button).toContain(action);
        expect(/\sdisabled(?:=|\s|>)/.test(button!)).toBe(readiness === 'checking');
      });
    }
  }
});

describe('modelSelectorFor', () => {
  it('a stored model the catalog no longer lists still shows', () => {
    const view = modelSelectorFor('claude-opus-3-7', MODEL_CATALOGS.codex);
    expect(view.selected).toBe('claude-opus-3-7');
    expect(view.choices.map((choice) => choice.value)).toContain('claude-opus-3-7');
  });
});

describe('effortSelectorFor', () => {
  it('an unknown level shows its wire value', () => {
    const levels = [...effortLevelsFor(MODEL_CATALOGS.codex, 'gpt-5.6'), 'turbo'];
    const view = effortSelectorFor('xhigh', levels);
    expect(view.choices.find((choice) => choice.value === 'turbo')?.label).toBe('turbo');
  });
});

describe('LanguageRow', () => {
  const render = (value: 'en' | 'ja' | 'zh-CN' | undefined, active: 'en' | 'ja' | 'zh-CN') =>
    renderToStaticMarkup(createElement(LanguageRow, { value, active, onChange: () => {} }));

  it('offers every language Settings carries, each naming itself', () => {
    const markup = render('zh-CN', 'zh-CN');
    expect(markup).toContain(t('settings.language.label'));
    expect(markup).toContain(t('settings.language.description'));
    for (const name of ['English', '日本語', '简体中文']) expect(markup).toContain(name);
  });

  it('shows the language the app opened in while nobody has chosen', () => {
    expect(render(undefined, 'zh-CN')).toContain(`data-value="zh-CN"`);
    expect(render(undefined, 'en')).toContain(`data-value="en"`);
  });

  it('shows the stored choice over the one the app opened in', () => {
    expect(render('en', 'zh-CN')).toContain(`data-value="en"`);
  });

  it('offers no developer-only language', () => {
    expect(render('zh-CN', 'zh-CN')).not.toContain('pseudo');
  });

  it('sits in its own section in General Settings', () => {
    const markup = renderToStaticMarkup(createElement(LanguageRow, { value: undefined, active: 'zh-CN', onChange: () => {} }));
    expect(markup).toContain(`data-testid="${SETTINGS_TESTIDS.languageRow}"`);
  });
});
