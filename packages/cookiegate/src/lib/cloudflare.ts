import { PATTERN_CONTROL_CHARACTER } from './regex.js';
import {
  cloudflareAccountsSchema,
  cloudflareEnvelopeSchema,
  cloudflareKvNamespaceSchema,
  cloudflareKvNamespacesSchema,
  cloudflareTokenVerifySchema,
  cloudflareWorkerDomainsSchema,
  cloudflareWorkerSecretsSchema,
  cloudflareWorkersSubdomainSchema,
  cloudflareZonesSchema,
} from './schema.js';

import type {
  Lib_Cloudflare_AccountsMaxPages,
  Lib_Cloudflare_AccountsPageSize,
  Lib_Cloudflare_ApiBase,
  Lib_Cloudflare_KvMaxPages,
  Lib_Cloudflare_KvPageSize,
  Lib_Cloudflare_Runner_CreateKvNamespace_AccountId,
  Lib_Cloudflare_Runner_CreateKvNamespace_Namespace,
  Lib_Cloudflare_Runner_CreateKvNamespace_Returns,
  Lib_Cloudflare_Runner_CreateKvNamespace_Sent,
  Lib_Cloudflare_Runner_CreateKvNamespace_Title,
  Lib_Cloudflare_Runner_CreateKvNamespace_Token,
  Lib_Cloudflare_Runner_DescribeErrors_Characters,
  Lib_Cloudflare_Runner_DescribeErrors_Envelope,
  Lib_Cloudflare_Runner_DescribeErrors_Messages,
  Lib_Cloudflare_Runner_DescribeErrors_Returns,
  Lib_Cloudflare_Runner_FindMissingPermissions_AccountId,
  Lib_Cloudflare_Runner_FindMissingPermissions_HasKvStorage,
  Lib_Cloudflare_Runner_FindMissingPermissions_HasWorkersRoutes,
  Lib_Cloudflare_Runner_FindMissingPermissions_HasWorkersScripts,
  Lib_Cloudflare_Runner_FindMissingPermissions_Missing,
  Lib_Cloudflare_Runner_FindMissingPermissions_Returns,
  Lib_Cloudflare_Runner_FindMissingPermissions_Token,
  Lib_Cloudflare_Runner_FindMissingPermissions_ZoneId,
  Lib_Cloudflare_Runner_FindZone_Data,
  Lib_Cloudflare_Runner_FindZone_Envelope,
  Lib_Cloudflare_Runner_FindZone_FirstZone,
  Lib_Cloudflare_Runner_FindZone_Name,
  Lib_Cloudflare_Runner_FindZone_Response,
  Lib_Cloudflare_Runner_FindZone_Returns,
  Lib_Cloudflare_Runner_FindZone_Token,
  Lib_Cloudflare_Runner_FindZone_Zones,
  Lib_Cloudflare_Runner_GetTokenStatus_Data,
  Lib_Cloudflare_Runner_GetTokenStatus_Envelope,
  Lib_Cloudflare_Runner_GetTokenStatus_Parsed,
  Lib_Cloudflare_Runner_GetTokenStatus_Path,
  Lib_Cloudflare_Runner_GetTokenStatus_Response,
  Lib_Cloudflare_Runner_GetTokenStatus_Returns,
  Lib_Cloudflare_Runner_GetTokenStatus_Token,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_AccountId,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_NotRegistered,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_Parsed,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_Path,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_Returns,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_Sent,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_Subdomain,
  Lib_Cloudflare_Runner_GetWorkersSubdomain_Token,
  Lib_Cloudflare_Runner_HasPermission_Data,
  Lib_Cloudflare_Runner_HasPermission_Envelope,
  Lib_Cloudflare_Runner_HasPermission_Path,
  Lib_Cloudflare_Runner_HasPermission_Response,
  Lib_Cloudflare_Runner_HasPermission_Returns,
  Lib_Cloudflare_Runner_HasPermission_Token,
  Lib_Cloudflare_Runner_ListAccounts_Accounts,
  Lib_Cloudflare_Runner_ListAccounts_HasMore,
  Lib_Cloudflare_Runner_ListAccounts_Page,
  Lib_Cloudflare_Runner_ListAccounts_PageAccounts,
  Lib_Cloudflare_Runner_ListAccounts_Parsed,
  Lib_Cloudflare_Runner_ListAccounts_Path,
  Lib_Cloudflare_Runner_ListAccounts_ResultInfo,
  Lib_Cloudflare_Runner_ListAccounts_Returns,
  Lib_Cloudflare_Runner_ListAccounts_Sent,
  Lib_Cloudflare_Runner_ListAccounts_Token,
  Lib_Cloudflare_Runner_ListAccounts_TotalPages,
  Lib_Cloudflare_Runner_ListKvNamespaces_AccountId,
  Lib_Cloudflare_Runner_ListKvNamespaces_Cursor,
  Lib_Cloudflare_Runner_ListKvNamespaces_HasMore,
  Lib_Cloudflare_Runner_ListKvNamespaces_Namespaces,
  Lib_Cloudflare_Runner_ListKvNamespaces_NextCursor,
  Lib_Cloudflare_Runner_ListKvNamespaces_Page,
  Lib_Cloudflare_Runner_ListKvNamespaces_PageNamespaces,
  Lib_Cloudflare_Runner_ListKvNamespaces_Path,
  Lib_Cloudflare_Runner_ListKvNamespaces_Returns,
  Lib_Cloudflare_Runner_ListKvNamespaces_Sent,
  Lib_Cloudflare_Runner_ListKvNamespaces_Token,
  Lib_Cloudflare_Runner_ListWorkerDomains_AccountId,
  Lib_Cloudflare_Runner_ListWorkerDomains_Domains,
  Lib_Cloudflare_Runner_ListWorkerDomains_Path,
  Lib_Cloudflare_Runner_ListWorkerDomains_Returns,
  Lib_Cloudflare_Runner_ListWorkerDomains_Sent,
  Lib_Cloudflare_Runner_ListWorkerDomains_Token,
  Lib_Cloudflare_Runner_ListWorkerDomains_ZoneId,
  Lib_Cloudflare_Runner_ListWorkerSecretNames_AccountId,
  Lib_Cloudflare_Runner_ListWorkerSecretNames_Path,
  Lib_Cloudflare_Runner_ListWorkerSecretNames_Returns,
  Lib_Cloudflare_Runner_ListWorkerSecretNames_Secrets,
  Lib_Cloudflare_Runner_ListWorkerSecretNames_Sent,
  Lib_Cloudflare_Runner_ListWorkerSecretNames_Token,
  Lib_Cloudflare_Runner_ListWorkerSecretNames_WorkerName,
  Lib_Cloudflare_Runner_PutWorkerSecret_AccountId,
  Lib_Cloudflare_Runner_PutWorkerSecret_Name,
  Lib_Cloudflare_Runner_PutWorkerSecret_Path,
  Lib_Cloudflare_Runner_PutWorkerSecret_Returns,
  Lib_Cloudflare_Runner_PutWorkerSecret_Sent,
  Lib_Cloudflare_Runner_PutWorkerSecret_Token,
  Lib_Cloudflare_Runner_PutWorkerSecret_Value,
  Lib_Cloudflare_Runner_PutWorkerSecret_WorkerName,
  Lib_Cloudflare_Runner_Send_Body,
  Lib_Cloudflare_Runner_Send_Envelope,
  Lib_Cloudflare_Runner_Send_Headers,
  Lib_Cloudflare_Runner_Send_Method,
  Lib_Cloudflare_Runner_Send_Path,
  Lib_Cloudflare_Runner_Send_Response,
  Lib_Cloudflare_Runner_Send_ResponseData,
  Lib_Cloudflare_Runner_Send_Returns,
  Lib_Cloudflare_Runner_Send_Token,
  Lib_Cloudflare_Runner_VerifyToken_Accounts,
  Lib_Cloudflare_Runner_VerifyToken_Returns,
  Lib_Cloudflare_Runner_VerifyToken_Token,
  Lib_Cloudflare_Runner_VerifyToken_UserStatus,
} from '../types/lib/cloudflare.d.ts';

/**
 * Cloudflare - API Base.
 *
 * Base URL for the Cloudflare v4 REST API that deploy uses for token checks,
 * zone lookups, KV namespaces, Worker secrets, and custom domain verification.
 *
 * @since 1.0.0
 */
const CLOUDFLARE_API_BASE: Lib_Cloudflare_ApiBase = 'https://api.cloudflare.com/client/v4';

/**
 * Cloudflare - Kv Page Size.
 *
 * Maximum number of KV namespaces requested per API page during pagination.
 * A full page with a cursor signals that additional namespaces remain.
 *
 * @since 1.0.0
 */
const KV_PAGE_SIZE: Lib_Cloudflare_KvPageSize = 100;

/**
 * Cloudflare - Accounts Page Size.
 *
 * Number of accounts requested per page when deploy looks up the accounts
 * a token can reach. A full page means another page may follow.
 *
 * @since 1.1.0
 */
const ACCOUNTS_PAGE_SIZE: Lib_Cloudflare_AccountsPageSize = 50;

/**
 * Cloudflare - Accounts Max Pages.
 *
 * Upper bound on account pages read in one lookup. A list that is still going
 * after this many pages stops with an error instead of looping forever.
 *
 * @since 1.1.0
 */
const ACCOUNTS_MAX_PAGES: Lib_Cloudflare_AccountsMaxPages = 100;

/**
 * Cloudflare - Kv Max Pages.
 *
 * Upper bound on KV namespace pages read in one lookup. A list that is still
 * going after this many pages stops with an error instead of looping forever.
 *
 * @since 1.1.0
 */
const KV_MAX_PAGES: Lib_Cloudflare_KvMaxPages = 100;

/**
 * Cloudflare.
 *
 * Project-owned adapter around the Cloudflare REST v4 API used by CookieGate
 * deployment. Keeps endpoints, auth headers, and Zod response parsing isolated.
 *
 * @since 1.0.0
 */
export class Runner {
  /**
   * Cloudflare - Verify Token.
   *
   * Confirms the API token is active before provisioning. User tokens verify at
   * /user/tokens/verify; account-owned tokens verify at the account endpoint.
   *
   * @param {Lib_Cloudflare_Runner_VerifyToken_Token} token - Token.
   *
   * @returns {Lib_Cloudflare_Runner_VerifyToken_Returns}
   *
   * @since 1.0.0
   */
  public static async verifyToken(token: Lib_Cloudflare_Runner_VerifyToken_Token): Lib_Cloudflare_Runner_VerifyToken_Returns {
    const userStatus: Lib_Cloudflare_Runner_VerifyToken_UserStatus = await Runner.getTokenStatus(token, '/user/tokens/verify');

    // The user endpoint knows this token, so it is a user token and the account endpoints cannot help.
    if (userStatus !== undefined) {
      return userStatus === 'active';
    }

    let accounts: Lib_Cloudflare_Runner_VerifyToken_Accounts = [];

    try {
      accounts = await Runner.listAccounts(token);
    } catch {
      return false;
    }

    for (const account of accounts) {
      if (await Runner.getTokenStatus(token, `/accounts/${encodeURIComponent(account['id'])}/tokens/verify`) === 'active') {
        return true;
      }
    }

    return false;
  }

  /**
   * Cloudflare - Find Zone.
   *
   * Looks up a Cloudflare zone by exact domain name and returns its zone ID,
   * account ID, and canonical name, or undefined if not found or inaccessible.
   *
   * @param {Lib_Cloudflare_Runner_FindZone_Token} token - Token.
   * @param {Lib_Cloudflare_Runner_FindZone_Name}  name  - Name.
   *
   * @returns {Lib_Cloudflare_Runner_FindZone_Returns}
   *
   * @since 1.0.0
   */
  public static async findZone(
    token: Lib_Cloudflare_Runner_FindZone_Token,
    name: Lib_Cloudflare_Runner_FindZone_Name,
  ): Lib_Cloudflare_Runner_FindZone_Returns {
    const response: Lib_Cloudflare_Runner_FindZone_Response = await fetch(`${CLOUDFLARE_API_BASE}/zones?name=${encodeURIComponent(name)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response['ok'] === false) {
      return undefined;
    }

    const data: Lib_Cloudflare_Runner_FindZone_Data = await response.json();
    const envelope: Lib_Cloudflare_Runner_FindZone_Envelope = cloudflareEnvelopeSchema.parse(data);

    if (envelope['success'] === false) {
      return undefined;
    }

    const zones: Lib_Cloudflare_Runner_FindZone_Zones = cloudflareZonesSchema.parse(envelope['result']);
    const firstZone: Lib_Cloudflare_Runner_FindZone_FirstZone = zones[0];

    if (firstZone === undefined) {
      return undefined;
    }

    return {
      zoneId: firstZone['id'],
      accountId: firstZone['account']['id'],
      zoneName: firstZone['name'],
    };
  }

  /**
   * Cloudflare - List Accounts.
   *
   * Lists every Cloudflare account the token can reach, page by page, until
   * result_info.total_pages (or a short page) and never past the page limit.
   *
   * @param {Lib_Cloudflare_Runner_ListAccounts_Token} token - Token.
   *
   * @returns {Lib_Cloudflare_Runner_ListAccounts_Returns}
   *
   * @since 1.1.0
   */
  public static async listAccounts(token: Lib_Cloudflare_Runner_ListAccounts_Token): Lib_Cloudflare_Runner_ListAccounts_Returns {
    const accounts: Lib_Cloudflare_Runner_ListAccounts_Accounts = [];
    let page: Lib_Cloudflare_Runner_ListAccounts_Page = 1;
    let hasMore: Lib_Cloudflare_Runner_ListAccounts_HasMore = true;

    while (hasMore === true) {
      if (page > ACCOUNTS_MAX_PAGES) {
        throw new Error(`Stopped listing Cloudflare accounts after ${String(ACCOUNTS_MAX_PAGES)} pages because the list did not end.`);
      }

      const path: Lib_Cloudflare_Runner_ListAccounts_Path = `/accounts?page=${String(page)}&per_page=${String(ACCOUNTS_PAGE_SIZE)}`;
      const sent: Lib_Cloudflare_Runner_ListAccounts_Sent = await Runner.send(token, 'GET', path, undefined);

      if (sent['envelope']['success'] === false) {
        throw new Error(`Cloudflare API GET ${path} failed: ${Runner.describeErrors(sent['envelope'])}`);
      }

      const parsed: Lib_Cloudflare_Runner_ListAccounts_Parsed = cloudflareAccountsSchema.safeParse(sent['envelope']['result']);

      if (parsed['success'] === false) {
        throw new Error(`Cloudflare API GET ${path} returned an account list that could not be read.`);
      }

      const pageAccounts: Lib_Cloudflare_Runner_ListAccounts_PageAccounts = parsed['data'];
      const resultInfo: Lib_Cloudflare_Runner_ListAccounts_ResultInfo = sent['envelope']['result_info'];
      const totalPages: Lib_Cloudflare_Runner_ListAccounts_TotalPages = (resultInfo !== undefined) ? resultInfo['total_pages'] : undefined;

      accounts.push(...pageAccounts.map((account) => ({
        id: account['id'],
        name: account['name'],
      })));

      // Without total_pages, a short page is the last one.
      hasMore = (totalPages !== undefined) ? page < totalPages : pageAccounts.length >= ACCOUNTS_PAGE_SIZE;
      page += 1;
    }

    return accounts;
  }

  /**
   * Cloudflare - Find Missing Permissions.
   *
   * Probes each Cloudflare permission scope required by CookieGate deployment
   * and returns human-readable labels for every missing permission.
   *
   * @param {Lib_Cloudflare_Runner_FindMissingPermissions_Token}     token     - Token.
   * @param {Lib_Cloudflare_Runner_FindMissingPermissions_ZoneId}    zoneId    - Zone id.
   * @param {Lib_Cloudflare_Runner_FindMissingPermissions_AccountId} accountId - Account id.
   *
   * @returns {Lib_Cloudflare_Runner_FindMissingPermissions_Returns}
   *
   * @since 1.0.0
   */
  public static async findMissingPermissions(
    token: Lib_Cloudflare_Runner_FindMissingPermissions_Token,
    zoneId: Lib_Cloudflare_Runner_FindMissingPermissions_ZoneId,
    accountId: Lib_Cloudflare_Runner_FindMissingPermissions_AccountId,
  ): Lib_Cloudflare_Runner_FindMissingPermissions_Returns {
    const encodedAccountId: Lib_Cloudflare_Runner_FindMissingPermissions_AccountId = encodeURIComponent(accountId);
    const hasWorkersScripts: Lib_Cloudflare_Runner_FindMissingPermissions_HasWorkersScripts = await Runner.hasPermission(token, `/accounts/${encodedAccountId}/workers/scripts`);
    const hasKvStorage: Lib_Cloudflare_Runner_FindMissingPermissions_HasKvStorage = await Runner.hasPermission(token, `/accounts/${encodedAccountId}/storage/kv/namespaces?per_page=1`);
    const hasWorkersRoutes: Lib_Cloudflare_Runner_FindMissingPermissions_HasWorkersRoutes = (zoneId !== undefined) ? await Runner.hasPermission(token, `/zones/${encodeURIComponent(zoneId)}/workers/routes`) : true;
    const missing: Lib_Cloudflare_Runner_FindMissingPermissions_Missing = [];

    if (hasWorkersScripts === false) {
      missing.push('Account > Workers Scripts > Edit');
    }

    if (hasKvStorage === false) {
      missing.push('Account > Workers KV Storage > Edit');
    }

    if (hasWorkersRoutes === false) {
      missing.push('Zone > Workers Routes > Edit');
    }

    return missing;
  }

  /**
   * Cloudflare - List Kv Namespaces.
   *
   * Lists all Workers KV namespaces on the account using cursor pagination so
   * existing CONSENT_LOGS namespaces are reused without creating duplicates.
   *
   * @param {Lib_Cloudflare_Runner_ListKvNamespaces_Token}     token     - Token.
   * @param {Lib_Cloudflare_Runner_ListKvNamespaces_AccountId} accountId - Account id.
   *
   * @returns {Lib_Cloudflare_Runner_ListKvNamespaces_Returns}
   *
   * @since 1.0.0
   */
  public static async listKvNamespaces(
    token: Lib_Cloudflare_Runner_ListKvNamespaces_Token,
    accountId: Lib_Cloudflare_Runner_ListKvNamespaces_AccountId,
  ): Lib_Cloudflare_Runner_ListKvNamespaces_Returns {
    const namespaces: Lib_Cloudflare_Runner_ListKvNamespaces_Namespaces = [];
    let cursor: Lib_Cloudflare_Runner_ListKvNamespaces_Cursor = undefined;
    let hasMore: Lib_Cloudflare_Runner_ListKvNamespaces_HasMore = true;

    const encodedAccountId: Lib_Cloudflare_Runner_ListKvNamespaces_AccountId = encodeURIComponent(accountId);
    let page: Lib_Cloudflare_Runner_ListKvNamespaces_Page = 0;

    while (hasMore === true) {
      page += 1;

      if (page > KV_MAX_PAGES) {
        throw new Error(`Stopped listing Workers KV namespaces after ${String(KV_MAX_PAGES)} pages because the list did not end.`);
      }

      const path: Lib_Cloudflare_Runner_ListKvNamespaces_Path = (cursor !== undefined) ? `/accounts/${encodedAccountId}/storage/kv/namespaces?per_page=${String(KV_PAGE_SIZE)}&cursor=${encodeURIComponent(cursor)}` : `/accounts/${encodedAccountId}/storage/kv/namespaces?per_page=${String(KV_PAGE_SIZE)}`;
      const sent: Lib_Cloudflare_Runner_ListKvNamespaces_Sent = await Runner.send(token, 'GET', path, undefined);

      if (sent['envelope']['success'] === false) {
        throw new Error(`Cloudflare API GET ${path} failed: ${Runner.describeErrors(sent['envelope'])}`);
      }

      const pageNamespaces: Lib_Cloudflare_Runner_ListKvNamespaces_PageNamespaces = cloudflareKvNamespacesSchema.parse(sent['envelope']['result']);

      namespaces.push(...pageNamespaces);

      const nextCursor: Lib_Cloudflare_Runner_ListKvNamespaces_NextCursor = (sent['envelope']['result_info'] !== undefined) ? sent['envelope']['result_info']['cursor'] : undefined;

      if (
        nextCursor !== undefined
        && nextCursor !== ''
        && pageNamespaces.length >= KV_PAGE_SIZE
      ) {
        cursor = nextCursor;
      } else {
        hasMore = false;
      }
    }

    return namespaces;
  }

  /**
   * Cloudflare - Create Kv Namespace.
   *
   * Creates a new Workers KV namespace with the given title and returns its ID.
   * Throws with Cloudflare's error details when the request is refused.
   *
   * @param {Lib_Cloudflare_Runner_CreateKvNamespace_Token}     token     - Token.
   * @param {Lib_Cloudflare_Runner_CreateKvNamespace_AccountId} accountId - Account id.
   * @param {Lib_Cloudflare_Runner_CreateKvNamespace_Title}     title     - Title.
   *
   * @returns {Lib_Cloudflare_Runner_CreateKvNamespace_Returns}
   *
   * @since 1.0.0
   */
  public static async createKvNamespace(
    token: Lib_Cloudflare_Runner_CreateKvNamespace_Token,
    accountId: Lib_Cloudflare_Runner_CreateKvNamespace_AccountId,
    title: Lib_Cloudflare_Runner_CreateKvNamespace_Title,
  ): Lib_Cloudflare_Runner_CreateKvNamespace_Returns {
    const sent: Lib_Cloudflare_Runner_CreateKvNamespace_Sent = await Runner.send(
      token,
      'POST',
      `/accounts/${encodeURIComponent(accountId)}/storage/kv/namespaces`,
      { title },
    );

    if (sent['envelope']['success'] === false) {
      throw new Error(`Failed to create KV namespace "${title}": ${Runner.describeErrors(sent['envelope'])}`);
    }

    const namespace: Lib_Cloudflare_Runner_CreateKvNamespace_Namespace = cloudflareKvNamespaceSchema.parse(sent['envelope']['result']);

    return namespace['id'];
  }

  /**
   * Cloudflare - List Worker Secret Names.
   *
   * Reads the names of secrets bound to a Worker script; returns an empty list
   * when the Worker does not exist yet on the account.
   *
   * @param {Lib_Cloudflare_Runner_ListWorkerSecretNames_Token}      token      - Token.
   * @param {Lib_Cloudflare_Runner_ListWorkerSecretNames_AccountId}  accountId  - Account id.
   * @param {Lib_Cloudflare_Runner_ListWorkerSecretNames_WorkerName} workerName - Worker name.
   *
   * @returns {Lib_Cloudflare_Runner_ListWorkerSecretNames_Returns}
   *
   * @since 1.0.0
   */
  public static async listWorkerSecretNames(
    token: Lib_Cloudflare_Runner_ListWorkerSecretNames_Token,
    accountId: Lib_Cloudflare_Runner_ListWorkerSecretNames_AccountId,
    workerName: Lib_Cloudflare_Runner_ListWorkerSecretNames_WorkerName,
  ): Lib_Cloudflare_Runner_ListWorkerSecretNames_Returns {
    const path: Lib_Cloudflare_Runner_ListWorkerSecretNames_Path = `/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(workerName)}/secrets`;
    const sent: Lib_Cloudflare_Runner_ListWorkerSecretNames_Sent = await Runner.send(token, 'GET', path, undefined);

    if (sent['status'] === 404) {
      return [];
    }

    if (sent['envelope']['success'] === false) {
      throw new Error(`Cloudflare API GET ${path} failed: ${Runner.describeErrors(sent['envelope'])}`);
    }

    const secrets: Lib_Cloudflare_Runner_ListWorkerSecretNames_Secrets = cloudflareWorkerSecretsSchema.parse(sent['envelope']['result']);

    return secrets.map((secret) => secret['name']);
  }

  /**
   * Cloudflare - Put Worker Secret.
   *
   * Uploads one secret value to a Worker script. Returns 'missing_worker' on
   * HTTP 404 so callers can retry after the initial Worker deploy succeeds.
   *
   * @param {Lib_Cloudflare_Runner_PutWorkerSecret_Token}      token      - Token.
   * @param {Lib_Cloudflare_Runner_PutWorkerSecret_AccountId}  accountId  - Account id.
   * @param {Lib_Cloudflare_Runner_PutWorkerSecret_WorkerName} workerName - Worker name.
   * @param {Lib_Cloudflare_Runner_PutWorkerSecret_Name}       name       - Name.
   * @param {Lib_Cloudflare_Runner_PutWorkerSecret_Value}      value      - Value.
   *
   * @returns {Lib_Cloudflare_Runner_PutWorkerSecret_Returns}
   *
   * @since 1.0.0
   */
  public static async putWorkerSecret(
    token: Lib_Cloudflare_Runner_PutWorkerSecret_Token,
    accountId: Lib_Cloudflare_Runner_PutWorkerSecret_AccountId,
    workerName: Lib_Cloudflare_Runner_PutWorkerSecret_WorkerName,
    name: Lib_Cloudflare_Runner_PutWorkerSecret_Name,
    value: Lib_Cloudflare_Runner_PutWorkerSecret_Value,
  ): Lib_Cloudflare_Runner_PutWorkerSecret_Returns {
    const path: Lib_Cloudflare_Runner_PutWorkerSecret_Path = `/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(workerName)}/secrets`;
    const sent: Lib_Cloudflare_Runner_PutWorkerSecret_Sent = await Runner.send(token, 'PUT', path, {
      name,
      text: value,
      type: 'secret_text',
    });

    if (sent['status'] === 404) {
      return 'missing_worker';
    }

    if (sent['envelope']['success'] === false) {
      throw new Error(`Failed to set Worker secret "${name}": ${Runner.describeErrors(sent['envelope'])}`);
    }

    return 'updated';
  }

  /**
   * Cloudflare - List Worker Domains.
   *
   * Lists custom domains attached to Workers within the specified zone so
   * deploy can confirm the configured base_domain is bound to the Worker.
   *
   * @param {Lib_Cloudflare_Runner_ListWorkerDomains_Token}     token     - Token.
   * @param {Lib_Cloudflare_Runner_ListWorkerDomains_AccountId} accountId - Account id.
   * @param {Lib_Cloudflare_Runner_ListWorkerDomains_ZoneId}    zoneId    - Zone id.
   *
   * @returns {Lib_Cloudflare_Runner_ListWorkerDomains_Returns}
   *
   * @since 1.0.0
   */
  public static async listWorkerDomains(
    token: Lib_Cloudflare_Runner_ListWorkerDomains_Token,
    accountId: Lib_Cloudflare_Runner_ListWorkerDomains_AccountId,
    zoneId: Lib_Cloudflare_Runner_ListWorkerDomains_ZoneId,
  ): Lib_Cloudflare_Runner_ListWorkerDomains_Returns {
    const path: Lib_Cloudflare_Runner_ListWorkerDomains_Path = `/accounts/${encodeURIComponent(accountId)}/workers/domains?zone_id=${encodeURIComponent(zoneId)}`;
    const sent: Lib_Cloudflare_Runner_ListWorkerDomains_Sent = await Runner.send(token, 'GET', path, undefined);

    if (sent['envelope']['success'] === false) {
      throw new Error(`Cloudflare API GET ${path} failed: ${Runner.describeErrors(sent['envelope'])}`);
    }

    const domains: Lib_Cloudflare_Runner_ListWorkerDomains_Domains = cloudflareWorkerDomainsSchema.parse(sent['envelope']['result']);

    return domains.map((domain) => ({
      hostname: domain['hostname'],
      workerName: domain['service'],
    }));
  }

  /**
   * Cloudflare - Get Workers Subdomain.
   *
   * Reads the account's workers.dev subdomain, the "<subdomain>" part of
   * <worker>.<subdomain>.workers.dev. Returns undefined when none is registered.
   *
   * @param {Lib_Cloudflare_Runner_GetWorkersSubdomain_Token}     token     - Token.
   * @param {Lib_Cloudflare_Runner_GetWorkersSubdomain_AccountId} accountId - Account id.
   *
   * @returns {Lib_Cloudflare_Runner_GetWorkersSubdomain_Returns}
   *
   * @since 1.1.0
   */
  public static async getWorkersSubdomain(
    token: Lib_Cloudflare_Runner_GetWorkersSubdomain_Token,
    accountId: Lib_Cloudflare_Runner_GetWorkersSubdomain_AccountId,
  ): Lib_Cloudflare_Runner_GetWorkersSubdomain_Returns {
    const path: Lib_Cloudflare_Runner_GetWorkersSubdomain_Path = `/accounts/${encodeURIComponent(accountId)}/workers/subdomain`;
    const sent: Lib_Cloudflare_Runner_GetWorkersSubdomain_Sent = await Runner.send(token, 'GET', path, undefined);

    if (sent['envelope']['success'] === false) {
      // HTTP 404 or error code 10007 means the account has no workers.dev subdomain yet.
      const notRegistered: Lib_Cloudflare_Runner_GetWorkersSubdomain_NotRegistered = sent['status'] === 404
        || sent['envelope']['errors'].some((entry) => entry['code'] === 10007);

      if (notRegistered === true) {
        return undefined;
      }

      throw new Error(`Cloudflare API GET ${path} failed: ${Runner.describeErrors(sent['envelope'])}`);
    }

    const parsed: Lib_Cloudflare_Runner_GetWorkersSubdomain_Parsed = cloudflareWorkersSubdomainSchema.safeParse(sent['envelope']['result']);

    if (parsed['success'] === false) {
      throw new Error(`Cloudflare API GET ${path} returned a workers.dev subdomain that could not be read.`);
    }

    const subdomain: Lib_Cloudflare_Runner_GetWorkersSubdomain_Subdomain = parsed['data'];

    return subdomain['subdomain'];
  }

  /**
   * Cloudflare - Has Permission.
   *
   * Issues a lightweight GET probe against one Cloudflare endpoint to determine
   * whether the active token holds the required permission scope.
   *
   * @param {Lib_Cloudflare_Runner_HasPermission_Token} token - Token.
   * @param {Lib_Cloudflare_Runner_HasPermission_Path}  path  - Path.
   *
   * @private
   *
   * @returns {Lib_Cloudflare_Runner_HasPermission_Returns}
   *
   * @since 1.0.0
   */
  private static async hasPermission(
    token: Lib_Cloudflare_Runner_HasPermission_Token,
    path: Lib_Cloudflare_Runner_HasPermission_Path,
  ): Lib_Cloudflare_Runner_HasPermission_Returns {
    const response: Lib_Cloudflare_Runner_HasPermission_Response = await fetch(`${CLOUDFLARE_API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response['ok'] === false) {
      return false;
    }

    const data: Lib_Cloudflare_Runner_HasPermission_Data = await response.json();
    const envelope: Lib_Cloudflare_Runner_HasPermission_Envelope = cloudflareEnvelopeSchema.parse(data);

    return envelope['success'] === true;
  }

  /**
   * Cloudflare - Get Token Status.
   *
   * Calls one Cloudflare token verification endpoint and returns the token status
   * it reports, or undefined when the endpoint rejects the token or cannot be read.
   *
   * @param {Lib_Cloudflare_Runner_GetTokenStatus_Token} token - Token.
   * @param {Lib_Cloudflare_Runner_GetTokenStatus_Path}  path  - Path.
   *
   * @private
   *
   * @returns {Lib_Cloudflare_Runner_GetTokenStatus_Returns}
   *
   * @since 1.1.0
   */
  private static async getTokenStatus(
    token: Lib_Cloudflare_Runner_GetTokenStatus_Token,
    path: Lib_Cloudflare_Runner_GetTokenStatus_Path,
  ): Lib_Cloudflare_Runner_GetTokenStatus_Returns {
    try {
      const response: Lib_Cloudflare_Runner_GetTokenStatus_Response = await fetch(`${CLOUDFLARE_API_BASE}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response['ok'] === false) {
        return undefined;
      }

      const data: Lib_Cloudflare_Runner_GetTokenStatus_Data = await response.json();
      const envelope: Lib_Cloudflare_Runner_GetTokenStatus_Envelope = cloudflareEnvelopeSchema.parse(data);

      if (envelope['success'] === false) {
        return undefined;
      }

      const parsed: Lib_Cloudflare_Runner_GetTokenStatus_Parsed = cloudflareTokenVerifySchema.safeParse(envelope['result']);

      return (parsed['success'] === true) ? parsed['data']['status'] : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Cloudflare - Send.
   *
   * Executes one authenticated Cloudflare REST v4 call and parses the outer
   * response envelope via Zod before returning status and parsed data.
   *
   * @param {Lib_Cloudflare_Runner_Send_Token}  token  - Token.
   * @param {Lib_Cloudflare_Runner_Send_Method} method - Method.
   * @param {Lib_Cloudflare_Runner_Send_Path}   path   - Path.
   * @param {Lib_Cloudflare_Runner_Send_Body}   body   - Body.
   *
   * @private
   *
   * @returns {Lib_Cloudflare_Runner_Send_Returns}
   *
   * @since 1.0.0
   */
  private static async send(
    token: Lib_Cloudflare_Runner_Send_Token,
    method: Lib_Cloudflare_Runner_Send_Method,
    path: Lib_Cloudflare_Runner_Send_Path,
    body: Lib_Cloudflare_Runner_Send_Body,
  ): Lib_Cloudflare_Runner_Send_Returns {
    const headers: Lib_Cloudflare_Runner_Send_Headers = {
      Authorization: `Bearer ${token}`,
      ...((body !== undefined) ? { 'Content-Type': 'application/json' } : {}),
    };
    const response: Lib_Cloudflare_Runner_Send_Response = await fetch(`${CLOUDFLARE_API_BASE}${path}`, {
      method,
      headers,
      ...((body !== undefined) ? { body: JSON.stringify(body) } : {}),
    });
    const responseData: Lib_Cloudflare_Runner_Send_ResponseData = await response.json();
    const envelope: Lib_Cloudflare_Runner_Send_Envelope = cloudflareEnvelopeSchema.parse(responseData);

    return {
      status: response['status'],
      envelope,
    };
  }

  /**
   * Cloudflare - Describe Errors.
   *
   * Formats Cloudflare API error entries into a readable diagnostic string
   * without tokens, transport details, or terminal control characters.
   *
   * @param {Lib_Cloudflare_Runner_DescribeErrors_Envelope} envelope - Envelope.
   *
   * @private
   *
   * @returns {Lib_Cloudflare_Runner_DescribeErrors_Returns}
   *
   * @since 1.0.0
   */
  private static describeErrors(envelope: Lib_Cloudflare_Runner_DescribeErrors_Envelope): Lib_Cloudflare_Runner_DescribeErrors_Returns {
    const messages: Lib_Cloudflare_Runner_DescribeErrors_Messages = envelope['errors'].map((entry) => {
      const characters: Lib_Cloudflare_Runner_DescribeErrors_Characters = Array.from(entry['message']);

      return characters.filter((character) => PATTERN_CONTROL_CHARACTER.test(character) === false).join('');
    });

    return (messages.length > 0) ? messages.join('; ') : 'Unknown Cloudflare API error.';
  }
}
