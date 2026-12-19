// Modified in the Onlook Source fork (Apache-2.0); upstream: onlook-dev/onlook.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { claudeBinaryPath } from '../agent-host/cli-path.js';
import { type Env, userEnv } from '../env/shell-env.js';
import { log } from '../log/index.js';
import { envWithout } from '../env/child.js';
import { readSwitch } from '../env/dev-switches.js';
import { isWindows } from '../env/platform.js';
import { claudeConfigDir, resetClaudeConfigPlaceForTests } from './config-dir.js';

const logger = log('claude');

/** A child inheriting these reads as nested inside a foreign session. `ANTHROPIC_API_KEY` is absent on purpose (ONL-2186). */
export const STUDIO_SESSION_VARS = [
  'CLAUDE_CODE_ENTRYPOINT',
  'CLAUDECODE',
  'CLAUDE_CODE_MESSAGING_SOCKET',
  'CLAUDE_CODE_MESSAGING_TOKEN',
] as const;

export function scrubStudioSession(env: Env): Env {
  return envWithout(env, STUDIO_SESSION_VARS);
}

/** The sign-in is keyed by this directory, so a setup the person already has is left to resolve its own (ONL-3438). */
export function pinClaudeConfigDir(env: Env, processEnv?: NodeJS.ProcessEnv): Env {
  const dir = claudeConfigDir(env, processEnv);
  return dir === undefined ? envWithout(env, ['CLAUDE_CONFIG_DIR']) : { ...env, CLAUDE_CONFIG_DIR: dir };
}

export async function claudeChildEnv(): Promise<Env> {
  return pinClaudeConfigDir(scrubStudioSession(await userEnv()));
}

/** Where the CLI itself looks: the pinned directory, else the home directory the child is handed. */
function userSettingsPath(env: Env): string {
  const pinned = env['CLAUDE_CONFIG_DIR'];
  if (pinned !== undefined && pinned !== '') return join(pinned, 'settings.json');
  const home = isWindows() ? env['USERPROFILE'] ?? env['HOME'] : env['HOME'] ?? env['USERPROFILE'];
  return join(home ?? homedir(), '.claude', 'settings.json');
}

/**
 * The `env` block of the person's own `settings.json`, and nothing else: a chat session's `settingSources: ['user']` applies
 * it, so a turn that reads none certifies a gateway setup as signed out (MERC-129). Hooks and MCP servers live in other keys
 * and stay unread, so a caller that loads no setting source still runs none of them.
 */
export function userClaudeSettingsEnv(env: Env): Env {
  let block: unknown;
  try {
    block = (JSON.parse(readFileSync(userSettingsPath(env), 'utf8')) as { env?: unknown } | null)?.env;
  } catch {
    return {};
  }
  if (typeof block !== 'object' || block === null || Array.isArray(block)) return {};
  const picked: Env = {};
  for (const [key, value] of Object.entries(block)) {
    if (typeof value === 'string') picked[key] = value;
  }
  return picked;
}

let warnedAboutBin = false;

/** `STUDIO_CLAUDE_BIN` is a harness seat: `process.env`, not the login shell. */
export function claudeBinary(env?: NodeJS.ProcessEnv): string | undefined {
  const override = readSwitch('claudeBin', env);
  if (override) {
    if (!warnedAboutBin) {
      warnedAboutBin = true;
      logger.warn('STUDIO_CLAUDE_BIN is set: the sign-in binary is not the pinned one');
    }
    return override;
  }
  return claudeBinaryPath();
}

export type OpenExternal = (url: string) => Promise<void>;

export function openExternalForClaude(open: OpenExternal, env?: NodeJS.ProcessEnv): OpenExternal {
  if (readSwitch('claudeOpen', env) === '0') {
    return async () => {
      logger.info('STUDIO_CLAUDE_OPEN=0: not opening the sign-in page');
    };
  }
  return open;
}

export function resetClaudeEnvForTests(): void {
  warnedAboutBin = false;
  resetClaudeConfigPlaceForTests();
}
