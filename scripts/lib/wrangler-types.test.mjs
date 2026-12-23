import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  afterEach,
  describe,
  expect,
  it,
} from 'vitest';

import {
  buildFallbackWranglerConfig,
  generateWranglerTypes,
  resolveWranglerConfigPath,
  stripGlobalPropsContent,
} from './wrangler-types.mjs';

/**
 * Lib - Wrangler Types - Temp Roots.
 *
 * Tracks temporary directories created by each test case so every run cleans
 * up after itself even when an assertion fails.
 *
 * @type {string[]}
 *
 * @since 0.0.0
 */
const tempRoots = [];

afterEach(() => {
  while (tempRoots.length > 0) {
    const tempRoot = tempRoots.pop();

    if (tempRoot !== undefined) {
      rmSync(tempRoot, {
        force: true,
        recursive: true,
      });
    }
  }

  return;
});

/**
 * Lib - Wrangler Types - Wrangler Types.
 *
 * Verifies wrangler.toml resolution, CI fallback config generation, temp
 * directory cleanup, and GlobalProps stripping.
 *
 * @since 0.0.0
 */
describe('Wrangler types', () => {
  it('prefers package wrangler.toml over root wrangler.toml', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-wrangler-test-'));

    tempRoots.push(tempRoot);

    const missingPackageDir = join(tempRoot, 'package');
    const rootConfig = join(tempRoot, 'wrangler.toml');
    const packageRoot = mkdtempSync(join(tempRoot, 'pkg-'));
    const pkgConfig = join(packageRoot, 'wrangler.toml');

    writeFileSync(rootConfig, 'name = "root"\n', 'utf-8');
    writeFileSync(pkgConfig, 'name = "local"\n', 'utf-8');

    expect(resolveWranglerConfigPath(packageRoot, tempRoot)).toBe(pkgConfig);

    expect(resolveWranglerConfigPath(missingPackageDir, tempRoot)).toBe(rootConfig);

    expect(resolveWranglerConfigPath(missingPackageDir, join(tempRoot, 'missing'))).toBeUndefined();

    return;
  });

  it('includes CookieGate bindings in the CI fallback wrangler.toml', () => {
    const fallbackConfig = buildFallbackWranglerConfig();

    expect(fallbackConfig).toContain('name = "cookiegate"');

    expect(fallbackConfig).toContain('compatibility_date = "2026-10-30"');

    expect(fallbackConfig).toContain('ADMIN_TOKEN = ""');

    expect(fallbackConfig).toContain('binding = "CONSENT_LOGS"');

    expect(fallbackConfig).toContain([
      '[[ratelimits]]',
      'name = "CONSENT_RATE_LIMITER"',
    ].join('\n'));

    expect(fallbackConfig).toContain('period = 60');

    return;
  });

  it('strips GlobalProps interface while preserving other declarations', () => {
    const input = [
      'declare namespace Cloudflare {',
      '\tinterface Env {',
      '\t\tCONSENT_LOGS: KVNamespace;',
      '\t}',
      '\tinterface GlobalProps {',
      '\t\tmainModule: typeof import("./build/worker/index.js");',
      '\t}',
      '}',
      '',
    ].join('\n');

    const output = stripGlobalPropsContent(input);

    expect(output).not.toContain('GlobalProps');

    expect(output).toContain('CONSENT_LOGS: KVNamespace;');

    return;
  });

  it('uses an existing wrangler.toml without deleting it', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-wrangler-local-'));

    tempRoots.push(tempRoot);

    const existingConfig = join(tempRoot, 'wrangler.toml');
    const outputFile = join(tempRoot, 'worker-configuration.d.ts');
    let capturedConfigPath = '';

    writeFileSync(existingConfig, 'name = "cookiegate"\n', 'utf-8');

    const exitCode = generateWranglerTypes(
      outputFile,
      tempRoot,
      tempRoot,
      (args) => {
        const configIndex = args.indexOf('--config');

        capturedConfigPath = args[configIndex + 1] ?? '';

        writeFileSync(outputFile, 'interface Env {}\n', 'utf-8');

        return 0;
      },
    );

    expect(exitCode).toBe(0);

    expect(capturedConfigPath).toBe(existingConfig);

    expect(existsSync(existingConfig)).toBe(true);

    return;
  });

  it('creates and cleans up a temporary wrangler.toml when none exists', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-wrangler-run-'));

    tempRoots.push(tempRoot);

    const outputFile = join(tempRoot, 'worker-configuration.d.ts');
    let capturedConfigPath = '';
    let capturedConfigContent = '';

    const exitCode = generateWranglerTypes(
      outputFile,
      tempRoot,
      tempRoot,
      (args) => {
        const configIndex = args.indexOf('--config');

        capturedConfigPath = args[configIndex + 1] ?? '';
        capturedConfigContent = readFileSync(capturedConfigPath, 'utf-8');

        writeFileSync(outputFile, [
          'declare namespace Cloudflare {',
          '\tinterface Env {',
          '\t\tCONSENT_LOGS: KVNamespace;  ',
          '\t}',
          '\tinterface GlobalProps {',
          '\t\tmainModule: typeof import("./build/worker/index.js");',
          '\t}',
          '}',
          '',
        ].join('\n'), 'utf-8');

        return 0;
      },
    );

    expect(exitCode).toBe(0);

    expect(capturedConfigPath).not.toBe('');

    expect(capturedConfigContent).toContain('binding = "CONSENT_LOGS"');

    expect(capturedConfigContent).toContain('ADMIN_TOKEN = ""');

    expect(existsSync(dirname(capturedConfigPath))).toBe(false);

    const generated = readFileSync(outputFile, 'utf-8');

    expect(generated).not.toContain('GlobalProps');

    expect(generated).not.toContain('KVNamespace;  ');

    expect(generated).toContain('CONSENT_LOGS: KVNamespace;');

    return;
  });

  it('cleans up the temporary directory when wrangler returns non-zero', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-wrangler-fail-'));

    tempRoots.push(tempRoot);

    const outputFile = join(tempRoot, 'worker-configuration.d.ts');
    let capturedConfigPath = '';

    const exitCode = generateWranglerTypes(
      outputFile,
      tempRoot,
      tempRoot,
      (args) => {
        const configIndex = args.indexOf('--config');

        capturedConfigPath = args[configIndex + 1] ?? '';

        return 1;
      },
    );

    expect(exitCode).toBe(1);

    expect(capturedConfigPath).not.toBe('');

    expect(existsSync(dirname(capturedConfigPath))).toBe(false);

    return;
  });

  it('cleans up the temporary directory when wrangler throws', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-wrangler-throw-'));

    tempRoots.push(tempRoot);

    const outputFile = join(tempRoot, 'worker-configuration.d.ts');
    let capturedConfigPath = '';

    expect(() => generateWranglerTypes(
      outputFile,
      tempRoot,
      tempRoot,
      (args) => {
        const configIndex = args.indexOf('--config');

        capturedConfigPath = args[configIndex + 1] ?? '';

        if (args.length > 0) {
          throw new Error('wrangler crashed');
        }

        return 1;
      },
    )).toThrow('wrangler crashed');

    expect(capturedConfigPath).not.toBe('');

    expect(existsSync(dirname(capturedConfigPath))).toBe(false);

    return;
  });

  return;
});
