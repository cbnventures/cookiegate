import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { PATTERN_ENV_LINE, PATTERN_LINE_BREAK } from './regex.mjs';

/**
 * Lib - Env File - Is Env Value Tail.
 *
 * Whether the text after a closing quote is empty or a "#" comment, the only
 * tails Nova's Bootstrap.loadEnv accepts.
 *
 * @param {string} tail - Tail.
 *
 * @returns {boolean}
 *
 * @since 0.0.0
 */
function isEnvValueTail(tail) {
  const trimmedTail = tail.trim();

  return trimmedTail === '' || trimmedTail.startsWith('#') === true;
}

/**
 * Lib - Env File - Parse Env Value.
 *
 * Parses a raw .env value the same way Nova's Bootstrap.loadEnv does. Quoted
 * values may hold "#" and may be followed by a "# comment". An unquoted value is
 * kept as written, "#" included. A bad or unclosed quote returns undefined.
 *
 * @param {string} rawValue - Raw value.
 *
 * @returns {string | undefined}
 *
 * @since 0.0.0
 */
function parseEnvValue(rawValue) {
  const trimmedValue = rawValue.trim();

  if (trimmedValue.startsWith('\'') === true) {
    const closingIndex = trimmedValue.indexOf('\'', 1);

    if (closingIndex < 0 || isEnvValueTail(trimmedValue.slice(closingIndex + 1)) === false) {
      return undefined;
    }

    return trimmedValue.slice(1, closingIndex);
  }

  if (trimmedValue.startsWith('"') === false) {
    return trimmedValue;
  }

  let result = '';
  let escaped = false;
  let position = 1;

  for (const character of trimmedValue.slice(1)) {
    position += character.length;

    if (escaped === true) {
      result += (character === '\\' || character === '"') ? character : `\\${character}`;
      escaped = false;

      continue;
    }

    if (character === '\\') {
      escaped = true;

      continue;
    }

    if (character === '"') {
      return (isEnvValueTail(trimmedValue.slice(position)) === true) ? result : undefined;
    }

    result += character;
  }

  return undefined;
}

/**
 * Lib - Env File - Read Env File Value.
 *
 * Reads a key from one .env file the way Nova's Bootstrap.loadEnv would: the
 * first line it accepts for the key wins, and an empty value counts as unset.
 *
 * @param {string} envPath - Env path.
 * @param {string} key     - Key.
 *
 * @returns {string | undefined}
 *
 * @since 0.0.0
 */
export function readEnvFileValue(envPath, key) {
  if (existsSync(envPath) === false) {
    return undefined;
  }

  for (const line of readFileSync(envPath, 'utf-8').split(PATTERN_LINE_BREAK)) {
    const trimmedLine = line.trim();
    const match = trimmedLine.match(PATTERN_ENV_LINE);

    if (
      trimmedLine.startsWith('#') === true
      || match === null
      || match[1] !== key
    ) {
      continue;
    }

    const parsed = parseEnvValue(match[2] ?? '');

    if (parsed !== undefined) {
      return (parsed !== '') ? parsed : undefined;
    }
  }

  return undefined;
}

/**
 * Lib - Env File - Read Token Beside Config.
 *
 * Reads CLOUDFLARE_API_TOKEN from the .env in the same folder as the chosen
 * config.json, then from the shell, so a Worker never borrows another folder's token.
 *
 * @param {string}                             configPath - Config path.
 * @param {Record<string, string | undefined>} env        - Env.
 *
 * @returns {string | undefined}
 *
 * @since 0.0.0
 */
export function readTokenBesideConfig(configPath, env) {
  const fileToken = readEnvFileValue(join(dirname(configPath), '.env'), 'CLOUDFLARE_API_TOKEN');

  if (fileToken !== undefined) {
    return fileToken;
  }

  const shellToken = env['CLOUDFLARE_API_TOKEN'];

  return (shellToken !== undefined && shellToken.trim() !== '') ? shellToken.trim() : undefined;
}

/**
 * Lib - Env File - Build Wrangler Env.
 *
 * Copies the env for a Wrangler child process with the token read beside config.json
 * and, when known, the worker's account ID, so Wrangler never calls /memberships, which
 * needs a permission the documented token doesn't have.
 *
 * @param {Record<string, string | undefined>} baseEnv     - Base env.
 * @param {string | undefined}                 token       - Token.
 * @param {string | undefined}                 [accountId] - Account id.
 *
 * @returns {Record<string, string | undefined>}
 *
 * @since 0.0.0
 */
export function buildWranglerEnv(baseEnv, token, accountId = undefined) {
  const wranglerEnv = { ...baseEnv };

  if (token !== undefined) {
    Reflect.set(wranglerEnv, 'CLOUDFLARE_API_TOKEN', token);
  }

  if (accountId !== undefined && accountId !== '') {
    Reflect.set(wranglerEnv, 'CLOUDFLARE_ACCOUNT_ID', accountId);
  }

  return wranglerEnv;
}

/**
 * Lib - Env File - Build Wrangler Dev Env.
 *
 * The Wrangler env for wrangler dev, which also stops Wrangler from binding the worker
 * .env, and the Cloudflare API token in it, into the local Worker. .dev.vars still works.
 *
 * @param {Record<string, string | undefined>} baseEnv - Base env.
 * @param {string | undefined}                 token   - Token.
 *
 * @returns {Record<string, string | undefined>}
 *
 * @since 0.0.0
 */
export function buildWranglerDevEnv(baseEnv, token) {
  return {
    ...buildWranglerEnv(baseEnv, token),
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
  };
}
