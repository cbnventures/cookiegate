import { randomBytes } from 'node:crypto';
import {
  chmodSync,
  lstatSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { PATTERN_TEMP_FILE_RANDOM_PART } from './regex.mjs';

/**
 * Lib - Private File - Stale Temporary File Age.
 *
 * How old, in milliseconds, a leftover temp file must be before it is swept, so
 * a write still in progress in another process is never removed.
 *
 * @since 0.0.0
 */
const staleTemporaryFileAge = 60 * 1000;

/**
 * Lib - Private File - Sweep Stale Temporary Files.
 *
 * Removes temp files left beside a file by earlier interrupted writes. Only regular
 * files named ".<basename>.<12 hex>.tmp" for that same file and older than a minute
 * are removed, and a symlink is never followed.
 *
 * @param {string} filePath - File path.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function sweepStaleTemporaryFiles(filePath) {
  const folderDir = dirname(filePath);
  const prefix = `.${basename(filePath)}.`;
  const cutoff = Date.now() - staleTemporaryFileAge;

  for (const entryName of readdirSync(folderDir)) {
    const randomPart = entryName.slice(prefix.length, -'.tmp'.length);

    if (
      entryName.startsWith(prefix) === false
      || entryName.endsWith('.tmp') === false
      || PATTERN_TEMP_FILE_RANDOM_PART.test(randomPart) === false
    ) {
      continue;
    }

    const entryPath = join(folderDir, entryName);

    try {
      const entryStats = lstatSync(entryPath);

      if (entryStats.isFile() === true && entryStats.mtimeMs < cutoff) {
        rmSync(entryPath, { force: true });
      }
    } catch {
      // Another process removed or renamed it first.
    }
  }

  return;
}

/**
 * Lib - Private File - Write Private File.
 *
 * Replaces a file in one step: the content goes to a temporary file readable only by its
 * owner, which is then renamed over the target, so a file holding tokens is never half
 * written or readable by others.
 *
 * @param {string} filePath - File path.
 * @param {string} content  - Content.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
export function writePrivateFile(filePath, content) {
  sweepStaleTemporaryFiles(filePath);

  const temporaryPath = join(dirname(filePath), `.${basename(filePath)}.${randomBytes(6).toString('hex')}.tmp`);

  try {
    writeFileSync(temporaryPath, content, {
      mode: parseInt('600', 8),
      flag: 'wx',
    });

    // The mode above is narrowed by the umask only, never widened, but chmod makes it exact.
    chmodSync(temporaryPath, parseInt('600', 8));

    renameSync(temporaryPath, filePath);
  } catch (error) {
    rmSync(temporaryPath, { force: true });

    throw error;
  }

  return;
}
