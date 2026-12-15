import type {
  Shared_CloudflareAccount,
  Shared_CloudflareKvNamespace,
  Shared_CloudflareWorkerDomain,
  Shared_CloudflareZoneInfo,
} from '../shared.d.ts';

/**
 * Cloudflare.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_ApiBase = string;
export type Lib_Cloudflare_KvPageSize = number;

/**
 * Cloudflare - Accounts Paging.
 *
 * @since 1.1.0
 */
export type Lib_Cloudflare_AccountsPageSize = number;
export type Lib_Cloudflare_AccountsMaxPages = number;

/**
 * Cloudflare - Kv Paging.
 *
 * @since 1.1.0
 */
export type Lib_Cloudflare_KvMaxPages = number;

/**
 * Cloudflare - Runner - Create Kv Namespace.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_CreateKvNamespace_Token = string;
export type Lib_Cloudflare_Runner_CreateKvNamespace_AccountId = string;
export type Lib_Cloudflare_Runner_CreateKvNamespace_Title = string;
export type Lib_Cloudflare_Runner_CreateKvNamespace_Returns = Promise<string>;
export type Lib_Cloudflare_Runner_CreateKvNamespace_Sent = {
  status: number;
  envelope: {
    success: boolean;
    errors: {
      code?: number | undefined;
      message: string;
    }[];
    result?: unknown;
    result_info?: {
      cursor?: string | undefined;
      total_pages?: number | undefined;
    } | undefined;
  };
};
export type Lib_Cloudflare_Runner_CreateKvNamespace_Namespace = Shared_CloudflareKvNamespace;

/**
 * Cloudflare - Runner - Describe Errors.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_DescribeErrors_Envelope = {
  errors: {
    code?: number | undefined;
    message: string;
  }[];
};
export type Lib_Cloudflare_Runner_DescribeErrors_Returns = string;
export type Lib_Cloudflare_Runner_DescribeErrors_Messages = string[];
export type Lib_Cloudflare_Runner_DescribeErrors_Characters = string[];

/**
 * Cloudflare - Runner - Find Missing Permissions.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_FindMissingPermissions_Token = string;
export type Lib_Cloudflare_Runner_FindMissingPermissions_ZoneId = string | undefined;
export type Lib_Cloudflare_Runner_FindMissingPermissions_AccountId = string;
export type Lib_Cloudflare_Runner_FindMissingPermissions_Returns = Promise<string[]>;
export type Lib_Cloudflare_Runner_FindMissingPermissions_HasWorkersScripts = boolean;
export type Lib_Cloudflare_Runner_FindMissingPermissions_HasKvStorage = boolean;
export type Lib_Cloudflare_Runner_FindMissingPermissions_HasWorkersRoutes = boolean;
export type Lib_Cloudflare_Runner_FindMissingPermissions_Missing = string[];

/**
 * Cloudflare - Runner - Find Zone.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_FindZone_Token = string;
export type Lib_Cloudflare_Runner_FindZone_Name = string;
export type Lib_Cloudflare_Runner_FindZone_Returns = Promise<Shared_CloudflareZoneInfo | undefined>;
export type Lib_Cloudflare_Runner_FindZone_Response = Response;
export type Lib_Cloudflare_Runner_FindZone_Data = unknown;
export type Lib_Cloudflare_Runner_FindZone_Envelope = {
  success: boolean;
  result?: unknown;
};
export type Lib_Cloudflare_Runner_FindZone_Zones = {
  id: string;
  name: string;
  account: {
    id: string;
  };
}[];
export type Lib_Cloudflare_Runner_FindZone_FirstZone = {
  id: string;
  name: string;
  account: {
    id: string;
  };
} | undefined;

/**
 * Cloudflare - Runner - Get Token Status.
 *
 * @since 1.1.0
 */
export type Lib_Cloudflare_Runner_GetTokenStatus_Token = string;
export type Lib_Cloudflare_Runner_GetTokenStatus_Path = string;
export type Lib_Cloudflare_Runner_GetTokenStatus_Returns = Promise<string | undefined>;
export type Lib_Cloudflare_Runner_GetTokenStatus_Response = Response;
export type Lib_Cloudflare_Runner_GetTokenStatus_Data = unknown;
export type Lib_Cloudflare_Runner_GetTokenStatus_Envelope = Lib_Cloudflare_Runner_CreateKvNamespace_Sent['envelope'];
export type Lib_Cloudflare_Runner_GetTokenStatus_Parsed = ReturnType<typeof import('../../lib/schema.js').cloudflareTokenVerifySchema.safeParse>;

/**
 * Cloudflare - Runner - Get Workers Subdomain.
 *
 * @since 1.1.0
 */
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_Token = string;
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_AccountId = string;
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_Returns = Promise<string | undefined>;
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_Path = string;
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_Sent = Lib_Cloudflare_Runner_CreateKvNamespace_Sent;
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_NotRegistered = boolean;
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_Parsed = ReturnType<typeof import('../../lib/schema.js').cloudflareWorkersSubdomainSchema.safeParse>;
export type Lib_Cloudflare_Runner_GetWorkersSubdomain_Subdomain = {
  subdomain: string;
};

/**
 * Cloudflare - Runner - Has Permission.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_HasPermission_Token = string;
export type Lib_Cloudflare_Runner_HasPermission_Path = string;
export type Lib_Cloudflare_Runner_HasPermission_Returns = Promise<boolean>;
export type Lib_Cloudflare_Runner_HasPermission_Response = Response;
export type Lib_Cloudflare_Runner_HasPermission_Data = unknown;
export type Lib_Cloudflare_Runner_HasPermission_Envelope = {
  success: boolean;
};

/**
 * Cloudflare - Runner - List Accounts.
 *
 * @since 1.1.0
 */
export type Lib_Cloudflare_Runner_ListAccounts_Token = string;
export type Lib_Cloudflare_Runner_ListAccounts_Returns = Promise<Shared_CloudflareAccount[]>;
export type Lib_Cloudflare_Runner_ListAccounts_Accounts = Shared_CloudflareAccount[];
export type Lib_Cloudflare_Runner_ListAccounts_Page = number;
export type Lib_Cloudflare_Runner_ListAccounts_HasMore = boolean;
export type Lib_Cloudflare_Runner_ListAccounts_Path = string;
export type Lib_Cloudflare_Runner_ListAccounts_Sent = Lib_Cloudflare_Runner_CreateKvNamespace_Sent;
export type Lib_Cloudflare_Runner_ListAccounts_PageAccounts = {
  id: string;
  name: string;
}[];
export type Lib_Cloudflare_Runner_ListAccounts_Parsed = ReturnType<typeof import('../../lib/schema.js').cloudflareAccountsSchema.safeParse>;
export type Lib_Cloudflare_Runner_ListAccounts_ResultInfo = Lib_Cloudflare_Runner_CreateKvNamespace_Sent['envelope']['result_info'];
export type Lib_Cloudflare_Runner_ListAccounts_TotalPages = number | undefined;

/**
 * Cloudflare - Runner - List Kv Namespaces.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_ListKvNamespaces_Token = string;
export type Lib_Cloudflare_Runner_ListKvNamespaces_AccountId = string;
export type Lib_Cloudflare_Runner_ListKvNamespaces_Returns = Promise<Shared_CloudflareKvNamespace[]>;
export type Lib_Cloudflare_Runner_ListKvNamespaces_Namespaces = Shared_CloudflareKvNamespace[];
export type Lib_Cloudflare_Runner_ListKvNamespaces_Cursor = string | undefined;
export type Lib_Cloudflare_Runner_ListKvNamespaces_HasMore = boolean;
export type Lib_Cloudflare_Runner_ListKvNamespaces_Path = string;
export type Lib_Cloudflare_Runner_ListKvNamespaces_Sent = Lib_Cloudflare_Runner_CreateKvNamespace_Sent;
export type Lib_Cloudflare_Runner_ListKvNamespaces_PageNamespaces = Shared_CloudflareKvNamespace[];
export type Lib_Cloudflare_Runner_ListKvNamespaces_Page = number;
export type Lib_Cloudflare_Runner_ListKvNamespaces_NextCursor = string | undefined;

/**
 * Cloudflare - Runner - List Worker Domains.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_ListWorkerDomains_Token = string;
export type Lib_Cloudflare_Runner_ListWorkerDomains_AccountId = string;
export type Lib_Cloudflare_Runner_ListWorkerDomains_ZoneId = string;
export type Lib_Cloudflare_Runner_ListWorkerDomains_Returns = Promise<Shared_CloudflareWorkerDomain[]>;
export type Lib_Cloudflare_Runner_ListWorkerDomains_Path = string;
export type Lib_Cloudflare_Runner_ListWorkerDomains_Sent = Lib_Cloudflare_Runner_CreateKvNamespace_Sent;
export type Lib_Cloudflare_Runner_ListWorkerDomains_Domains = {
  hostname: string;
  service: string;
}[];

/**
 * Cloudflare - Runner - List Worker Secret Names.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_ListWorkerSecretNames_Token = string;
export type Lib_Cloudflare_Runner_ListWorkerSecretNames_AccountId = string;
export type Lib_Cloudflare_Runner_ListWorkerSecretNames_WorkerName = string;
export type Lib_Cloudflare_Runner_ListWorkerSecretNames_Returns = Promise<string[]>;
export type Lib_Cloudflare_Runner_ListWorkerSecretNames_Path = string;
export type Lib_Cloudflare_Runner_ListWorkerSecretNames_Sent = Lib_Cloudflare_Runner_CreateKvNamespace_Sent;
export type Lib_Cloudflare_Runner_ListWorkerSecretNames_Secrets = {
  name: string;
}[];

/**
 * Cloudflare - Runner - Put Worker Secret.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_PutWorkerSecret_Token = string;
export type Lib_Cloudflare_Runner_PutWorkerSecret_AccountId = string;
export type Lib_Cloudflare_Runner_PutWorkerSecret_WorkerName = string;
export type Lib_Cloudflare_Runner_PutWorkerSecret_Name = string;
export type Lib_Cloudflare_Runner_PutWorkerSecret_Value = string;
export type Lib_Cloudflare_Runner_PutWorkerSecret_Returns = Promise<'missing_worker' | 'updated'>;
export type Lib_Cloudflare_Runner_PutWorkerSecret_Path = string;
export type Lib_Cloudflare_Runner_PutWorkerSecret_Sent = Lib_Cloudflare_Runner_CreateKvNamespace_Sent;

/**
 * Cloudflare - Runner - Send.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_Send_Token = string;
export type Lib_Cloudflare_Runner_Send_Method = 'DELETE' | 'GET' | 'POST' | 'PUT';
export type Lib_Cloudflare_Runner_Send_Path = string;
export type Lib_Cloudflare_Runner_Send_Body = Record<string, unknown> | undefined;
export type Lib_Cloudflare_Runner_Send_Returns = Promise<Lib_Cloudflare_Runner_CreateKvNamespace_Sent>;
export type Lib_Cloudflare_Runner_Send_Headers = Record<string, string>;
export type Lib_Cloudflare_Runner_Send_Response = Response;
export type Lib_Cloudflare_Runner_Send_ResponseData = unknown;
export type Lib_Cloudflare_Runner_Send_Envelope = Lib_Cloudflare_Runner_CreateKvNamespace_Sent['envelope'];

/**
 * Cloudflare - Runner - Verify Token.
 *
 * @since 1.0.0
 */
export type Lib_Cloudflare_Runner_VerifyToken_Token = string;
export type Lib_Cloudflare_Runner_VerifyToken_Returns = Promise<boolean>;
export type Lib_Cloudflare_Runner_VerifyToken_UserStatus = string | undefined;
export type Lib_Cloudflare_Runner_VerifyToken_Accounts = Shared_CloudflareAccount[];
