import type {
  Shared_BannerDefinition,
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
} | undefined;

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
export type Worker_Index_RecordsPromise = Promise<Shared_ConsentRecord[]>;
export type Worker_Index_Summary = Shared_ConsentSummary;
export type Worker_Index_Filters = Shared_ConsentLogFilters;
export type Worker_Index_Method = Shared_ConsentMethod | undefined;
export type Worker_Index_Reason = Shared_ConsentReason | undefined;
export type Worker_Index_State = 'off' | 'on' | undefined;
export type Worker_Index_StringList = string[];
export type Worker_Index_StringSet = Set<string>;
export type Worker_Index_TextEncoder = TextEncoder;
export type Worker_Index_KvNamespace = KVNamespace;
export type Worker_Index_Uint8Array = Uint8Array;
export type Worker_Index_Date = Date;
export type Worker_Index_KvListResult = {
  keys: {
    name: string;
  }[];
  list_complete: boolean;
  cursor?: string | undefined;
};

export type Worker_Index_Handler = {
  fetch: (request: Worker_Index_Request, env?: Worker_Index_Env) => Worker_Index_ResponsePromise;
};
