import type { PromptObject } from 'prompts';

import type {
  Shared_BannerDefinition,
  Shared_BannerDesign,
  Shared_BannerPosition,
  Shared_BannerPreset,
  Shared_BannerShownRecord,
  Shared_BannerShownWeek,
  Shared_BannerTheme,
  Shared_ConsentChoiceValue,
  Shared_ConsentLogFilters,
  Shared_ConsentMethod,
  Shared_ConsentReason,
  Shared_ConsentRecord,
  Shared_ConsentSummary,
  Shared_ConsentTag,
  Shared_CookieGateConfig,
  Shared_DefaultMode,
  Shared_RejectAllConfig,
  Shared_RejectAllInput,
  Shared_RejectAllMode,
  Shared_RejectAllPlacement,
  Shared_UnknownRegionMode,
} from '../shared.d.ts';

/**
 * Commands.
 *
 * @since 1.0.0
 */
export type Cli_Commands_String = string;
export type Cli_Commands_TagIds = string | string[];
export type Cli_Commands_OptionalString = string | undefined;
export type Cli_Commands_OptionalStringPromise = Promise<string | undefined>;
export type Cli_Commands_Boolean = boolean;
export type Cli_Commands_BooleanPromise = Promise<boolean>;
export type Cli_Commands_Unknown = unknown;
export type Cli_Commands_Config = Shared_CookieGateConfig;
export type Cli_Commands_ConfigPromise = Promise<Shared_CookieGateConfig>;
export type Cli_Commands_OptionalConfig = Shared_CookieGateConfig | undefined;
export type Cli_Commands_OptionalConfigPromise = Promise<Shared_CookieGateConfig | undefined>;
export type Cli_Commands_Banner = Shared_BannerDefinition;
export type Cli_Commands_EmbeddedPolicy = Shared_BannerDefinition['embedded_privacy_policy'];
export type Cli_Commands_Banners = Shared_BannerDefinition[];
export type Cli_Commands_OptionalBannersPromise = Promise<Shared_BannerDefinition[] | undefined>;
export type Cli_Commands_OptionalBanner = Shared_BannerDefinition | undefined;
export type Cli_Commands_Tags = Shared_ConsentTag[];
export type Cli_Commands_OptionalTags = Shared_ConsentTag[] | undefined;
export type Cli_Commands_OptionalTag = Shared_ConsentTag | undefined;
export type Cli_Commands_ChoiceValue = Shared_ConsentChoiceValue | undefined;
export type Cli_Commands_Record = Shared_ConsentRecord;
export type Cli_Commands_Records = Shared_ConsentRecord[];
export type Cli_Commands_RecordsPromise = Promise<Shared_ConsentRecord[]>;
export type Cli_Commands_OptionalRecordsPromise = Promise<Shared_ConsentRecord[] | undefined>;
export type Cli_Commands_Summary = Shared_ConsentSummary;
export type Cli_Commands_OptionalSummaryPromise = Promise<Shared_ConsentSummary | undefined>;
export type Cli_Commands_Filters = Shared_ConsentLogFilters;
export type Cli_Commands_StringList = string[];
export type Cli_Commands_TableRows = string[][];
export type Cli_Commands_NumberList = number[];
export type Cli_Commands_Number = number;
export type Cli_Commands_StringSet = Set<string>;
export type Cli_Commands_Response = Response;
export type Cli_Commands_Preset = Shared_BannerPreset;
export type Cli_Commands_Theme = Shared_BannerTheme;
export type Cli_Commands_RejectAll = Shared_RejectAllMode;
export type Cli_Commands_RejectAllPlacement = Shared_RejectAllPlacement;
export type Cli_Commands_RejectAllPlacements = Shared_RejectAllPlacement[];
export type Cli_Commands_RejectAllConfig = Shared_RejectAllConfig;
export type Cli_Commands_RejectAllInput = Shared_RejectAllInput | undefined;
export type Cli_Commands_RejectAllOptions = {
  rejectAll?: Shared_RejectAllMode | undefined;
  rejectAllFirstScreen?: Shared_RejectAllPlacement | undefined;
  rejectAllPreferences?: Shared_RejectAllPlacement | undefined;
};
export type Cli_Commands_UnknownRegionMode = Shared_UnknownRegionMode;
export type Cli_Commands_DefaultMode = Shared_DefaultMode;
export type Cli_Commands_Design = Shared_BannerDesign;
export type Cli_Commands_Position = Shared_BannerPosition;
export type Cli_Commands_PromptQuestions = PromptObject | PromptObject[];
export type Cli_Commands_PromptResult = Record<string, unknown>;
export type Cli_Commands_OptionalPromptResult = Record<string, unknown> | undefined;
export type Cli_Commands_OptionalPromptResultPromise = Promise<Record<string, unknown> | undefined>;
export type Cli_Commands_CancelState = {
  cancelled: boolean;
};
export type Cli_Commands_PresetDefaults = {
  'default_mode': Shared_DefaultMode;
  'opt_out_default_on': boolean;
  'reject_all': Shared_RejectAllConfig;
  'honor_gpc': boolean;
  'unknown_region_mode': Shared_UnknownRegionMode;
  'dismissible': boolean;
};
export type Cli_Commands_BannerOverrides = Partial<Shared_BannerDefinition>;

export type Cli_Commands_InitOptions = {
  output?: string | undefined;
  force?: boolean | undefined;
  preset?: Shared_BannerPreset | undefined;
  interactive?: boolean | undefined;
  yes?: boolean | undefined;
};

export type Cli_Commands_ValidateOptions = {
  config?: string | undefined;
};

export type Cli_Commands_BannerListOptions = {
  config?: string | undefined;
};

export type Cli_Commands_BannerAddOptions = {
  config?: string | undefined;
  id: string;
  name: string;
  entityName: string;
  privacyUrl?: string | undefined;
  embeddedPolicyTitle?: string | undefined;
  preset?: Shared_BannerPreset | undefined;
  dismissible?: boolean | undefined;
  showLocation?: boolean | undefined;
  logBannerShown?: boolean | undefined;
  logBannerShownPath?: boolean | undefined;
  consentMaxAgeDays?: number | undefined;
  rejectAll?: Shared_RejectAllMode | undefined;
  rejectAllRegions?: string | undefined;
  rejectAllFirstScreen?: Shared_RejectAllPlacement | undefined;
  rejectAllPreferences?: Shared_RejectAllPlacement | undefined;
  unknownRegionMode?: Shared_UnknownRegionMode | undefined;
  embeddedPolicyUpdated?: string | undefined;
  embeddedPolicyBody?: string | undefined;
  policyVersion?: string | undefined;
  origin?: string[] | undefined;
  defaultMode?: Shared_DefaultMode | undefined;
  optOutDefaultOn?: boolean | undefined;
  honorGpc?: boolean | undefined;
  honorGpcRegions?: string | undefined;
  theme?: Shared_BannerTheme | undefined;
  design?: Shared_BannerDesign | undefined;
  position?: Shared_BannerPosition | undefined;
  tags?: string | undefined;
};

export type Cli_Commands_BannerEditOptions = {
  config?: string | undefined;
  id: string;
  name?: string | undefined;
  entityName?: string | undefined;
  privacyUrl?: string | undefined;
  embeddedPolicyTitle?: string | undefined;
  preset?: Shared_BannerPreset | undefined;
  dismissible?: boolean | undefined;
  showLocation?: boolean | undefined;
  logBannerShown?: boolean | undefined;
  logBannerShownPath?: boolean | undefined;
  consentMaxAgeDays?: number | undefined;
  rejectAll?: Shared_RejectAllMode | undefined;
  rejectAllRegions?: string | undefined;
  rejectAllFirstScreen?: Shared_RejectAllPlacement | undefined;
  rejectAllPreferences?: Shared_RejectAllPlacement | undefined;
  unknownRegionMode?: Shared_UnknownRegionMode | undefined;
  embeddedPolicyUpdated?: string | undefined;
  embeddedPolicyBody?: string | undefined;
  policyVersion?: string | undefined;
  defaultMode?: Shared_DefaultMode | undefined;
  optOutDefaultOn?: boolean | undefined;
  honorGpc?: boolean | undefined;
  honorGpcRegions?: string | undefined;
  theme?: Shared_BannerTheme | undefined;
  design?: Shared_BannerDesign | undefined;
  position?: Shared_BannerPosition | undefined;
  tags?: string | undefined;
  addOrigin?: string[] | undefined;
  removeOrigin?: string[] | undefined;
};

export type Cli_Commands_SettingsShowOptions = {
  config?: string | undefined;
};

export type Cli_Commands_SettingsEditOptions = {
  config?: string | undefined;
  workerName?: string | undefined;
  baseDomain?: string | undefined;
  logRetentionDays?: number | undefined;
  bannerShownRetentionDays?: number | undefined;
  maxRecords?: number | undefined;
};

export type Cli_Commands_BannerRemoveOptions = {
  config?: string | undefined;
  id: string;
};

export type Cli_Commands_SnippetOptions = {
  bannerId: string;
  endpoint?: string | undefined;
  config?: string | undefined;
};

export type Cli_Commands_LogsOptions = {
  config?: string | undefined;
  file?: string | undefined;
  endpoint?: string | undefined;
  token?: string | undefined;
  bannerId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  method?: Shared_ConsentMethod | undefined;
  reason?: Shared_ConsentReason | undefined;
  tag?: string | undefined;
  state?: 'off' | 'on' | undefined;
  country?: string | undefined;
  id?: string | undefined;
  output?: string | undefined;
};

export type Cli_Commands_ShownRecords = Shared_BannerShownRecord[];
export type Cli_Commands_ShownWeeks = Shared_BannerShownWeek[];
export type Cli_Commands_ShownWeeksPromise = Promise<Shared_BannerShownWeek[]>;
export type Cli_Commands_OptionalShownWeeksPromise = Promise<Shared_BannerShownWeek[] | undefined>;
export type Cli_Commands_AdminSource = {
  base: string;
  token: string;
};
export type Cli_Commands_OptionalAdminSource = Cli_Commands_AdminSource | undefined;
export type Cli_Commands_OptionalAdminSourcePromise = Promise<Cli_Commands_AdminSource | undefined>;
export type Cli_Commands_FormatRow = (cells: string[]) => string;
export type Cli_Commands_UrlSearchParams = URLSearchParams;
