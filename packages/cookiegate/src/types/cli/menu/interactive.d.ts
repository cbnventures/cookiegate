import type { PromptObject } from 'prompts';

import type {
  Shared_BannerDefinition,
  Shared_BannerDesign,
  Shared_BannerPosition,
  Shared_BannerPreset,
  Shared_BannerShownWeek,
  Shared_BannerTheme,
  Shared_ConsentLogFilters,
  Shared_ConsentMethod,
  Shared_ConsentReason,
  Shared_ConsentRecord,
  Shared_ConsentSummary,
  Shared_ConsentTag,
  Shared_CookieGateConfig,
  Shared_DefaultMode,
  Shared_RejectAllConfig,
  Shared_RejectAllPlacement,
  Shared_UnknownRegionMode,
} from '../../shared.d.ts';

/**
 * Interactive.
 *
 * @since 1.0.0
 */
export type Cli_Menu_Interactive_Options = {
  config?: string | undefined;
  configDirs?: string[] | undefined;
  file?: string | undefined;
  endpoint?: string | undefined;
  token?: string | undefined;
};

export type Cli_Menu_Interactive_String = string;
export type Cli_Menu_Interactive_OptionalString = string | undefined;
export type Cli_Menu_Interactive_OptionalStringPromise = Promise<string | undefined>;
export type Cli_Menu_Interactive_Boolean = boolean;
export type Cli_Menu_Interactive_CancelState = {
  cancelled: boolean;
};
export type Cli_Menu_Interactive_MigrateResult = {
  targetPath: string;
  moved: string[];
  skipped: string[];
  missing: string[];
  takenEntries: string[];
};
export type Cli_Menu_Interactive_Number = number;
export type Cli_Menu_Interactive_VoidPromise = Promise<void>;
export type Cli_Menu_Interactive_Config = Shared_CookieGateConfig;
export type Cli_Menu_Interactive_ConfigPromise = Promise<Shared_CookieGateConfig>;
export type Cli_Menu_Interactive_Banner = Shared_BannerDefinition;
export type Cli_Menu_Interactive_OptionalBanner = Shared_BannerDefinition | undefined;
export type Cli_Menu_Interactive_Design = Shared_BannerDesign;
export type Cli_Menu_Interactive_Position = Shared_BannerPosition;
export type Cli_Menu_Interactive_Preset = Shared_BannerPreset;
export type Cli_Menu_Interactive_BannerPresetChoices = {
  title: string;
  value: Shared_BannerPreset;
}[];
export type Cli_Menu_Interactive_Theme = Shared_BannerTheme;
export type Cli_Menu_Interactive_RejectAllConfig = Shared_RejectAllConfig;
export type Cli_Menu_Interactive_RejectAllPlacement = Shared_RejectAllPlacement;
export type Cli_Menu_Interactive_RejectAllPlacements = Shared_RejectAllPlacement[];
export type Cli_Menu_Interactive_UnknownRegionMode = Shared_UnknownRegionMode;
export type Cli_Menu_Interactive_Mode = Shared_DefaultMode;
export type Cli_Menu_Interactive_Method = Shared_ConsentMethod;
export type Cli_Menu_Interactive_Reason = Shared_ConsentReason;
export type Cli_Menu_Interactive_Tags = Shared_ConsentTag[];
export type Cli_Menu_Interactive_OptionalTag = Shared_ConsentTag | undefined;
export type Cli_Menu_Interactive_Records = Shared_ConsentRecord[];
export type Cli_Menu_Interactive_Summary = Shared_ConsentSummary;
export type Cli_Menu_Interactive_ShownWeeks = Shared_BannerShownWeek[];
export type Cli_Menu_Interactive_Filters = Shared_ConsentLogFilters;
export type Cli_Menu_Interactive_StringList = string[];
export type Cli_Menu_Interactive_PromptQuestions = PromptObject | PromptObject[];
export type Cli_Menu_Interactive_PromptResult = Record<string, unknown>;
export type Cli_Menu_Interactive_OptionalPromptResultPromise = Promise<Record<string, unknown> | undefined>;
export type Cli_Menu_Interactive_OptionalPromptResult = Record<string, unknown> | undefined;
export type Cli_Menu_Interactive_Unknown = unknown;
export type Cli_Menu_Interactive_Date = Date;
export type Cli_Menu_Interactive_ValidationResult = boolean | string;
export type Cli_Menu_Interactive_OptionalPromptType = 'confirm' | 'text' | null;
export type Cli_Menu_Interactive_Void = void;
export type Cli_Menu_Interactive_TextPromptState = {
  'firstRender': boolean;
  'value': string;
  'cursor': number;
};
