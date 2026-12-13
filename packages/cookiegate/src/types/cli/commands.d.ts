import type {
  Shared_BannerDefinition,
  Shared_BannerDesign,
  Shared_BannerPosition,
  Shared_ConsentChoiceValue,
  Shared_ConsentLogFilters,
  Shared_ConsentMethod,
  Shared_ConsentReason,
  Shared_ConsentRecord,
  Shared_ConsentSummary,
  Shared_ConsentTag,
  Shared_CookieGateConfig,
  Shared_DefaultMode,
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

export type Cli_Commands_InitOptions = {
  output?: string | undefined;
  force?: boolean | undefined;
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
  mask?: boolean | undefined;
  dismissible?: boolean | undefined;
  showLocation?: boolean | undefined;
  rejectAll?: Shared_BannerDefinition['reject_all'] | undefined;
  embeddedPolicyUpdated?: string | undefined;
  embeddedPolicyBody?: string | undefined;
  termsUrl?: string | undefined;
  policyVersion?: string | undefined;
  origin?: string[] | undefined;
  defaultMode?: Shared_DefaultMode | undefined;
  optOutDefaultOn?: boolean | undefined;
  honorGpc?: boolean | undefined;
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
  mask?: boolean | undefined;
  dismissible?: boolean | undefined;
  showLocation?: boolean | undefined;
  rejectAll?: Shared_BannerDefinition['reject_all'] | undefined;
  embeddedPolicyUpdated?: string | undefined;
  embeddedPolicyBody?: string | undefined;
  termsUrl?: string | undefined;
  policyVersion?: string | undefined;
  defaultMode?: Shared_DefaultMode | undefined;
  optOutDefaultOn?: boolean | undefined;
  honorGpc?: boolean | undefined;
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
