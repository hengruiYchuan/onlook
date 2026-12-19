// Added in the Onlook Source fork (Apache-2.0); upstream: onlook-dev/onlook.
// The probe certifies the endpoint a chat session would use, so it reads the person's own gateway block the way that session does (MERC-129).
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, expect, mock, test } from 'bun:test';

interface Opened {
  options: Record<string, unknown>;
}

const opened: Opened[] = [];

// Stubbed, so the probe's own options are observed without a child: the real `query` spawns the bundled CLI.
mock.module('@anthropic-ai/claude-agent-sdk', () => ({
  query: ({ options }: { options: Record<string, unknown> }) => {
    opened.push({ options });
    return {
      [Symbol.asyncIterator]: () => ({
        next: async (): Promise<IteratorResult<never, undefined>> => ({ done: true, value: undefined }),
      }),
    };
  },
}));

const { probeConnection } = await import('./connection.js');
const { resetClaudeConfigPlaceForTests } = await import('../claude/config-dir.js');
const { resetUserEnvForTests } = await import('../env/shell-env.js');

const INHERITED_TOKEN = 'inherited-token';

let dir: string;

function probeEnv(): Record<string, string> {
  const env = (opened[0]?.options ?? {})['env'];
  return typeof env === 'object' && env !== null ? (env as Record<string, string>) : {};
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'studio-connection-gateway-'));
  process.env['CLAUDE_CONFIG_DIR'] = dir;
  delete process.env['STUDIO_AGENT_PROBE'];
  resetClaudeConfigPlaceForTests();
  // No login shell in the way: the probe's child env is exactly what this hands it.
  resetUserEnvForTests(async () => undefined, undefined, () => ({ PATH: '/usr/bin', ANTHROPIC_AUTH_TOKEN: INHERITED_TOKEN }));
  opened.length = 0;
});

test("the probe carries the person's gateway block and still loads no setting source", async () => {
  writeFileSync(join(dir, 'settings.json'), JSON.stringify({
    env: { ANTHROPIC_BASE_URL: 'http://127.0.0.1:1', ANTHROPIC_AUTH_TOKEN: 'fixture-token' },
    hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo should-not-run' }] }] },
  }));

  expect(await probeConnection(5)).toEqual({ status: 'ok' });

  const env = probeEnv();
  expect(env['ANTHROPIC_BASE_URL']).toBe('http://127.0.0.1:1');
  expect(env['ANTHROPIC_AUTH_TOKEN']).toBe('fixture-token');
  // The safety intent is unchanged: the user's hooks and MCP servers take no part in the grace period.
  expect(opened[0]?.options['settingSources']).toEqual([]);
  expect(opened[0]?.options['hooks']).toBeUndefined();
});

test('an unreadable or absent settings file leaves the probe env as it was', async () => {
  const bodies: (string | undefined)[] = ['{', 'null', '[]', '{"env":null}', '{}', undefined];
  for (const body of bodies) {
    // The last body is the directory as made: no settings file at all.
    if (typeof body === 'string') writeFileSync(join(dir, 'settings.json'), body);
    opened.length = 0;

    expect(await probeConnection(5)).toEqual({ status: 'ok' });

    expect(probeEnv()['ANTHROPIC_AUTH_TOKEN']).toBe(INHERITED_TOKEN);
    expect(probeEnv()['ANTHROPIC_BASE_URL']).toBeUndefined();
  }
});
