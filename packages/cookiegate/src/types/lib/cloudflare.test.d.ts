import type {
  Shared_CloudflareAccount,
  Shared_CloudflareKvNamespace,
  Shared_CloudflareWorkerDomain,
  Shared_CloudflareZoneInfo,
} from '../shared.d.ts';

/**
 * Cloudflare Test.
 *
 * @since 1.0.0
 */
export type Lib_CloudflareTest_Boolean = boolean;
export type Lib_CloudflareTest_String = string;
export type Lib_CloudflareTest_Number = number;
export type Lib_CloudflareTest_StringList = string[];
export type Lib_CloudflareTest_OptionalZoneInfo = Shared_CloudflareZoneInfo | undefined;
export type Lib_CloudflareTest_KvNamespaces = Shared_CloudflareKvNamespace[];
export type Lib_CloudflareTest_WorkerDomains = Shared_CloudflareWorkerDomain[];
export type Lib_CloudflareTest_SecretResult = 'missing_worker' | 'updated';
export type Lib_CloudflareTest_Fetch = typeof globalThis.fetch;
export type Lib_CloudflareTest_FetchMock = import('vitest').Mock<typeof globalThis.fetch>;
export type Lib_CloudflareTest_Accounts = Shared_CloudflareAccount[];
export type Lib_CloudflareTest_OptionalString = string | undefined;
