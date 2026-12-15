import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { Logger } from '@cbnventures/nova/toolkit';
import prompts from 'prompts';

import { Runner as CloudflareClient } from '../../lib/cloudflare.js';
import { PATTERN_CLOUDFLARE_ACCOUNT_ID, PATTERN_CONTROL_CHARACTER } from '../../lib/regex.js';
import { collectBannerWarnings, collectConfigWarnings } from '../../lib/schema.js';
import { Runner as WranglerAdapter } from '../../lib/wrangler.js';
import {
  loadConfigSync,
  loadEnvForConfig,
  readEnvValue,
  writeSecretFileSync,
} from './config-io.js';
import { readDeployedUrl, saveDeployedUrl } from './endpoint.js';
import { generateWranglerToml, getWranglerTomlPath } from './generate.js';

import type {
  Cli_Commands_Deploy_AccountIdHint,
  Cli_Commands_Deploy_BuildAccountChoices_Accounts,
  Cli_Commands_Deploy_BuildAccountChoices_Returns,
  Cli_Commands_Deploy_Deploy_AccountId,
  Cli_Commands_Deploy_Deploy_BaseDomain,
  Cli_Commands_Deploy_Deploy_Config,
  Cli_Commands_Deploy_Deploy_ConfigDir,
  Cli_Commands_Deploy_Deploy_ConfigPath,
  Cli_Commands_Deploy_Deploy_Deployed,
  Cli_Commands_Deploy_Deploy_Interactive,
  Cli_Commands_Deploy_Deploy_KvNamespaceId,
  Cli_Commands_Deploy_Deploy_LiveUrl,
  Cli_Commands_Deploy_Deploy_PreviousUrl,
  Cli_Commands_Deploy_Deploy_Returns,
  Cli_Commands_Deploy_Deploy_Settings,
  Cli_Commands_Deploy_Deploy_Target,
  Cli_Commands_Deploy_Deploy_Token,
  Cli_Commands_Deploy_Deploy_WorkerName,
  Cli_Commands_Deploy_Deploy_WorkersDev,
  Cli_Commands_Deploy_Deploy_WorkersDevUrl,
  Cli_Commands_Deploy_Deploy_WranglerTomlPath,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_AccountId,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_AdminToken,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_ConfigDir,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_ExistingSecrets,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_GeneratedToken,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_Interactive,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_Returns,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_SecretStatus,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_Token,
  Cli_Commands_Deploy_EnsureAdminTokenSecret_WorkerName,
  Cli_Commands_Deploy_EnsureKvNamespace_AccountId,
  Cli_Commands_Deploy_EnsureKvNamespace_AllNamespaces,
  Cli_Commands_Deploy_EnsureKvNamespace_Existing,
  Cli_Commands_Deploy_EnsureKvNamespace_KvTitle,
  Cli_Commands_Deploy_EnsureKvNamespace_Returns,
  Cli_Commands_Deploy_EnsureKvNamespace_Token,
  Cli_Commands_Deploy_EnsureKvNamespace_WorkerName,
  Cli_Commands_Deploy_EnvKey,
  Cli_Commands_Deploy_FormatAccountName_Name,
  Cli_Commands_Deploy_FormatAccountName_Returns,
  Cli_Commands_Deploy_GetWorkersDevUrl_AccountId,
  Cli_Commands_Deploy_GetWorkersDevUrl_Returns,
  Cli_Commands_Deploy_GetWorkersDevUrl_Subdomain,
  Cli_Commands_Deploy_GetWorkersDevUrl_Token,
  Cli_Commands_Deploy_GetWorkersDevUrl_WorkerName,
  Cli_Commands_Deploy_GetZoneInfo_BaseDomain,
  Cli_Commands_Deploy_GetZoneInfo_Candidates,
  Cli_Commands_Deploy_GetZoneInfo_Parts,
  Cli_Commands_Deploy_GetZoneInfo_Returns,
  Cli_Commands_Deploy_GetZoneInfo_Token,
  Cli_Commands_Deploy_GetZoneInfo_Zone,
  Cli_Commands_Deploy_PermissionsHeading,
  Cli_Commands_Deploy_ResolveAccountId_AccountList,
  Cli_Commands_Deploy_ResolveAccountId_Accounts,
  Cli_Commands_Deploy_ResolveAccountId_ConfigDir,
  Cli_Commands_Deploy_ResolveAccountId_ConfiguredAccount,
  Cli_Commands_Deploy_ResolveAccountId_ConfiguredId,
  Cli_Commands_Deploy_ResolveAccountId_EnvPath,
  Cli_Commands_Deploy_ResolveAccountId_Interactive,
  Cli_Commands_Deploy_ResolveAccountId_OnlyAccount,
  Cli_Commands_Deploy_ResolveAccountId_PickedAccountId,
  Cli_Commands_Deploy_ResolveAccountId_PromptResult,
  Cli_Commands_Deploy_ResolveAccountId_Returns,
  Cli_Commands_Deploy_ResolveAccountId_Token,
  Cli_Commands_Deploy_ResolveApiToken_ConfigDir,
  Cli_Commands_Deploy_ResolveApiToken_EnvToken,
  Cli_Commands_Deploy_ResolveApiToken_Interactive,
  Cli_Commands_Deploy_ResolveApiToken_PromptResult,
  Cli_Commands_Deploy_ResolveApiToken_Returns,
  Cli_Commands_Deploy_ResolveApiToken_Token,
  Cli_Commands_Deploy_VerifyPermissions_AccountId,
  Cli_Commands_Deploy_VerifyPermissions_Interactive,
  Cli_Commands_Deploy_VerifyPermissions_Missing,
  Cli_Commands_Deploy_VerifyPermissions_MissingMessage,
  Cli_Commands_Deploy_VerifyPermissions_PromptResult,
  Cli_Commands_Deploy_VerifyPermissions_Returns,
  Cli_Commands_Deploy_VerifyPermissions_Token,
  Cli_Commands_Deploy_VerifyPermissions_ZoneId,
  Cli_Commands_Deploy_WriteEnvValue_Content,
  Cli_Commands_Deploy_WriteEnvValue_EnvPath,
  Cli_Commands_Deploy_WriteEnvValue_Key,
  Cli_Commands_Deploy_WriteEnvValue_Lines,
  Cli_Commands_Deploy_WriteEnvValue_Prefix,
  Cli_Commands_Deploy_WriteEnvValue_Returns,
  Cli_Commands_Deploy_WriteEnvValue_TargetDir,
  Cli_Commands_Deploy_WriteEnvValue_Updated,
  Cli_Commands_Deploy_WriteEnvValue_Value,
} from '../../types/cli/commands/deploy.d.ts';

/**
 * Deploy - Env Cloudflare Token Key.
 *
 * Environment variable name holding the Cloudflare API token read from .env
 * files (or the shell as a fallback) and saved after an interactive prompt.
 *
 * @since 1.0.0
 */
const ENV_CLOUDFLARE_TOKEN_KEY: Cli_Commands_Deploy_EnvKey = 'CLOUDFLARE_API_TOKEN';

/**
 * Deploy - Env Admin Token Key.
 *
 * Environment variable name holding the Bearer token uploaded as the Worker's
 * ADMIN_TOKEN secret for authenticated /v1/admin/consents queries.
 *
 * @since 1.0.0
 */
const ENV_ADMIN_TOKEN_KEY: Cli_Commands_Deploy_EnvKey = 'COOKIEGATE_ADMIN_TOKEN';

/**
 * Deploy - Env Cloudflare Account ID Key.
 *
 * Environment variable name that picks the Cloudflare account for a workers.dev
 * deploy when the API token can reach more than one account.
 *
 * @since 1.1.0
 */
const ENV_CLOUDFLARE_ACCOUNT_ID_KEY: Cli_Commands_Deploy_EnvKey = 'CLOUDFLARE_ACCOUNT_ID';

/**
 * Deploy - Account ID Hint.
 *
 * Tells people where to copy their Cloudflare account ID from, shared by every
 * message that asks them to set CLOUDFLARE_ACCOUNT_ID.
 *
 * @since 1.1.0
 */
const ACCOUNT_ID_HINT: Cli_Commands_Deploy_AccountIdHint = 'You can copy the ID from the address bar after you sign in to the Cloudflare dashboard: dash.cloudflare.com/<account-id>.';

/**
 * Deploy - Permissions Heading.
 *
 * Heading shown above the list of permissions the Cloudflare API token still
 * needs, both in the non-interactive error and the interactive warning.
 *
 * @since 1.1.0
 */
const PERMISSIONS_HEADING: Cli_Commands_Deploy_PermissionsHeading = 'Cloudflare API token needs these permissions:';

/**
 * Deploy - Format Account Name.
 *
 * Removes control characters from a Cloudflare account name before it is
 * printed, so a crafted name cannot move the cursor or recolor the terminal.
 *
 * @param {Cli_Commands_Deploy_FormatAccountName_Name} name - Name.
 *
 * @returns {Cli_Commands_Deploy_FormatAccountName_Returns}
 *
 * @since 1.1.0
 */
function formatAccountName(name: Cli_Commands_Deploy_FormatAccountName_Name): Cli_Commands_Deploy_FormatAccountName_Returns {
  return Array.from(name).filter((character) => PATTERN_CONTROL_CHARACTER.test(character) === false).join('');
}

/**
 * Deploy - Write Env Value.
 *
 * Saves or updates one secret key in the target .env file through an atomic
 * 0600 replace so tokens stay readable only by the current user.
 *
 * @param {Cli_Commands_Deploy_WriteEnvValue_Key}       key       - Key.
 * @param {Cli_Commands_Deploy_WriteEnvValue_Value}     value     - Value.
 * @param {Cli_Commands_Deploy_WriteEnvValue_TargetDir} targetDir - Target dir.
 *
 * @returns {Cli_Commands_Deploy_WriteEnvValue_Returns}
 *
 * @since 1.0.0
 */
function writeEnvValue(
  key: Cli_Commands_Deploy_WriteEnvValue_Key,
  value: Cli_Commands_Deploy_WriteEnvValue_Value,
  targetDir: Cli_Commands_Deploy_WriteEnvValue_TargetDir,
): Cli_Commands_Deploy_WriteEnvValue_Returns {
  const envPath: Cli_Commands_Deploy_WriteEnvValue_EnvPath = resolve(targetDir, '.env');
  const prefix: Cli_Commands_Deploy_WriteEnvValue_Prefix = `${key}=`;
  const lines: Cli_Commands_Deploy_WriteEnvValue_Lines = (existsSync(envPath) === true) ? readFileSync(envPath, 'utf-8').split('\n') : [];
  let updated: Cli_Commands_Deploy_WriteEnvValue_Updated = false;
  const nextLines: Cli_Commands_Deploy_WriteEnvValue_Lines = lines.map((line) => {
    if (line.trim().startsWith(prefix) === true) {
      updated = true;

      return `${key}=${value}`;
    }

    return line;
  });

  if (updated === false) {
    while (nextLines.length > 0 && nextLines[nextLines.length - 1] === '') {
      nextLines.pop();
    }

    nextLines.push(`${key}=${value}`);
  }

  const content: Cli_Commands_Deploy_WriteEnvValue_Content = `${nextLines.join('\n').trimEnd()}\n`;

  writeSecretFileSync(envPath, content);

  return;
}

/**
 * Deploy - Resolve API Token.
 *
 * Reads CLOUDFLARE_API_TOKEN from the .env beside the active config.json (then
 * the shell) and prompts interactively when missing or expired.
 *
 * @param {Cli_Commands_Deploy_ResolveApiToken_ConfigDir}   configDir   - Config dir.
 * @param {Cli_Commands_Deploy_ResolveApiToken_Interactive} interactive - Interactive.
 *
 * @returns {Cli_Commands_Deploy_ResolveApiToken_Returns}
 *
 * @since 1.0.0
 */
async function resolveApiToken(
  configDir: Cli_Commands_Deploy_ResolveApiToken_ConfigDir,
  interactive: Cli_Commands_Deploy_ResolveApiToken_Interactive,
): Cli_Commands_Deploy_ResolveApiToken_Returns {
  const envToken: Cli_Commands_Deploy_ResolveApiToken_EnvToken = readEnvValue(ENV_CLOUDFLARE_TOKEN_KEY, configDir);

  if (envToken !== undefined) {
    if (await CloudflareClient.verifyToken(envToken) === true) {
      return envToken;
    }

    if (interactive === false) {
      throw new Error(`API token is invalid or expired. Update CLOUDFLARE_API_TOKEN in "${join(configDir, '.env')}".`);
    }

    Logger.warn('Saved CLOUDFLARE_API_TOKEN is invalid or expired.');
  } else {
    if (interactive === false) {
      throw new Error(`No Cloudflare API token found. Add CLOUDFLARE_API_TOKEN=<your-token> to "${join(configDir, '.env')}" or run the CLI without a command for guided setup.`);
    }

    Logger.warn('No Cloudflare API token found. Let us set one up.');
  }

  Logger.info('');
  Logger.info('Create a custom Cloudflare API token at https://dash.cloudflare.com/profile/api-tokens with:');
  Logger.info('  - Account | Workers Scripts | Edit');
  Logger.info('  - Account | Workers KV Storage | Edit');
  Logger.info('  - Zone | Workers Routes | Edit (only when settings.base_domain sets a custom domain)');
  Logger.info('Without a custom domain, the two Account permissions are enough.');
  Logger.info('An account API token works too: in the Cloudflare dashboard, go to Manage account > Account API tokens.');
  Logger.info('');

  const promptResult: Cli_Commands_Deploy_ResolveApiToken_PromptResult = await prompts({
    type: 'password',
    name: 'apiToken',
    message: 'Paste your Cloudflare API token:',
    validate: (value) => (
      typeof value === 'string'
      && value.trim().length > 0
    )
    || 'Token is required',
  });

  if (typeof promptResult['apiToken'] !== 'string' || promptResult['apiToken'].trim() === '') {
    throw new Error('Cloudflare API token is required to deploy.');
  }

  const token: Cli_Commands_Deploy_ResolveApiToken_Token = promptResult['apiToken'].trim();

  if (await CloudflareClient.verifyToken(token) === false) {
    throw new Error('Cloudflare API token is invalid. Please check the token and try again.');
  }

  writeEnvValue(ENV_CLOUDFLARE_TOKEN_KEY, token, configDir);

  Logger.info(`Saved CLOUDFLARE_API_TOKEN to "${join(configDir, '.env')}".`);

  return token;
}

/**
 * Deploy - Get Zone Info.
 *
 * Walks progressively shorter domain suffixes to find the matching Cloudflare
 * zone for settings.base_domain and returns its zone and account identifiers.
 *
 * @param {Cli_Commands_Deploy_GetZoneInfo_Token}      token      - Token.
 * @param {Cli_Commands_Deploy_GetZoneInfo_BaseDomain} baseDomain - Base domain.
 *
 * @returns {Cli_Commands_Deploy_GetZoneInfo_Returns}
 *
 * @since 1.0.0
 */
async function getZoneInfo(
  token: Cli_Commands_Deploy_GetZoneInfo_Token,
  baseDomain: Cli_Commands_Deploy_GetZoneInfo_BaseDomain,
): Cli_Commands_Deploy_GetZoneInfo_Returns {
  const parts: Cli_Commands_Deploy_GetZoneInfo_Parts = baseDomain.split('.');
  const candidates: Cli_Commands_Deploy_GetZoneInfo_Candidates = parts
    .slice(0, parts.length - 1)
    .map((_unused, index) => parts.slice(index).join('.'));

  for (const candidate of candidates) {
    const zone: Cli_Commands_Deploy_GetZoneInfo_Zone = await CloudflareClient.findZone(token, candidate);

    if (zone !== undefined) {
      return zone;
    }
  }

  throw new Error(`Failed to find Cloudflare zone for "${baseDomain}". Add the domain to your Cloudflare account first.`);
}

/**
 * Deploy - Build Account Choices.
 *
 * Turns Cloudflare accounts into picker choices labelled "name (id)", with
 * control characters removed from each name before it reaches the terminal.
 *
 * @param {Cli_Commands_Deploy_BuildAccountChoices_Accounts} accounts - Accounts.
 *
 * @returns {Cli_Commands_Deploy_BuildAccountChoices_Returns}
 *
 * @since 1.1.0
 */
export function buildAccountChoices(accounts: Cli_Commands_Deploy_BuildAccountChoices_Accounts): Cli_Commands_Deploy_BuildAccountChoices_Returns {
  return accounts.map((account) => ({
    title: `${formatAccountName(account['name'])} (${account['id']})`,
    value: account['id'],
  }));
}

/**
 * Deploy - Resolve Account ID.
 *
 * Finds the Cloudflare account for a workers.dev deploy. A configured
 * CLOUDFLARE_ACCOUNT_ID wins, then the only account, then a pick; returns
 * undefined when the pick is cancelled.
 *
 * @param {Cli_Commands_Deploy_ResolveAccountId_Token}       token       - Token.
 * @param {Cli_Commands_Deploy_ResolveAccountId_ConfigDir}   configDir   - Config dir.
 * @param {Cli_Commands_Deploy_ResolveAccountId_Interactive} interactive - Interactive.
 *
 * @returns {Cli_Commands_Deploy_ResolveAccountId_Returns}
 *
 * @since 1.1.0
 */
export async function resolveAccountId(
  token: Cli_Commands_Deploy_ResolveAccountId_Token,
  configDir: Cli_Commands_Deploy_ResolveAccountId_ConfigDir,
  interactive: Cli_Commands_Deploy_ResolveAccountId_Interactive,
): Cli_Commands_Deploy_ResolveAccountId_Returns {
  const accounts: Cli_Commands_Deploy_ResolveAccountId_Accounts = await CloudflareClient.listAccounts(token);

  if (accounts.length === 0) {
    throw new Error('This API token can\'t reach any Cloudflare account. Give it access to the account that should run the Worker at https://dash.cloudflare.com/profile/api-tokens.');
  }

  const envPath: Cli_Commands_Deploy_ResolveAccountId_EnvPath = join(configDir, '.env');
  const configuredId: Cli_Commands_Deploy_ResolveAccountId_ConfiguredId = readEnvValue(ENV_CLOUDFLARE_ACCOUNT_ID_KEY, configDir);

  if (configuredId !== undefined) {
    // Never echo a malformed value: it may be a pasted secret.
    if (PATTERN_CLOUDFLARE_ACCOUNT_ID.test(configuredId) === false) {
      throw new Error(`CLOUDFLARE_ACCOUNT_ID in "${envPath}" or the shell is not a valid Cloudflare account ID. An account ID is 32 characters long and uses only 0-9 and a-f. ${ACCOUNT_ID_HINT}`);
    }

    const configuredAccount: Cli_Commands_Deploy_ResolveAccountId_ConfiguredAccount = accounts.find((account) => account['id'].toLowerCase() === configuredId.toLowerCase());

    if (configuredAccount === undefined) {
      throw new Error(`CLOUDFLARE_ACCOUNT_ID ending in "${configuredId.slice(-4)}" is not an account this API token can reach. Check the account ID in "${envPath}" or the shell, or use a token for that account. ${ACCOUNT_ID_HINT}`);
    }

    return configuredAccount['id'];
  }

  const onlyAccount: Cli_Commands_Deploy_ResolveAccountId_OnlyAccount = (accounts.length === 1) ? accounts[0] : undefined;

  if (onlyAccount !== undefined) {
    return onlyAccount['id'];
  }

  const accountList: Cli_Commands_Deploy_ResolveAccountId_AccountList = accounts.map((account) => `  - ${formatAccountName(account['name'])} (${account['id']})`);

  if (interactive === false) {
    throw new Error([
      `Your Cloudflare API token can access several accounts (${String(accounts.length)}), so CookieGate cannot tell which one to use. Add CLOUDFLARE_ACCOUNT_ID=<account-id> to "${envPath}" with one of these IDs:`,
      ...accountList,
      ACCOUNT_ID_HINT,
    ].join('\n'));
  }

  const promptResult: Cli_Commands_Deploy_ResolveAccountId_PromptResult = await prompts({
    type: 'select',
    name: 'accountId',
    message: 'Your API token can access several Cloudflare accounts. Which one should CookieGate deploy to?',
    choices: buildAccountChoices(accounts),
  });
  const pickedAccountId: Cli_Commands_Deploy_ResolveAccountId_PickedAccountId = promptResult['accountId'];

  if (typeof pickedAccountId !== 'string' || pickedAccountId === '') {
    return undefined;
  }

  Logger.info(`Tip: to skip this question next time, add CLOUDFLARE_ACCOUNT_ID=${pickedAccountId} to "${envPath}".`);

  return pickedAccountId;
}

/**
 * Deploy - Verify Permissions.
 *
 * Verifies that the token has Workers Scripts and KV Storage access on the
 * account, plus Workers Routes on the zone when a custom domain is used.
 *
 * @param {Cli_Commands_Deploy_VerifyPermissions_Token}       token       - Token.
 * @param {Cli_Commands_Deploy_VerifyPermissions_ZoneId}      zoneId      - Zone id.
 * @param {Cli_Commands_Deploy_VerifyPermissions_AccountId}   accountId   - Account id.
 * @param {Cli_Commands_Deploy_VerifyPermissions_Interactive} interactive - Interactive.
 *
 * @returns {Cli_Commands_Deploy_VerifyPermissions_Returns}
 *
 * @since 1.0.0
 */
async function verifyPermissions(
  token: Cli_Commands_Deploy_VerifyPermissions_Token,
  zoneId: Cli_Commands_Deploy_VerifyPermissions_ZoneId,
  accountId: Cli_Commands_Deploy_VerifyPermissions_AccountId,
  interactive: Cli_Commands_Deploy_VerifyPermissions_Interactive,
): Cli_Commands_Deploy_VerifyPermissions_Returns {
  const missing: Cli_Commands_Deploy_VerifyPermissions_Missing = await CloudflareClient.findMissingPermissions(token, zoneId, accountId);

  if (missing.length === 0) {
    return;
  }

  if (interactive === false) {
    const missingMessage: Cli_Commands_Deploy_VerifyPermissions_MissingMessage = [
      PERMISSIONS_HEADING,
      ...missing.map((permission) => `  - ${permission}`),
      '',
      'Update your token at https://dash.cloudflare.com/profile/api-tokens',
    ].join('\n');

    throw new Error(missingMessage);
  }

  Logger.warn(PERMISSIONS_HEADING);

  for (const permission of missing) {
    Logger.warn(`  - ${permission}`);
  }

  Logger.info('Update your token at https://dash.cloudflare.com/profile/api-tokens');

  const promptResult: Cli_Commands_Deploy_VerifyPermissions_PromptResult = await prompts({
    type: 'confirm',
    name: 'ready',
    message: 'Permissions updated? Press Enter to retry.',
    initial: true,
  });

  if (promptResult['ready'] !== true) {
    throw new Error('Deploy cancelled. Update your API token permissions and try again.');
  }

  return verifyPermissions(token, zoneId, accountId, interactive);
}

/**
 * Deploy - Get Workers Dev URL.
 *
 * Builds the https://<worker_name>.<subdomain>.workers.dev address from the
 * account's workers.dev subdomain, or returns undefined when none is registered.
 *
 * @param {Cli_Commands_Deploy_GetWorkersDevUrl_Token}      token      - Token.
 * @param {Cli_Commands_Deploy_GetWorkersDevUrl_AccountId}  accountId  - Account id.
 * @param {Cli_Commands_Deploy_GetWorkersDevUrl_WorkerName} workerName - Worker name.
 *
 * @returns {Cli_Commands_Deploy_GetWorkersDevUrl_Returns}
 *
 * @since 1.1.0
 */
export async function getWorkersDevUrl(
  token: Cli_Commands_Deploy_GetWorkersDevUrl_Token,
  accountId: Cli_Commands_Deploy_GetWorkersDevUrl_AccountId,
  workerName: Cli_Commands_Deploy_GetWorkersDevUrl_WorkerName,
): Cli_Commands_Deploy_GetWorkersDevUrl_Returns {
  const subdomain: Cli_Commands_Deploy_GetWorkersDevUrl_Subdomain = await CloudflareClient.getWorkersSubdomain(token, accountId);

  return (subdomain !== undefined) ? `https://${workerName}.${subdomain}.workers.dev` : undefined;
}

/**
 * Deploy - Ensure Kv Namespace.
 *
 * Reuses an existing CONSENT_LOGS KV namespace for the Worker or creates a new
 * one named "<worker_name>-consent-logs" when absent.
 *
 * @param {Cli_Commands_Deploy_EnsureKvNamespace_Token}      token      - Token.
 * @param {Cli_Commands_Deploy_EnsureKvNamespace_AccountId}  accountId  - Account id.
 * @param {Cli_Commands_Deploy_EnsureKvNamespace_WorkerName} workerName - Worker name.
 *
 * @returns {Cli_Commands_Deploy_EnsureKvNamespace_Returns}
 *
 * @since 1.0.0
 */
async function ensureKvNamespace(
  token: Cli_Commands_Deploy_EnsureKvNamespace_Token,
  accountId: Cli_Commands_Deploy_EnsureKvNamespace_AccountId,
  workerName: Cli_Commands_Deploy_EnsureKvNamespace_WorkerName,
): Cli_Commands_Deploy_EnsureKvNamespace_Returns {
  const allNamespaces: Cli_Commands_Deploy_EnsureKvNamespace_AllNamespaces = await CloudflareClient.listKvNamespaces(token, accountId);
  const kvTitle: Cli_Commands_Deploy_EnsureKvNamespace_KvTitle = `${workerName}-consent-logs`;
  const existing: Cli_Commands_Deploy_EnsureKvNamespace_Existing = allNamespaces.find((namespace) => namespace['title'] === kvTitle);

  if (existing !== undefined) {
    return existing['id'];
  }

  return CloudflareClient.createKvNamespace(token, accountId, kvTitle);
}

/**
 * Deploy - Ensure Admin Token Secret.
 *
 * Uploads COOKIEGATE_ADMIN_TOKEN as the Worker's ADMIN_TOKEN secret, or
 * generates and saves a secure random token during interactive deploys.
 *
 * @param {Cli_Commands_Deploy_EnsureAdminTokenSecret_Token}       token       - Token.
 * @param {Cli_Commands_Deploy_EnsureAdminTokenSecret_AccountId}   accountId   - Account id.
 * @param {Cli_Commands_Deploy_EnsureAdminTokenSecret_WorkerName}  workerName  - Worker name.
 * @param {Cli_Commands_Deploy_EnsureAdminTokenSecret_ConfigDir}   configDir   - Config dir.
 * @param {Cli_Commands_Deploy_EnsureAdminTokenSecret_Interactive} interactive - Interactive.
 *
 * @returns {Cli_Commands_Deploy_EnsureAdminTokenSecret_Returns}
 *
 * @since 1.0.0
 */
async function ensureAdminTokenSecret(
  token: Cli_Commands_Deploy_EnsureAdminTokenSecret_Token,
  accountId: Cli_Commands_Deploy_EnsureAdminTokenSecret_AccountId,
  workerName: Cli_Commands_Deploy_EnsureAdminTokenSecret_WorkerName,
  configDir: Cli_Commands_Deploy_EnsureAdminTokenSecret_ConfigDir,
  interactive: Cli_Commands_Deploy_EnsureAdminTokenSecret_Interactive,
): Cli_Commands_Deploy_EnsureAdminTokenSecret_Returns {
  let adminToken: Cli_Commands_Deploy_EnsureAdminTokenSecret_AdminToken = readEnvValue(ENV_ADMIN_TOKEN_KEY, configDir);

  if (adminToken === undefined) {
    const existingSecrets: Cli_Commands_Deploy_EnsureAdminTokenSecret_ExistingSecrets = await CloudflareClient.listWorkerSecretNames(token, accountId, workerName);

    if (existingSecrets.includes('ADMIN_TOKEN') === true) {
      Logger.info('ADMIN_TOKEN secret is already configured on the Worker.');

      return;
    }

    if (interactive === false) {
      Logger.warn(`COOKIEGATE_ADMIN_TOKEN is not set in "${join(configDir, '.env')}"; skipping ADMIN_TOKEN secret upload.`);

      return;
    }

    const generatedToken: Cli_Commands_Deploy_EnsureAdminTokenSecret_GeneratedToken = randomBytes(32).toString('hex');

    writeEnvValue(ENV_ADMIN_TOKEN_KEY, generatedToken, configDir);
    adminToken = generatedToken;
    Logger.info(`Generated COOKIEGATE_ADMIN_TOKEN and saved it to "${join(configDir, '.env')}".`);
  }

  const secretStatus: Cli_Commands_Deploy_EnsureAdminTokenSecret_SecretStatus = await CloudflareClient.putWorkerSecret(
    token,
    accountId,
    workerName,
    'ADMIN_TOKEN',
    adminToken,
  );

  if (secretStatus === 'missing_worker') {
    throw new Error(`Worker "${workerName}" was not found when uploading ADMIN_TOKEN.`);
  }

  Logger.info('ADMIN_TOKEN secret synced to Worker.');

  return;
}

/**
 * Deploy - Deploy.
 *
 * Orchestrates the full self-contained CookieGate deployment: token check,
 * account or zone lookup, permission checks, CONSENT_LOGS KV, wrangler.toml,
 * Wrangler deploy, and ADMIN_TOKEN sync, on a custom domain or workers.dev.
 *
 * @param {Cli_Commands_Deploy_Deploy_ConfigPath}  configPath    - Config path.
 * @param {Cli_Commands_Deploy_Deploy_Interactive} [interactive] - Interactive.
 *
 * @returns {Cli_Commands_Deploy_Deploy_Returns}
 *
 * @since 1.0.0
 */
export async function deploy(
  configPath: Cli_Commands_Deploy_Deploy_ConfigPath,
  interactive: Cli_Commands_Deploy_Deploy_Interactive = false,
): Cli_Commands_Deploy_Deploy_Returns {
  const configDir: Cli_Commands_Deploy_Deploy_ConfigDir = dirname(resolve(configPath));

  loadEnvForConfig(configDir);

  Logger.info('Validating config.json...');

  const config: Cli_Commands_Deploy_Deploy_Config = loadConfigSync(configPath);

  for (const banner of config['banners']) {
    for (const warning of collectBannerWarnings(banner)) {
      Logger.warn(warning);
    }
  }

  for (const warning of collectConfigWarnings(config)) {
    Logger.warn(warning);
  }

  const settings: Cli_Commands_Deploy_Deploy_Settings = config['settings'];
  const workerName: Cli_Commands_Deploy_Deploy_WorkerName = settings['worker_name'];
  const baseDomain: Cli_Commands_Deploy_Deploy_BaseDomain = (settings['base_domain'] ?? '').trim();
  const workersDev: Cli_Commands_Deploy_Deploy_WorkersDev = baseDomain === '';

  if (workersDev === true && workerName.includes('_') === true) {
    throw new Error(`settings.worker_name "${workerName}" has an underscore, which cannot be part of a workers.dev web address. Rename it (for example "${workerName.replaceAll('_', '-')}") or set settings.base_domain to use your own domain.`);
  }

  Logger.info('Checking Cloudflare authentication...');

  const token: Cli_Commands_Deploy_Deploy_Token = await resolveApiToken(configDir, interactive);

  Logger.info('Authenticated with Cloudflare.');

  if (workersDev === true) {
    Logger.info('No custom domain is set (settings.base_domain), so CookieGate will use your free workers.dev address.');
  }

  Logger.info('Verifying Cloudflare account and API token permissions...');

  const accountId: Cli_Commands_Deploy_Deploy_AccountId = (workersDev === true) ? await resolveAccountId(token, configDir, interactive) : undefined;

  if (workersDev === true && accountId === undefined) {
    throw new Error('Deploy cancelled because no Cloudflare account was chosen. Run deploy again and pick one, or set CLOUDFLARE_ACCOUNT_ID.');
  }

  const target: Cli_Commands_Deploy_Deploy_Target = (accountId !== undefined) ? {
    accountId,
    zoneId: undefined,
  } : await getZoneInfo(token, baseDomain);

  await verifyPermissions(token, target['zoneId'], target['accountId'], interactive);

  let workersDevUrl: Cli_Commands_Deploy_Deploy_WorkersDevUrl = undefined;

  if (workersDev === true) {
    Logger.info('Looking up the workers.dev subdomain...');

    // Wrangler only checks the subdomain after uploading, so stop here first when there is none.
    workersDevUrl = await getWorkersDevUrl(token, target['accountId'], workerName);

    if (workersDevUrl === undefined) {
      throw new Error(`This Cloudflare account has no workers.dev subdomain yet, so the Worker would have no public address. Register one at https://dash.cloudflare.com/${encodeURIComponent(target['accountId'])}/workers/onboarding, then run deploy again.`);
    }
  }

  Logger.info('Ensuring CONSENT_LOGS KV namespace...');

  const kvNamespaceId: Cli_Commands_Deploy_Deploy_KvNamespaceId = await ensureKvNamespace(token, target['accountId'], workerName);

  Logger.info('Generating wrangler.toml and bundled Worker config...');

  const wranglerTomlPath: Cli_Commands_Deploy_Deploy_WranglerTomlPath = getWranglerTomlPath(configPath);

  generateWranglerToml(configPath, wranglerTomlPath, target['accountId'], kvNamespaceId);

  Logger.info('Deploying CookieGate Worker via Wrangler...');

  const deployed: Cli_Commands_Deploy_Deploy_Deployed = WranglerAdapter.deploy(wranglerTomlPath, token, target['accountId']);

  if (deployed === false) {
    throw new Error('Wrangler deployment failed.');
  }

  await ensureAdminTokenSecret(token, target['accountId'], workerName, configDir, interactive);

  const liveUrl: Cli_Commands_Deploy_Deploy_LiveUrl = (workersDevUrl !== undefined) ? workersDevUrl : `https://${baseDomain}`;
  const previousUrl: Cli_Commands_Deploy_Deploy_PreviousUrl = readDeployedUrl(configPath);

  // Wrangler never detaches a custom domain, so switching to workers.dev leaves the old one attached.
  if (
    workersDev === true
    && previousUrl !== undefined
    && new URL(previousUrl).hostname.endsWith('.workers.dev') === false
  ) {
    Logger.warn(`Your last deploy used the custom domain ${new URL(previousUrl).hostname}. It may still point to this Worker. Remove it in the Cloudflare dashboard (Workers & Pages > ${workerName} > Settings > Domains & Routes) if you no longer want it.`);
  }

  saveDeployedUrl(configPath, liveUrl);

  Logger.info(`Deploy complete (${String(config['banners'].length)} banner(s)).`);

  Logger.info(`Worker URL: ${liveUrl}`);

  return;
}
