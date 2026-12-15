/**
 * Regex - Pattern Cloudflare Account ID.
 *
 * Matches a Cloudflare account ID, which is 32 hexadecimal characters. Used to
 * check account IDs from the API and from CLOUDFLARE_ACCOUNT_ID before use.
 *
 * @since 1.1.0
 */
const PATTERN_CLOUDFLARE_ACCOUNT_ID = /^[0-9a-fA-F]{32}$/;

/**
 * Regex - Pattern Control Character.
 *
 * Matches one C0, DEL, or C1 control character, or one zero-width or bidi
 * override character, which can change how printed text looks in a terminal.
 *
 * @since 1.1.0
 */
const PATTERN_CONTROL_CHARACTER = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/;

/**
 * Regex - Pattern DNS Label.
 *
 * Matches one DNS label (1 to 63 letters, digits, or inner hyphens). Used to
 * check the workers.dev subdomain before it goes into a URL or a message.
 *
 * @since 1.1.0
 */
const PATTERN_DNS_LABEL = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;

/**
 * Regex - Pattern Own Temporary File.
 *
 * Matches only the temp names writeSecretFileSync gives config.json and .env,
 * ".config.json.<12 lowercase hex>.tmp" and ".env.<12 lowercase hex>.tmp", so
 * the stale temp-file sweep never removes anything else in a folder.
 *
 * @since 1.1.0
 */
const PATTERN_OWN_TEMPORARY_FILE = /^\.(?:config\.json|env)\.[0-9a-f]{12}\.tmp$/;

export {
  PATTERN_CLOUDFLARE_ACCOUNT_ID,
  PATTERN_CONTROL_CHARACTER,
  PATTERN_DNS_LABEL,
  PATTERN_OWN_TEMPORARY_FILE,
};
