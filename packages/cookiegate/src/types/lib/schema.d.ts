import type {
  Shared_BannerDefinition,
  Shared_ConsentTag,
  Shared_CookieGateConfig,
} from '../shared.d.ts';

/**
 * Schema.
 *
 * @since 1.0.0
 */
export type Lib_Schema_DefaultTags = Shared_ConsentTag[];
export type Lib_Schema_DefaultOptInRegion = string;
export type Lib_Schema_DefaultOptInRegions = readonly Lib_Schema_DefaultOptInRegion[];
export type Lib_Schema_StringSet = Set<string>;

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
 * Schema - Factories & Lookups.
 *
 * @since 1.0.0
 */
export type Lib_Schema_CreateDefaultBanner_Overrides = Partial<Shared_BannerDefinition>;
export type Lib_Schema_CreateDefaultBanner_Returns = Shared_BannerDefinition;
export type Lib_Schema_CreateDefaultConfig_Returns = Shared_CookieGateConfig;
export type Lib_Schema_ParseConfig_Input = unknown;
export type Lib_Schema_ParseConfig_Returns = Shared_CookieGateConfig;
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
