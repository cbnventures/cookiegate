import {
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { writePrivateFile } from './private-file.mjs';

/**
 * Lib - Private File - Private File.
 *
 * The bundled config.json copy is private like the CLI's own copy, so it is
 * written in one step and readable only by its owner.
 *
 * @since 0.0.0
 */
describe('Private file', () => {
  let tempRoot = '';

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-private-file-test-'));

    return;
  });

  afterEach(() => {
    rmSync(tempRoot, {
      recursive: true,
      force: true,
    });

    return;
  });

  it('writes the file with 0600 and replaces a wider one', () => {
    const filePath = join(tempRoot, 'config.json');

    writeFileSync(filePath, 'old', { mode: parseInt('644', 8) });

    writePrivateFile(filePath, '{"servers":[]}\n');

    expect(readFileSync(filePath, 'utf-8')).toBe('{"servers":[]}\n');

    if (process.platform !== 'win32') {
      expect(statSync(filePath).mode % 512).toBe(parseInt('600', 8));
    }

    expect(readdirSync(tempRoot)).toEqual(['config.json']);

    return;
  });

  it('sweeps only stale temp files named for the file it writes and never follows a symlink', () => {
    const staleTime = new Date(Date.now() - (60 * 60 * 1000));
    const outsidePath = join(tempRoot, 'outside-secret.txt');
    const staleNames = ['.config.json.0123456789ab.tmp'];
    const keptNames = [
      '.other.json.0123456789ab.tmp',
      '.env.abcdef012345.tmp',
      '.wrangler.toml.abcdef012345.tmp',
      '.config.json.ABCDEF012345.tmp',
      '.config.json.0123456789abc.tmp',
      '.config.json.0123456789ab.tmp.tmp',
      'x.config.json.0123456789ab.tmp',
      '.config.json.tmp',
      'notes.0123456789ab.tmp',
      'backup.tmp',
    ];

    for (const name of [
      ...staleNames,
      ...keptNames,
    ]) {
      writeFileSync(join(tempRoot, name), 'leftover', 'utf-8');
      utimesSync(join(tempRoot, name), staleTime, staleTime);
    }

    writeFileSync(join(tempRoot, '.config.json.fedcba987654.tmp'), 'in progress', 'utf-8');

    // A stale file reached through a symlink named like our temp file is never followed or deleted.
    writeFileSync(outsidePath, 'outside', 'utf-8');
    utimesSync(outsidePath, staleTime, staleTime);
    symlinkSync(outsidePath, join(tempRoot, '.config.json.dddddddddddd.tmp'));

    writePrivateFile(join(tempRoot, 'config.json'), '{}\n');

    expect(readdirSync(tempRoot).sort()).toEqual([
      ...keptNames,
      '.config.json.dddddddddddd.tmp',
      '.config.json.fedcba987654.tmp',
      'config.json',
      'outside-secret.txt',
    ].sort());

    expect(lstatSync(join(tempRoot, '.config.json.dddddddddddd.tmp')).isSymbolicLink()).toBe(true);

    expect(readFileSync(outsidePath, 'utf-8')).toBe('outside');

    return;
  });

  return;
});
