import type { ZodSafeParseResult } from 'zod';

import type {
  Shared_BannerDefinition,
  Shared_BannerShownRecord,
  Shared_BannerShownSubmission,
  Shared_BannerTranslation,
  Shared_BuiltinLocaleBundle,
  Shared_ConsentLogFilters,
  Shared_ConsentMethod,
  Shared_ConsentReason,
  Shared_ConsentRecord,
  Shared_ConsentSubmission,
  Shared_ConsentSummary,
  Shared_CookieGateConfig,
  Shared_RejectAllConfig,
  Shared_RejectAllMode,
} from '../shared.d.ts';

/**
 * Index.
 *
 * @since 1.0.0
 */
export type Worker_Index_Env = {
  CONSENT_LOGS?: KVNamespace | undefined;
  ADMIN_TOKEN?: string | undefined;
  CONSENT_RATE_LIMITER?: Worker_Index_RateLimiter | undefined;
} | undefined;

export type Worker_Index_RateLimiter = {
  limit: (options: {
    key: string;
  }) => Promise<{
    success: boolean;
  }>;
};
export type Worker_Index_RateLimitOutcome = {
  success: boolean;
};
export type Worker_Index_OptionalRateLimiter = Worker_Index_RateLimiter | undefined;
export type Worker_Index_OptionalRateLimitOutcome = Worker_Index_RateLimitOutcome | undefined;
export type Worker_Index_OptionalResponsePromise = Promise<Response | undefined>;
export type Worker_Index_StringPromise = Promise<string>;
export type Worker_Index_ArrayBuffer = ArrayBuffer;

export type Worker_Index_Geo = {
  country: string;
  region: string;
};

export type Worker_Index_Cf = {
  country?: unknown;
  regionCode?: unknown;
} | undefined;

export type Worker_Index_Request = Request;
export type Worker_Index_Response = Response;
export type Worker_Index_ResponsePromise = Promise<Response>;
export type Worker_Index_Config = Shared_CookieGateConfig;
export type Worker_Index_OptionalConfig = Shared_CookieGateConfig | undefined;
export type Worker_Index_Banner = Shared_BannerDefinition;
export type Worker_Index_OptionalBanner = Shared_BannerDefinition | undefined;
export type Worker_Index_BuiltinLocale = Shared_BuiltinLocaleBundle;
export type Worker_Index_OptionalTranslation = Shared_BannerTranslation | undefined;
export type Worker_Index_EmbeddedPolicy = Shared_BannerDefinition['embedded_privacy_policy'];
export type Worker_Index_Origin = string | null;
export type Worker_Index_String = string;
export type Worker_Index_OptionalString = string | undefined;
export type Worker_Index_Boolean = boolean;
export type Worker_Index_Number = number;
export type Worker_Index_Headers = Record<string, string>;
export type Worker_Index_Url = URL;
export type Worker_Index_RejectAllResponse = Shared_RejectAllConfig | Shared_RejectAllMode;
export type Worker_Index_Unknown = unknown;
export type Worker_Index_Submission = Shared_ConsentSubmission;
export type Worker_Index_OptionalSubmission = Shared_ConsentSubmission | undefined;
export type Worker_Index_Record = Shared_ConsentRecord;
export type Worker_Index_Records = Shared_ConsentRecord[];
export type Worker_Index_RecordsByBanner = Map<string, Shared_ConsentRecord[]>;
export type Worker_Index_PruneOptions = {
  maxRecords: number;
  retentionDays: number;
  now: Date;
};
export type Worker_Index_RecordsPromise = Promise<Shared_ConsentRecord[]>;
export type Worker_Index_ConsentRecordParse = ZodSafeParseResult<Shared_ConsentRecord>;
export type Worker_Index_Void = void;
export type Worker_Index_Summary = Shared_ConsentSummary;
export type Worker_Index_Filters = Shared_ConsentLogFilters;
export type Worker_Index_Method = Shared_ConsentMethod | undefined;
export type Worker_Index_Reason = Shared_ConsentReason | undefined;
export type Worker_Index_State = 'off' | 'on' | undefined;
export type Worker_Index_StringList = string[];
export type Worker_Index_StringSet = Set<string>;
export type Worker_Index_TextEncoder = TextEncoder;
export type Worker_Index_KvNamespace = KVNamespace;
export type Worker_Index_KvReads = Promise<Map<string, string | null>>[];
export type Worker_Index_Uint8Array = Uint8Array;
export type Worker_Index_Date = Date;
export type Worker_Index_OptionalKvNamespace = KVNamespace | undefined;
export type Worker_Index_OptionalStringPromise = Promise<string | undefined>;
export type Worker_Index_BodyReader = ReadableStreamDefaultReader<Uint8Array>;
export type Worker_Index_BodyReadResult = ReadableStreamReadResult<Uint8Array>;
export type Worker_Index_Uint8ArrayList = Uint8Array[];
export type Worker_Index_OptionalResponse = Response | undefined;
export type Worker_Index_OptionalShownSubmission = Shared_BannerShownSubmission | undefined;
export type Worker_Index_ShownRecord = Shared_BannerShownRecord;
export type Worker_Index_ShownRecords = Shared_BannerShownRecord[];
export type Worker_Index_ShownRecordsPromise = Promise<Shared_BannerShownRecord[]>;
export type Worker_Index_ShownRecordParse = ZodSafeParseResult<Shared_BannerShownRecord>;
export type Worker_Index_ShownFilters = {
  bannerId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
};
export type Worker_Index_KvListResult = {
  keys: {
    name: string;
    metadata?: unknown;
  }[];
  list_complete: boolean;
  cursor?: string | undefined;
};

export type Worker_Index_Handler = {
  fetch: (request: Worker_Index_Request, env?: Worker_Index_Env) => Worker_Index_ResponsePromise;
};
