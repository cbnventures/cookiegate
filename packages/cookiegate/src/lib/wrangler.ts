import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';

import { getWranglerCliPath } from './package-runtime.js';

import type {
  Lib_Wrangler_Runner_Deploy_AccountId,
  Lib_Wrangler_Runner_Deploy_ConfigPath,
  Lib_Wrangler_Runner_Deploy_Result,
  Lib_Wrangler_Runner_Deploy_Returns,
  Lib_Wrangler_Runner_Deploy_Token,
  Lib_Wrangler_Runner_Deploy_TomlPath,
} from '../types/lib/wrangler.d.ts';

/**
 * Wrangler.
 *
 * Project-owned adapter around the packaged Wrangler CLI. Keeps subprocess
 * execution isolated behind one module so deploy logic stays easy to test.
 *
 * @since 1.0.0
 */
export class Runner {
  /**
   * Wrangler - Deploy.
   *
   * Runs "wrangler deploy" with the token and optional account ID only in the subprocess env
   * and returns whether it exited 0. Wrangler reads .env files from its working folder, so
   * it runs in the folder that holds wrangler.toml, never the folder the CLI started in.
   *
   * @param {Lib_Wrangler_Runner_Deploy_TomlPath}  tomlPath    - Toml path.
   * @param {Lib_Wrangler_Runner_Deploy_Token}     token       - Token.
   * @param {Lib_Wrangler_Runner_Deploy_AccountId} [accountId] - Account id.
   *
   * @returns {Lib_Wrangler_Runner_Deploy_Returns}
   *
   * @since 1.0.0
   */
  public static deploy(
    tomlPath: Lib_Wrangler_Runner_Deploy_TomlPath,
    token: Lib_Wrangler_Runner_Deploy_Token,
    accountId?: Lib_Wrangler_Runner_Deploy_AccountId,
  ): Lib_Wrangler_Runner_Deploy_Returns {
    const configPath: Lib_Wrangler_Runner_Deploy_ConfigPath = resolve(tomlPath);
    const result: Lib_Wrangler_Runner_Deploy_Result = spawnSync(process.execPath, [
      getWranglerCliPath(),
      'deploy',
      '--config',
      configPath,
    ], {
      cwd: dirname(configPath),
      encoding: 'utf-8',
      env: {
        ...process.env,
        CLOUDFLARE_API_TOKEN: token,
        ...((accountId !== undefined) ? { CLOUDFLARE_ACCOUNT_ID: accountId } : {}),
      },
      stdio: 'inherit',
    });

    return result['status'] === 0;
  }
}
