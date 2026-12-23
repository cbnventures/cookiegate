import type { MockInstance } from 'vitest';

import type {
  Shared_BannerDefinition,
  Shared_BannerPreset,
  Shared_BannerShownRecord,
  Shared_BannerShownWeek,
  Shared_ConsentRecord,
  Shared_ConsentSummary,
  Shared_CookieGateConfig,
} from '../shared.d.ts';

/**
 * Commands.
 *
 * @since 1.0.0
 */
export type Cli_CommandsTest_String = string;
export type Cli_CommandsTest_StringList = string[];
export type Cli_CommandsTest_Boolean = boolean;
export type Cli_CommandsTest_Config = Shared_CookieGateConfig;
export type Cli_CommandsTest_OptionalConfig = Shared_CookieGateConfig | undefined;
export type Cli_CommandsTest_OptionalBanner = Shared_BannerDefinition | undefined;
export type Cli_CommandsTest_OptionalBanners = Shared_BannerDefinition[] | undefined;
export type Cli_CommandsTest_OptionalString = string | undefined;
export type Cli_CommandsTest_Records = Shared_ConsentRecord[];
export type Cli_CommandsTest_OptionalRecords = Shared_ConsentRecord[] | undefined;
export type Cli_CommandsTest_OptionalSummary = Shared_ConsentSummary | undefined;
export type Cli_CommandsTest_WarnSpy = MockInstance;
export type Cli_CommandsTest_FetchMock = MockInstance<typeof globalThis.fetch>;
export type Cli_CommandsTest_Unknown = unknown;
export type Cli_CommandsTest_Preset = Shared_BannerPreset;
export type Cli_CommandsTest_ShownRecord = Shared_BannerShownRecord;
export type Cli_CommandsTest_OptionalWeeks = Shared_BannerShownWeek[] | undefined;
