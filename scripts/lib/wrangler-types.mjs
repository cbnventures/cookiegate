import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { trimLineEnds } from './line-endings.mjs';

/**
 * Lib - Wrangler Types - Fallback Compatibility Date.
 *
 * Compatibility date written to the temporary CI wrangler.toml when no local
 * configuration exists. Matches the workerd runtime shipped with wrangler.
 *
 * @since 0.0.0
 */
const FALLBACK_COMPATIBILITY_DATE = '2026-10-30';

/**
 * Lib - Wrangler Types - Placeholder Kv Namespace ID.
 *
 * Syntactically valid 32-character placeholder namespace ID used only for
 * offline Wrangler type generation in CI when no local wrangler.toml exists.
 *
 * @since 0.0.0
 */
const PLACEHOLDER_KV_NAMESPACE_ID = '00000000000000000000000000000000';

/**
 * Lib - Wrangler Types - Resolve Wrangler Config Path.
 *
 * Checks for a package-local wrangler.toml first, then a repository-root
 * wrangler.toml, returning undefined when neither file exists.
 *
 * @param {string} packageDir  - Package dir.
 * @param {string} projectRoot - Project root.
 *
 * @returns {string | undefined}
 *
 * @since 0.0.0
 */
export function resolveWranglerConfigPath(packageDir, projectRoot) {
  const localConfig = resolve(packageDir, 'wrangler.toml');

  if (existsSync(localConfig) === true) {
    return localConfig;
  }

  const rootConfig = resolve(projectRoot, 'wrangler.toml');

  if (existsSync(rootConfig) === true) {
    return rootConfig;
  }

  return undefined;
}

/**
 * Lib - Wrangler Types - Build Fallback Wrangler Config.
 *
 * Builds a minimal valid wrangler.toml containing CookieGate's Cloudflare
 * bindings so CI generates complete Env types without a local wrangler.toml.
 *
 * @returns {string}
 *
 * @since 0.0.0
 */
export function buildFallbackWranglerConfig() {
  return [
    'name = "cookiegate"',
    `compatibility_date = "${FALLBACK_COMPATIBILITY_DATE}"`,
    '',
    '[vars]',
    'ADMIN_TOKEN = ""',
    '',
    '[[kv_namespaces]]',
    'binding = "CONSENT_LOGS"',
    `id = "${PLACEHOLDER_KV_NAMESPACE_ID}"`,
    '',
    '[[ratelimits]]',
    'name = "CONSENT_RATE_LIMITER"',
    'namespace_id = "1001"',
    '',
    '  [ratelimits.simple]',
    '  limit = 300',
    '  period = 60',
    '',
  ].join('\n');
}

/**
 * Lib - Wrangler Types - Strip Global Props Content.
 *
 * Removes the Cloudflare.GlobalProps interface from generated declaration
 * content so missing build outputs do not break Worker type checking.
 *
 * @param {string} content - Content.
 *
 * @returns {string}
 *
 * @since 0.0.0
 */
export function stripGlobalPropsContent(content) {
  const globalPropsPatternSource = '\\tinterface GlobalProps \\{[^}]*\\}\\r?\\n';
  const globalPropsPattern = new RegExp(globalPropsPatternSource, 's');

  return content.replace(globalPropsPattern, '');
}

/**
 * Lib - Wrangler Types - Default Run Wrangler.
 *
 * Executes the workspace's installed Wrangler CLI directly with Node.js so
 * type generation never depends on a global binary or shell PATH lookup.
 *
 * @param {string[]} args       - Args.
 * @param {string}   packageDir - Package dir.
 *
 * @returns {number}
 *
 * @since 0.0.0
 */
function defaultRunWrangler(args, packageDir) {
  const wranglerPath = createRequire(resolve(packageDir, 'package.json')).resolve('wrangler');
  const result = spawnSync(process.execPath, [
    wranglerPath,
    ...args,
  ], {
    cwd: packageDir,
    stdio: 'inherit',
  });

  return result['status'] ?? 1;
}

/**
 * Lib - Wrangler Types - Generate Wrangler Types.
 *
 * Generates Cloudflare Workers runtime type definitions from an existing
 * wrangler.toml or a temporary CI fallback config, then strips GlobalProps
 * and trailing whitespace before cleaning up any temporary directory.
 *
 * @param {string}                                         outputFile    - Output file.
 * @param {string}                                         packageDir    - Package dir.
 * @param {string}                                         projectRoot   - Project root.
 * @param {(args: string[], packageDir: string) => number} [runWrangler] - Run wrangler.
 *
 * @returns {number}
 *
 * @since 0.0.0
 */
export function generateWranglerTypes(
  outputFile,
  packageDir,
  projectRoot,
  runWrangler = defaultRunWrangler,
) {
  let wranglerConfig = resolveWranglerConfigPath(packageDir, projectRoot);
  let tempDir = undefined;

  try {
    if (wranglerConfig === undefined) {
      tempDir = mkdtempSync(join(tmpdir(), 'cookiegate-wrangler-types-'));
      wranglerConfig = join(tempDir, 'wrangler.toml');

      writeFileSync(wranglerConfig, buildFallbackWranglerConfig(), 'utf-8');

      process.stdout.write('generate-wrangler-types: wrangler.toml not found. Generating worker-configuration.d.ts from temporary CI config ...\n');
    } else {
      process.stdout.write('generate-wrangler-types: Regenerating worker-configuration.d.ts from wrangler.toml ...\n');
    }

    const exitCode = runWrangler([
      'types',
      '--config',
      wranglerConfig,
      '--strict-vars=false',
      outputFile,
    ], packageDir);

    if (exitCode !== 0) {
      return exitCode;
    }

    const content = readFileSync(outputFile, 'utf-8');
    const stripped = stripGlobalPropsContent(content);
    const trimmed = trimLineEnds(stripped);

    if (trimmed !== content) {
      writeFileSync(outputFile, trimmed);
    }

    if (stripped !== content) {
      process.stdout.write('generate-wrangler-types: Stripped GlobalProps interface (references build output).\n');
    }

    if (trimmed !== stripped) {
      process.stdout.write('generate-wrangler-types: Stripped trailing whitespace.\n');
    }

    process.stdout.write('generate-wrangler-types: Done.\n');

    return 0;
  } finally {
    if (tempDir !== undefined) {
      rmSync(tempDir, {
        force: true,
        recursive: true,
      });
    }
  }
}
