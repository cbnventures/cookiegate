import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import {
  dirname, relative, resolve, sep,
} from 'node:path';

import { getWorkerEntryPath } from '../../lib/package-runtime.js';
import { loadConfigSync, writeSecretFileSync } from './config-io.js';

import type {
  Cli_Commands_Generate_BundleDirectory,
  Cli_Commands_Generate_GenerateWranglerToml_AccountId,
  Cli_Commands_Generate_GenerateWranglerToml_BundleConfigPath,
  Cli_Commands_Generate_GenerateWranglerToml_BundleDir,
  Cli_Commands_Generate_GenerateWranglerToml_BundleEntryPath,
  Cli_Commands_Generate_GenerateWranglerToml_CompatibilityDate,
  Cli_Commands_Generate_GenerateWranglerToml_Config,
  Cli_Commands_Generate_GenerateWranglerToml_ConfigPath,
  Cli_Commands_Generate_GenerateWranglerToml_EntryLines,
  Cli_Commands_Generate_GenerateWranglerToml_KvNamespaceId,
  Cli_Commands_Generate_GenerateWranglerToml_Lines,
  Cli_Commands_Generate_GenerateWranglerToml_OutputDir,
  Cli_Commands_Generate_GenerateWranglerToml_OutputPath,
  Cli_Commands_Generate_GenerateWranglerToml_RealBundleDir,
  Cli_Commands_Generate_GenerateWranglerToml_Returns,
  Cli_Commands_Generate_GenerateWranglerToml_Settings,
  Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryImport,
  Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryImportPath,
  Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryPath,
  Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryRelativePath,
  Cli_Commands_Generate_GetWranglerTomlPath_ConfigPath,
  Cli_Commands_Generate_GetWranglerTomlPath_Returns,
  Cli_Commands_Generate_ResolveRateLimitNamespaceId_Hash,
  Cli_Commands_Generate_ResolveRateLimitNamespaceId_Returns,
  Cli_Commands_Generate_ResolveRateLimitNamespaceId_WorkerName,
} from '../../types/cli/commands/generate.d.ts';

/**
 * Generate - Bundle Directory.
 *
 * Folder beside wrangler.toml that holds the generated Worker entry and config.
 * Keeping it inside .wrangler keeps generated deployment artifacts out of Git.
 *
 * @since 1.0.0
 */
export const BUNDLE_DIRECTORY: Cli_Commands_Generate_BundleDirectory = '.wrangler/cookiegate';

/**
 * Generate - Resolve Rate Limit Namespace ID.
 *
 * Turns the Worker name into a stable 9-digit namespace_id (polynomial hash), so
 * each CookieGate Worker on an account keeps its own rate-limit counters.
 *
 * @param {Cli_Commands_Generate_ResolveRateLimitNamespaceId_WorkerName} workerName - Worker name.
 *
 * @returns {Cli_Commands_Generate_ResolveRateLimitNamespaceId_Returns}
 *
 * @since UNRELEASED
 */
export function resolveRateLimitNamespaceId(workerName: Cli_Commands_Generate_ResolveRateLimitNamespaceId_WorkerName): Cli_Commands_Generate_ResolveRateLimitNamespaceId_Returns {
  let hash: Cli_Commands_Generate_ResolveRateLimitNamespaceId_Hash = 7;

  for (let i: Cli_Commands_Generate_ResolveRateLimitNamespaceId_Hash = 0; i < workerName.length; i += 1) {
    // Stays below 2^53, so every step is exact.
    hash = ((hash * 131) + workerName.charCodeAt(i)) % 2147483647;
  }

  return String(100000000 + (hash % 900000000));
}

/**
 * Generate - Get Wrangler Toml Path.
 *
 * Places wrangler.toml beside the active config.json so each worker folder or
 * repository checkout maintains its own isolated Wrangler configuration.
 *
 * @param {Cli_Commands_Generate_GetWranglerTomlPath_ConfigPath} configPath - Config path.
 *
 * @returns {Cli_Commands_Generate_GetWranglerTomlPath_Returns}
 *
 * @since 1.0.0
 */
export function getWranglerTomlPath(configPath: Cli_Commands_Generate_GetWranglerTomlPath_ConfigPath): Cli_Commands_Generate_GetWranglerTomlPath_Returns {
  return resolve(dirname(configPath), 'wrangler.toml');
}

/**
 * Generate - Wrangler Toml.
 *
 * Emits a gitignored wrangler.toml beside config.json along with the bundled
 * .wrangler/cookiegate/{worker.js, config.json} files calling createWorker(config).
 * A custom domain turns workers.dev off; without one, workers.dev is used.
 *
 * @param {Cli_Commands_Generate_GenerateWranglerToml_ConfigPath}    configPath      - Config path.
 * @param {Cli_Commands_Generate_GenerateWranglerToml_OutputPath}    [outputPath]    - Output path.
 * @param {Cli_Commands_Generate_GenerateWranglerToml_AccountId}     [accountId]     - Account id.
 * @param {Cli_Commands_Generate_GenerateWranglerToml_KvNamespaceId} [kvNamespaceId] - Kv namespace id.
 *
 * @returns {Cli_Commands_Generate_GenerateWranglerToml_Returns}
 *
 * @since 1.0.0
 */
export function generateWranglerToml(
  configPath: Cli_Commands_Generate_GenerateWranglerToml_ConfigPath,
  outputPath: Cli_Commands_Generate_GenerateWranglerToml_OutputPath = getWranglerTomlPath(configPath),
  accountId?: Cli_Commands_Generate_GenerateWranglerToml_AccountId,
  kvNamespaceId?: Cli_Commands_Generate_GenerateWranglerToml_KvNamespaceId,
): Cli_Commands_Generate_GenerateWranglerToml_Returns {
  const config: Cli_Commands_Generate_GenerateWranglerToml_Config = loadConfigSync(configPath);
  const settings: Cli_Commands_Generate_GenerateWranglerToml_Settings = config['settings'];
  const compatibilityDate: Cli_Commands_Generate_GenerateWranglerToml_CompatibilityDate = new Date().toISOString().slice(0, 10);
  const outputDir: Cli_Commands_Generate_GenerateWranglerToml_OutputDir = dirname(outputPath);
  const bundleDir: Cli_Commands_Generate_GenerateWranglerToml_BundleDir = resolve(outputDir, BUNDLE_DIRECTORY);
  const bundleConfigPath: Cli_Commands_Generate_GenerateWranglerToml_BundleConfigPath = resolve(bundleDir, 'config.json');
  const bundleEntryPath: Cli_Commands_Generate_GenerateWranglerToml_BundleEntryPath = resolve(bundleDir, 'worker.js');

  mkdirSync(bundleDir, { recursive: true });

  const realBundleDir: Cli_Commands_Generate_GenerateWranglerToml_RealBundleDir = realpathSync(bundleDir);
  const workerEntryPath: Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryPath = realpathSync(getWorkerEntryPath());
  const workerEntryRelativePath: Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryRelativePath = relative(realBundleDir, workerEntryPath);
  const workerEntryImportPath: Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryImportPath = workerEntryRelativePath.split(sep).join('/');
  const workerEntryImport: Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryImport = JSON.stringify(
    (workerEntryImportPath.startsWith('.') === true) ? workerEntryImportPath : `./${workerEntryImportPath}`,
  );

  const entryLines: Cli_Commands_Generate_GenerateWranglerToml_EntryLines = [
    '// Generated by CookieGate. "npx cookiegate generate" and "npx cookiegate deploy" rewrite this file.',
    `import { createWorker } from ${workerEntryImport};`,
    '',
    'import config from "./config.json";',
    '',
    'export default createWorker(config);',
  ];

  const lines: Cli_Commands_Generate_GenerateWranglerToml_Lines = [
    `name = ${JSON.stringify(settings['worker_name'])}`,
    `main = ${JSON.stringify(`${BUNDLE_DIRECTORY}/worker.js`)}`,
    `compatibility_date = ${JSON.stringify(compatibilityDate)}`,
    ...((accountId !== undefined) ? [`account_id = ${JSON.stringify(accountId)}`] : []),
  ];

  if (settings['base_domain'] !== undefined && settings['base_domain'] !== '') {
    lines.push('');
    lines.push('################');
    lines.push('#### Routes ####');
    lines.push('################');
    lines.push('workers_dev = false');
    lines.push('routes = [');
    lines.push(`  { pattern = ${JSON.stringify(settings['base_domain'])}, custom_domain = true },`);
    lines.push(']');
  } else {
    // Without a custom domain, the Worker is served at <worker_name>.<account subdomain>.workers.dev.
    lines.push('');
    lines.push('################');
    lines.push('#### Routes ####');
    lines.push('################');
    lines.push('workers_dev = true');
  }

  lines.push('');
  lines.push('################');
  lines.push('#### Config ####');
  lines.push('################');
  lines.push(`# The config ships inside the Worker from ${BUNDLE_DIRECTORY}/config.json, not as [vars].`);

  lines.push('');
  lines.push('#####################');
  lines.push('#### Rate Limits ####');
  lines.push('#####################');
  lines.push('# One shared per-visitor limit for POST /v1/consent and POST /v1/banner-shown.');
  lines.push('[[ratelimits]]');
  lines.push('name = "CONSENT_RATE_LIMITER"');
  lines.push(`namespace_id = ${JSON.stringify(resolveRateLimitNamespaceId(settings['worker_name']))}`);
  lines.push('');
  lines.push('  [ratelimits.simple]');
  lines.push('  limit = 300');
  lines.push('  period = 60');

  if (kvNamespaceId !== undefined) {
    lines.push('');
    lines.push('########################');
    lines.push('#### KV Namespaces ####');
    lines.push('########################');
    lines.push('[[kv_namespaces]]');
    lines.push('binding = "CONSENT_LOGS"');
    lines.push(`id = ${JSON.stringify(kvNamespaceId)}`);
  }

  writeSecretFileSync(bundleConfigPath, `${JSON.stringify(config, null, 2)}\n`);
  writeFileSync(bundleEntryPath, `${entryLines.join('\n')}\n`, 'utf-8');
  writeFileSync(outputPath, `${lines.join('\n')}\n`, 'utf-8');

  return;
}
