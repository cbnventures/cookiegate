import type {
  Shared_BannerDefinition,
  Shared_ConsentRecord,
  Shared_CookieGateConfig,
} from '../shared.d.ts';

/**
 * Index.
 *
 * @since 1.0.0
 */
export type Worker_IndexTest_Config = Shared_CookieGateConfig;
export type Worker_IndexTest_Banner = Shared_BannerDefinition;
export type Worker_IndexTest_Response = Response;
export type Worker_IndexTest_ResponseList = Response[];
export type Worker_IndexTest_String = string;
export type Worker_IndexTest_Number = number;
export type Worker_IndexTest_Boolean = boolean;
export type Worker_IndexTest_NullableString = string | null;
export type Worker_IndexTest_StringList = string[];
export type Worker_IndexTest_ScriptBlock = {
  'attributes': string;
  'content': string;
};
export type Worker_IndexTest_ScriptBlocks = Worker_IndexTest_ScriptBlock[];
export type Worker_IndexTest_KvGetKey = string | string[];
export type Worker_IndexTest_KvGetPromise = Promise<string | null | Map<string, string | null>>;
export type Worker_IndexTest_Headers = Headers;
export type Worker_IndexTest_VoidPromise = Promise<void>;
export type Worker_IndexTest_JsonBody = Record<string, unknown>;
export type Worker_IndexTest_GeoCase = {
  'bannerId': string;
  'country': string;
  'regionCode': string;
  'requiresOptIn': boolean;
  'requiresRejectAll': boolean;
};
export type Worker_IndexTest_GeoCases = Worker_IndexTest_GeoCase[];
export type Worker_IndexTest_GpcCase = {
  'bannerId': string;
  'country': string;
  'regionCode': string;
  'honorGpc': boolean;
};
export type Worker_IndexTest_GpcCases = Worker_IndexTest_GpcCase[];
export type Worker_IndexTest_GpcConsentCase = {
  'regionCode': string;
  'gpc': boolean;
  'method': string;
  'reason': string;
  'choices': Record<string, boolean>;
  'status': number;
};
export type Worker_IndexTest_GpcConsentCases = Worker_IndexTest_GpcConsentCase[];
export type Worker_IndexTest_JsonBodies = Record<string, Worker_IndexTest_JsonBody>;
export type Worker_IndexTest_Request = Request;
export type Worker_IndexTest_Record = Shared_ConsentRecord;
export type Worker_IndexTest_KvStore = Map<string, string>;
export type Worker_IndexTest_KvMetadata = unknown;
export type Worker_IndexTest_KvMetadataStore = Map<string, unknown>;
export type Worker_IndexTest_KvPutOptions = {
  expirationTtl?: number;
  metadata?: unknown;
} | undefined;
export type Worker_IndexTest_KvPutCall = {
  key: string;
  value: string;
  options: Worker_IndexTest_KvPutOptions;
};
export type Worker_IndexTest_KvPutCalls = Worker_IndexTest_KvPutCall[];
export type Worker_IndexTest_OptionalKvPutCall = Worker_IndexTest_KvPutCall | undefined;
export type Worker_IndexTest_ResponsePromise = Promise<Response>;
export type Worker_IndexTest_RateLimitOptions = {
  key: string;
};
export type Worker_IndexTest_RateLimitOutcomePromise = Promise<{
  success: boolean;
}>;
export type Worker_IndexTest_RateLimiter = {
  limit: (options: Worker_IndexTest_RateLimitOptions) => Worker_IndexTest_RateLimitOutcomePromise;
};
export type Worker_IndexTest_LimitedEnv = {
  CONSENT_LOGS?: KVNamespace;
  ADMIN_TOKEN?: string;
  CONSENT_RATE_LIMITER?: Worker_IndexTest_RateLimiter;
};
export type Worker_IndexTest_StringPromise = Promise<string>;
export type Worker_IndexTest_KeyFor = (ip: string) => Promise<string>;
export type Worker_IndexTest_PostFromIp = (path: string, body: string, ip: string | null, env: Worker_IndexTest_LimitedEnv) => Promise<Response>;
export type Worker_IndexTest_PostShown = (body: Record<string, unknown>, origin?: string | null) => Promise<Response>;
export type Worker_IndexTest_Env = {
  CONSENT_LOGS: KVNamespace;
  ADMIN_TOKEN: string;
};
export type Worker_IndexTest_KvKeyEntry = {
  name: string;
  metadata?: unknown;
};
export type Worker_IndexTest_KvKeyList = Worker_IndexTest_KvKeyEntry[];
export type Worker_IndexTest_KvListOptions = {
  prefix?: string;
  cursor?: string;
} | undefined;
export type Worker_IndexTest_KvListResult = {
  keys: Worker_IndexTest_KvKeyList;
  list_complete: boolean;
  cursor?: string;
};
export type Worker_IndexTest_KvListResultPromise = Promise<Worker_IndexTest_KvListResult>;
export type Worker_IndexTest_KvNamespace = KVNamespace;
export type Worker_IndexTest_MockKv = {
  get: (key: Worker_IndexTest_KvGetKey) => Worker_IndexTest_KvGetPromise;
  put: (key: Worker_IndexTest_String, value: Worker_IndexTest_String, options?: Worker_IndexTest_KvPutOptions) => Worker_IndexTest_VoidPromise;
  list: (options?: Worker_IndexTest_KvListOptions) => Worker_IndexTest_KvListResultPromise;
  puts?: Worker_IndexTest_KvPutCalls;
};
export type Worker_IndexTest_WorkerHandler = {
  fetch: (request: Worker_IndexTest_Request, env?: {
    CONSENT_LOGS?: Worker_IndexTest_KvNamespace | undefined;
    ADMIN_TOKEN?: Worker_IndexTest_String | undefined;
    CONSENT_RATE_LIMITER?: Worker_IndexTest_RateLimiter | undefined;
  }) => Promise<Worker_IndexTest_Response>;
};
