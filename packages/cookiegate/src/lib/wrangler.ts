import { spawnSync } from 'node:child_process';

import { getWranglerCliPath } from './package-runtime.js';

import type {
  Lib_Wrangler_Runner_Deploy_Result,
  Lib_Wrangler_Runner_Deploy_Returns,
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
   * Runs "wrangler deploy --config <tomlPath>" using the packaged Wrangler CLI
   * and returns whether Wrangler exited with status code 0.
   *
   * @param {Lib_Wrangler_Runner_Deploy_TomlPath} tomlPath - Toml path.
   *
   * @returns {Lib_Wrangler_Runner_Deploy_Returns}
   *
   * @since 1.0.0
   */
  public static deploy(tomlPath: Lib_Wrangler_Runner_Deploy_TomlPath): Lib_Wrangler_Runner_Deploy_Returns {
    const result: Lib_Wrangler_Runner_Deploy_Result = spawnSync(process.execPath, [
      getWranglerCliPath(),
      'deploy',
      '--config',
      tomlPath,
    ], {
      encoding: 'utf-8',
      stdio: 'inherit',
    });

    return result['status'] === 0;
  }
}
