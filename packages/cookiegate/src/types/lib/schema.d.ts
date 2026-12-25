import type {
  Shared_BannerDefinition,
  Shared_BannerPreset,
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
 * Schema.
 *
 * @since 1.0.0
 */
export type Lib_Schema_DefaultTags = Shared_ConsentTag[];
export type Lib_Schema_DefaultConsentMaxAgeDays = number;
export type Lib_Schema_MaxBannerShownRetentionDays = number;
export type Lib_Schema_DefaultOptInRegion = string;
export type Lib_Schema_DefaultOptInRegions = readonly Lib_Schema_DefaultOptInRegion[];
export type Lib_Schema_StringSet = Set<string>;
export type Lib_Schema_PresetDefaults_DefaultMode = Shared_DefaultMode;
export type Lib_Schema_PresetDefaults_OptOutDefaultOn = boolean;
export type Lib_Schema_PresetDefaults_RejectAll = Shared_RejectAllConfig;
export type Lib_Schema_PresetDefaults_HonorGpc = boolean;
export type Lib_Schema_PresetDefaults_UnknownRegionMode = Shared_UnknownRegionMode;
export type Lib_Schema_PresetDefaults_Dismissible = boolean;
export type Lib_Schema_PresetDefaults = {
  'default_mode': Lib_Schema_PresetDefaults_DefaultMode;
  'opt_out_default_on': Lib_Schema_PresetDefaults_OptOutDefaultOn;
  'reject_all': Lib_Schema_PresetDefaults_RejectAll;
  'honor_gpc': Lib_Schema_PresetDefaults_HonorGpc;
  'unknown_region_mode': Lib_Schema_PresetDefaults_UnknownRegionMode;
  'dismissible': Lib_Schema_PresetDefaults_Dismissible;
};
export type Lib_Schema_BannerPresets = Record<Shared_BannerPreset, Lib_Schema_PresetDefaults>;

/**
 * Schema - Validators.
 *
 * @since 1.0.0
 */
export type Lib_Schema_IsValidBannerId_Value = string;
export type Lib_Schema_IsValidBannerId_Returns = boolean;
export type Lib_Schema_IsValidBaseDomain_Value = string;
export type Lib_Schema_IsValidBaseDomain_Returns = boolean;
export type Lib_Schema_IsValidBaseDomain_Labels = string[];
export type Lib_Schema_IsValidWorkerName_Value = string;
export type Lib_Schema_IsValidWorkerName_Returns = boolean;
export type Lib_Schema_IsValidTagKey_Value = string;
export type Lib_Schema_IsValidTagKey_Returns = boolean;
export type Lib_Schema_IsValidLocaleTag_Value = string;
export type Lib_Schema_IsValidLocaleTag_Returns = boolean;
export type Lib_Schema_IsValidLocaleTag_Parts = string[];
export type Lib_Schema_IsValidLocaleTag_Index = number;
export type Lib_Schema_IsValidHttpsUrl_Value = string;
export type Lib_Schema_IsValidHttpsUrl_Returns = boolean;
export type Lib_Schema_IsValidHttpsUrl_Parsed = URL;
export type Lib_Schema_IsValidOrigin_Value = string;
export type Lib_Schema_IsValidOrigin_Returns = boolean;
export type Lib_Schema_IsValidOrigin_Parsed = URL;
export type Lib_Schema_IsValidOrigin_IsLocalhost = boolean;
export type Lib_Schema_IsValidRegionCode_Value = string;
export type Lib_Schema_IsValidRegionCode_Returns = boolean;
export type Lib_Schema_IsValidRegionCode_Parts = string[];
export type Lib_Schema_IsValidRegionCode_Country = string;
export type Lib_Schema_IsValidRegionCode_Subregion = string;

/**
 * Schema - Find Regions Outside Opt In.
 *
 * @since 1.1.0
 */
export type Lib_Schema_FindRegionsOutsideOptIn_RejectAllRegions = string[];
export type Lib_Schema_FindRegionsOutsideOptIn_OptInRegions = string[];
export type Lib_Schema_FindRegionsOutsideOptIn_Returns = string[];
export type Lib_Schema_FindRegionsOutsideOptIn_OptInSet = Set<string>;
export type Lib_Schema_FindRegionsOutsideOptIn_Code = string;
export type Lib_Schema_RejectAllRegionsIssueInput = {
  'reject_all_regions'?: string[] | undefined;
  'opt_in_regions': string[];
};

/**
 * Schema - Factories & Lookups.
 *
 * @since 1.0.0
 */
export type Lib_Schema_CreateDefaultBanner_Overrides = Partial<Shared_BannerDefinition>;
export type Lib_Schema_CreateDefaultBanner_Preset = Shared_BannerPreset;
export type Lib_Schema_CreateDefaultBanner_PresetValues = Lib_Schema_PresetDefaults;
export type Lib_Schema_CreateDefaultBanner_Returns = Shared_BannerDefinition;
export type Lib_Schema_CollectBannerWarnings_Banner = Shared_BannerDefinition;
export type Lib_Schema_CollectBannerWarnings_Warning = string;
export type Lib_Schema_CollectBannerWarnings_Warnings = Lib_Schema_CollectBannerWarnings_Warning[];
export type Lib_Schema_CollectBannerWarnings_Returns = Lib_Schema_CollectBannerWarnings_Warnings;
export type Lib_Schema_CollectBannerWarnings_RejectAll = Shared_RejectAllConfig;
export type Lib_Schema_CollectBannerWarnings_HonorGpcRegions = string[];
export type Lib_Schema_CollectBannerWarnings_PolicyUrl = URL;
export type Lib_Schema_CollectBannerWarnings_MatchingOrigin = string | undefined;
export type Lib_Schema_CreateDefaultConfig_Returns = Shared_CookieGateConfig;
export type Lib_Schema_ParseConfig_Input = unknown;
export type Lib_Schema_ParseConfig_Returns = Shared_CookieGateConfig;
export type Lib_Schema_StripLegacyBannerKeys_Input = unknown;
export type Lib_Schema_StripLegacyBannerKeys_Banners = unknown;
export type Lib_Schema_StripLegacyBannerKeys_RemovedMask = boolean;
export type Lib_Schema_StripLegacyBannerKeys_Returns = {
  config: unknown;
  removedMask: boolean;
};
export type Lib_Schema_FindBannerById_Config = Shared_CookieGateConfig;
export type Lib_Schema_FindBannerById_BannerId = string;
export type Lib_Schema_FindBannerById_Returns = Shared_BannerDefinition | undefined;

/**
 * Schema - Requires Opt In.
 *
 * @since 1.0.0
 */
export type Lib_Schema_RequiresOptIn_Country = string | undefined;
export type Lib_Schema_RequiresOptIn_Region = string | undefined;
export type Lib_Schema_RequiresOptIn_Banner = Shared_BannerDefinition;
export type Lib_Schema_RequiresOptIn_Returns = boolean;
export type Lib_Schema_RequiresOptIn_NormalizedCountry = string;
export type Lib_Schema_RequiresOptIn_NormalizedRegion = string;
export type Lib_Schema_RequiresOptIn_CombinedCode = string;
export type Lib_Schema_RequiresOptIn_OptInSet = Set<string>;

/**
 * Schema - Resolve Reject All.
 *
 * @since 1.2.0
 */
export type Lib_Schema_ResolveRejectAll_Value = Shared_RejectAllInput | undefined;
export type Lib_Schema_ResolveRejectAll_Preset = Shared_BannerPreset;
export type Lib_Schema_ResolveRejectAll_Returns = Shared_RejectAllConfig;
export type Lib_Schema_ResolveRejectAll_Defaults = Shared_RejectAllConfig;
export type Lib_Schema_ResolveRejectAll_Placement = Shared_RejectAllPlacement;
export type Lib_Schema_ResolveRejectAll_LegacyMap = Record<string, Shared_RejectAllConfig>;

/**
 * Schema - To Legacy Reject All Mode.
 *
 * @since 1.2.0
 */
export type Lib_Schema_ToLegacyRejectAllMode_RejectAll = Shared_RejectAllConfig;
export type Lib_Schema_ToLegacyRejectAllMode_Returns = Shared_RejectAllMode;

/**
 * Schema - Requires Reject All.
 *
 * @since 1.1.0
 */
export type Lib_Schema_RequiresRejectAll_Country = string | undefined;
export type Lib_Schema_RequiresRejectAll_Region = string | undefined;
export type Lib_Schema_RequiresRejectAll_Banner = Shared_BannerDefinition;
export type Lib_Schema_RequiresRejectAll_Returns = boolean;
export type Lib_Schema_RequiresRejectAll_RejectAllRegions = string[] | undefined;
export type Lib_Schema_RequiresRejectAll_NormalizedCountry = string;
export type Lib_Schema_RequiresRejectAll_NormalizedRegion = string;
export type Lib_Schema_RequiresRejectAll_CombinedCode = string;
export type Lib_Schema_RequiresRejectAll_RegionSet = Set<string>;

/**
 * Schema - Honors Gpc.
 *
 * @since 2.3.0
 */
export type Lib_Schema_HonorsGpc_Country = string | undefined;
export type Lib_Schema_HonorsGpc_Region = string | undefined;
export type Lib_Schema_HonorsGpc_Banner = Shared_BannerDefinition;
export type Lib_Schema_HonorsGpc_Returns = boolean;
export type Lib_Schema_HonorsGpc_HonorGpcRegions = string[];
export type Lib_Schema_HonorsGpc_NormalizedCountry = string;
export type Lib_Schema_HonorsGpc_NormalizedRegion = string;
export type Lib_Schema_HonorsGpc_CombinedCode = string;
export type Lib_Schema_HonorsGpc_RegionSet = Set<string>;

/**
 * Schema - Collect Config Warnings.
 *
 * @since 1.1.0
 */
export type Lib_Schema_CollectConfigWarnings_Config = Shared_CookieGateConfig;
export type Lib_Schema_CollectConfigWarnings_RetentionDays = number;
export type Lib_Schema_CollectConfigWarnings_Warnings = string[];
export type Lib_Schema_CollectConfigWarnings_Returns = Lib_Schema_CollectConfigWarnings_Warnings;
