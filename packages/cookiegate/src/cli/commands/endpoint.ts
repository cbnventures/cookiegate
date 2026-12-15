import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { deploymentRecordSchema, isValidHttpsUrl } from '../../lib/schema.js';
import { writeSecretFileSync } from './config-io.js';
import { BUNDLE_DIRECTORY } from './generate.js';

import type {
  Cli_Commands_Endpoint_GetDeploymentRecordPath_ConfigPath,
  Cli_Commands_Endpoint_GetDeploymentRecordPath_Returns,
  Cli_Commands_Endpoint_ReadDeployedUrl_ConfigPath,
  Cli_Commands_Endpoint_ReadDeployedUrl_Parsed,
  Cli_Commands_Endpoint_ReadDeployedUrl_RecordPath,
  Cli_Commands_Endpoint_ReadDeployedUrl_Returns,
  Cli_Commands_Endpoint_ResolveDefaultEndpoint_BaseDomain,
  Cli_Commands_Endpoint_ResolveDefaultEndpoint_Config,
  Cli_Commands_Endpoint_ResolveDefaultEndpoint_ConfigPath,
  Cli_Commands_Endpoint_ResolveDefaultEndpoint_DeployedUrl,
  Cli_Commands_Endpoint_ResolveDefaultEndpoint_Hostname,
  Cli_Commands_Endpoint_ResolveDefaultEndpoint_Returns,
  Cli_Commands_Endpoint_SaveDeployedUrl_ConfigPath,
  Cli_Commands_Endpoint_SaveDeployedUrl_RecordPath,
  Cli_Commands_Endpoint_SaveDeployedUrl_Returns,
  Cli_Commands_Endpoint_SaveDeployedUrl_Url,
} from '../../types/cli/commands/endpoint.d.ts';

/**
 * Endpoint - Get Deployment Record Path.
 *
 * Places deployment.json inside the generated bundle folder beside config.json,
 * so each worker folder remembers its own last live URL outside of Git.
 *
 * @param {Cli_Commands_Endpoint_GetDeploymentRecordPath_ConfigPath} configPath - Config path.
 *
 * @returns {Cli_Commands_Endpoint_GetDeploymentRecordPath_Returns}
 *
 * @since 1.1.0
 */
export function getDeploymentRecordPath(configPath: Cli_Commands_Endpoint_GetDeploymentRecordPath_ConfigPath): Cli_Commands_Endpoint_GetDeploymentRecordPath_Returns {
  return resolve(dirname(resolve(configPath)), BUNDLE_DIRECTORY, 'deployment.json');
}

/**
 * Endpoint - Save Deployed URL.
 *
 * Records the live Worker URL after a successful deploy. Snippet and log
 * commands read it back when the config has no custom domain.
 *
 * @param {Cli_Commands_Endpoint_SaveDeployedUrl_ConfigPath} configPath - Config path.
 * @param {Cli_Commands_Endpoint_SaveDeployedUrl_Url}        url        - Url.
 *
 * @returns {Cli_Commands_Endpoint_SaveDeployedUrl_Returns}
 *
 * @since 1.1.0
 */
export function saveDeployedUrl(
  configPath: Cli_Commands_Endpoint_SaveDeployedUrl_ConfigPath,
  url: Cli_Commands_Endpoint_SaveDeployedUrl_Url,
): Cli_Commands_Endpoint_SaveDeployedUrl_Returns {
  const recordPath: Cli_Commands_Endpoint_SaveDeployedUrl_RecordPath = getDeploymentRecordPath(configPath);

  writeSecretFileSync(recordPath, `${JSON.stringify({ url }, null, 2)}\n`);

  return;
}

/**
 * Endpoint - Read Deployed URL.
 *
 * Reads the URL saved by the last deploy. Returns undefined when the file is
 * missing, unreadable, or does not hold an https:// URL.
 *
 * @param {Cli_Commands_Endpoint_ReadDeployedUrl_ConfigPath} configPath - Config path.
 *
 * @returns {Cli_Commands_Endpoint_ReadDeployedUrl_Returns}
 *
 * @since 1.1.0
 */
export function readDeployedUrl(configPath: Cli_Commands_Endpoint_ReadDeployedUrl_ConfigPath): Cli_Commands_Endpoint_ReadDeployedUrl_Returns {
  const recordPath: Cli_Commands_Endpoint_ReadDeployedUrl_RecordPath = getDeploymentRecordPath(configPath);

  if (existsSync(recordPath) === false) {
    return undefined;
  }

  try {
    const parsed: Cli_Commands_Endpoint_ReadDeployedUrl_Parsed = deploymentRecordSchema.safeParse(JSON.parse(readFileSync(recordPath, 'utf-8')));

    if (parsed['success'] === false || isValidHttpsUrl(parsed['data']['url']) === false) {
      return undefined;
    }

    return parsed['data']['url'];
  } catch {
    return undefined;
  }
}

/**
 * Endpoint - Resolve Default Endpoint.
 *
 * Picks the Worker URL that snippet and log commands offer by default: the
 * custom domain when set, else this Worker's last recorded workers.dev URL.
 *
 * @param {Cli_Commands_Endpoint_ResolveDefaultEndpoint_Config}     config     - Config.
 * @param {Cli_Commands_Endpoint_ResolveDefaultEndpoint_ConfigPath} configPath - Config path.
 *
 * @returns {Cli_Commands_Endpoint_ResolveDefaultEndpoint_Returns}
 *
 * @since 1.1.0
 */
export function resolveDefaultEndpoint(
  config: Cli_Commands_Endpoint_ResolveDefaultEndpoint_Config,
  configPath: Cli_Commands_Endpoint_ResolveDefaultEndpoint_ConfigPath,
): Cli_Commands_Endpoint_ResolveDefaultEndpoint_Returns {
  const baseDomain: Cli_Commands_Endpoint_ResolveDefaultEndpoint_BaseDomain = (config['settings']['base_domain'] ?? '').trim();

  if (baseDomain !== '') {
    return `https://${baseDomain}`;
  }

  if (configPath === undefined) {
    return undefined;
  }

  const deployedUrl: Cli_Commands_Endpoint_ResolveDefaultEndpoint_DeployedUrl = readDeployedUrl(configPath);

  if (deployedUrl === undefined) {
    return undefined;
  }

  const hostname: Cli_Commands_Endpoint_ResolveDefaultEndpoint_Hostname = new URL(deployedUrl).hostname;

  // Only this Worker's own workers.dev URL counts: a custom domain deploy turned workers.dev off, and a renamed Worker has a new URL.
  if (hostname.startsWith(`${config['settings']['worker_name']}.`) === false || hostname.endsWith('.workers.dev') === false) {
    return undefined;
  }

  return deployedUrl;
}
