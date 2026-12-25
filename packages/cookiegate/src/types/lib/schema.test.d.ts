import type {
  Shared_BannerDefinition,
  Shared_CookieGateConfig,
} from '../shared.d.ts';

/**
 * Schema Test.
 *
 * @since 1.0.0
 */
export type Lib_SchemaTest_Config = Shared_CookieGateConfig;
export type Lib_SchemaTest_Banner = Shared_BannerDefinition;
export type Lib_SchemaTest_OptionalBanner = Shared_BannerDefinition | undefined;
export type Lib_SchemaTest_Warning = string;
export type Lib_SchemaTest_Warnings = Lib_SchemaTest_Warning[];
export type Lib_SchemaTest_GeoPair = {
  'country': string;
  'region': string;
};
export type Lib_SchemaTest_GeoPairs = Lib_SchemaTest_GeoPair[];
export type Lib_SchemaTest_RawConfig = Record<string, unknown>;
export type Lib_SchemaTest_RawBanner = Record<string, unknown>;
export type Lib_SchemaTest_RawBanners = Record<string, unknown>[];
export type Lib_SchemaTest_StripResult = {
  config: unknown;
  removedMask: boolean;
};
export type Lib_SchemaTest_MinimalBanner = {
  'id': string;
  'name': string;
  'entity_name': string;
  'privacy_policy_url': string;
  'policy_version': string;
  'allowed_origins': string[];
};
