/**
 * Lib - Regex - Pattern Env Line.
 *
 * The "KEY=value" .env line shape Nova's Bootstrap.loadEnv accepts. An "export "
 * prefix, a lowercase key, or a prefixed look-alike key doesn't match the wanted key.
 *
 * @since 0.0.0
 */
export const PATTERN_ENV_LINE = /^([A-Z_][A-Z0-9_]*)=([\s\S]*)$/;

/**
 * Lib - Regex - Pattern Line Break.
 *
 * Matches an LF or CRLF line break so streamed wrangler output splits into
 * clean lines whichever line endings the platform writes.
 *
 * @since 0.0.0
 */
export const PATTERN_LINE_BREAK = /\r?\n/;

/**
 * Lib - Regex - Pattern Plain Command Argument.
 *
 * Matches a command argument made only of word characters and the flag, path,
 * and name punctuation that the Windows command shell reads literally.
 *
 * @since 0.0.0
 */
export const PATTERN_PLAIN_COMMAND_ARGUMENT = /^[\w./:=@-]+$/;

/**
 * Lib - Regex - Pattern Temp File Random Part.
 *
 * The 12 lowercase hex characters writePrivateFile puts in its temp names,
 * ".<basename>.<12 hex>.tmp", so the sweep matches only names it could have written.
 *
 * @since 0.0.0
 */
export const PATTERN_TEMP_FILE_RANDOM_PART = /^[0-9a-f]{12}$/;
