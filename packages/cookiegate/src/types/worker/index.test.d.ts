import type {
  Shared_ConsentRecord,
  Shared_CookieGateConfig,
} from '../shared.d.ts';

/**
 * Index.
 *
 * @since 1.0.0
 */
export type Worker_IndexTest_Config = Shared_CookieGateConfig;
export type Worker_IndexTest_Response = Response;
export type Worker_IndexTest_String = string;
export type Worker_IndexTest_Number = number;
export type Worker_IndexTest_NullableString = string | null;
export type Worker_IndexTest_StringList = string[];
export type Worker_IndexTest_ScriptBlock = {
  'attributes': string;
  'content': string;
};
export type Worker_IndexTest_ScriptBlocks = Worker_IndexTest_ScriptBlock[];
export type Worker_IndexTest_NullableStringPromise = Promise<string | null>;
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
export type Worker_IndexTest_Request = Request;
export type Worker_IndexTest_Record = Shared_ConsentRecord;
export type Worker_IndexTest_KvStore = Map<string, string>;
export type Worker_IndexTest_KvKeyEntry = {
  name: string;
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
  get: (key: Worker_IndexTest_String) => Worker_IndexTest_NullableStringPromise;
  put: (key: Worker_IndexTest_String, value: Worker_IndexTest_String) => Worker_IndexTest_VoidPromise;
  list: (options?: Worker_IndexTest_KvListOptions) => Worker_IndexTest_KvListResultPromise;
};
export type Worker_IndexTest_WorkerHandler = {
  fetch: (request: Worker_IndexTest_Request, env?: {
    CONSENT_LOGS?: Worker_IndexTest_KvNamespace | undefined;
    ADMIN_TOKEN?: Worker_IndexTest_String | undefined;
  }) => Promise<Worker_IndexTest_Response>;
};
