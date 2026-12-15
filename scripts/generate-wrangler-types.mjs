import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateWranglerTypes } from './lib/wrangler-types.mjs';

/**
 * Generate Wrangler Types - Project Root.
 *
 * Absolute path to the repository root, resolved one level up from this
 * script's own directory so every other path anchors to it.
 *
 * @since 1.0.1
 */
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Generate Wrangler Types - Package Dir.
 *
 * Absolute path to the worker package directory that wrangler runs inside so
 * the generated declaration file lands beside its source.
 *
 * @since 1.0.1
 */
const packageDir = resolve(projectRoot, 'packages', 'cookiegate');

/**
 * Generate Wrangler Types - Output File.
 *
 * Absolute path to the generated worker-configuration.d.ts that the strip step
 * post-processes and every check consumes.
 *
 * @since 1.0.1
 */
const outputFile = resolve(packageDir, 'worker-configuration.d.ts');

/**
 * Generate Wrangler Types - Exit Code.
 *
 * Exit status returned by Wrangler type generation so failures propagate to
 * the calling check or build script.
 *
 * @since 0.0.0
 */
const exitCode = generateWranglerTypes(outputFile, packageDir, projectRoot);

if (exitCode !== 0) {
  process.exitCode = exitCode;
}
