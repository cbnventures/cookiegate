import { describe, expect, it } from 'vitest';

import {
  PATTERN_ENV_LINE,
  PATTERN_LINE_BREAK,
  PATTERN_TEMP_FILE_RANDOM_PART,
} from './regex.mjs';

/**
 * Lib - Regex - Regex.
 *
 * Wrangler output read by tail-logs may use CRLF on Windows, so the line break
 * pattern must split both endings without leaving a carriage return behind.
 *
 * @since 0.0.0
 */
describe('Regex', () => {
  it('splits LF and CRLF output into the same lines', () => {
    const lines = [
      '{"a":1}',
      '{"b":2}',
      '',
    ];

    expect(lines.join('\r\n').split(PATTERN_LINE_BREAK)).toEqual(lines);

    expect(lines.join('\n').split(PATTERN_LINE_BREAK)).toEqual(lines);

    return;
  });

  it('splits a KEY=value .env line and skips export and lowercase keys like Nova', () => {
    const tokenMatch = 'CLOUDFLARE_API_TOKEN="real-token" # note'.match(PATTERN_ENV_LINE);

    expect((tokenMatch === null) ? undefined : tokenMatch.slice(1)).toEqual([
      'CLOUDFLARE_API_TOKEN',
      '"real-token" # note',
    ]);

    expect('export CLOUDFLARE_API_TOKEN=x'.match(PATTERN_ENV_LINE)).toBeNull();

    expect('cloudflare_api_token=x'.match(PATTERN_ENV_LINE)).toBeNull();

    const lookAlikeMatch = 'OLD_CLOUDFLARE_API_TOKEN=x'.match(PATTERN_ENV_LINE);

    expect((lookAlikeMatch === null) ? undefined : lookAlikeMatch[1]).toBe('OLD_CLOUDFLARE_API_TOKEN');

    return;
  });

  it('matches only the 12 lowercase hex characters of our own temp-file names', () => {
    expect(PATTERN_TEMP_FILE_RANDOM_PART.test('0123456789ab')).toBe(true);

    expect(PATTERN_TEMP_FILE_RANDOM_PART.test('ABCDEF012345')).toBe(false);

    expect(PATTERN_TEMP_FILE_RANDOM_PART.test('0123456789abc')).toBe(false);

    expect(PATTERN_TEMP_FILE_RANDOM_PART.test('0123456789a')).toBe(false);

    expect(PATTERN_TEMP_FILE_RANDOM_PART.test('0123456789ab.tmp')).toBe(false);

    return;
  });

  return;
});
