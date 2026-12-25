/**
 * Shared - Default Mode.
 *
 * @since 1.0.0
 */
export type Shared_DefaultMode = 'opt-in' | 'opt-out';

/**
 * Shared - Banner Preset.
 *
 * @since 1.1.0
 */
export type Shared_BannerPreset = 'balanced' | 'custom' | 'permissive' | 'strict';

/**
 * Shared - Reject All Mode.
 *
 * @since 1.1.0
 */
export type Shared_RejectAllMode = 'always' | 'as-required' | 'preferences-only';

/**
 * Shared - Reject All Placement.
 *
 * @since 1.2.0
 */
export type Shared_RejectAllPlacement = 'always' | 'as-required' | 'never';

/**
 * Shared - Reject All Config.
 *
 * @since 1.2.0
 */
export type Shared_RejectAllConfig_FirstScreen = Shared_RejectAllPlacement;
export type Shared_RejectAllConfig_Preferences = Shared_RejectAllPlacement;
export type Shared_RejectAllConfig = {
  'first_screen': Shared_RejectAllConfig_FirstScreen;
  'preferences': Shared_RejectAllConfig_Preferences;
};

/**
 * Shared - Reject All Input.
 *
 * @since 1.2.0
 */
export type Shared_RejectAllInput_Partial = {
  'first_screen'?: Shared_RejectAllConfig_FirstScreen | undefined;
  'preferences'?: Shared_RejectAllConfig_Preferences | undefined;
};
export type Shared_RejectAllInput = Shared_RejectAllMode | Shared_RejectAllInput_Partial;

/**
 * Shared - Banner Theme.
 *
 * @since 1.1.0
 */
export type Shared_BannerTheme = 'auto' | 'dark' | 'light';

/**
 * Shared - Unknown Region Mode.
 *
 * @since 1.1.0
 */
export type Shared_UnknownRegionMode = 'opt-in' | 'opt-out';

/**
 * Shared - Banner Design.
 *
 * @since 1.0.0
 */
export type Shared_BannerDesign =
  | 'docs-native'
  | 'floating-card'
  | 'frosted-glass'
  | 'minimal-bar';

/**
 * Shared - Banner Position.
 *
 * @since 1.0.0
 */
export type Shared_BannerPosition = 'bottom-bar' | 'bottom-left' | 'bottom-right' | 'center';

/**
 * Shared - Consent Method.
 *
 * @since 1.0.0
 */
export type Shared_ConsentMethod = 'accept-all' | 'custom' | 'default' | 'reject-all';

/**
 * Shared - Consent Reason.
 *
 * @since 1.0.0
 */
export type Shared_ConsentReason =
  | ''
  | 'asked-again'
  | 'gpc'
  | 'new-choice-added'
  | 'not-all-accepted'
  | 'region';

/**
 * Shared - Consent Choice Value.
 *
 * @since 1.0.0
 */
export type Shared_ConsentChoiceValue = boolean | null;

/**
 * Shared - Consent Choices.
 *
 * @since 1.0.0
 */
export type Shared_ConsentChoices = Record<string, Shared_ConsentChoiceValue>;

/**
 * Shared - Consent Tag.
 *
 * @since 1.0.0
 */
export type Shared_ConsentTag_Key = string;
export type Shared_ConsentTag_Label = string;
export type Shared_ConsentTag_Description = string;
export type Shared_ConsentTag = {
  key: Shared_ConsentTag_Key;
  label: Shared_ConsentTag_Label;
  description: Shared_ConsentTag_Description;
};

/**
 * Shared - Embedded Privacy Policy.
 *
 * @since 1.0.0
 */
export type Shared_EmbeddedPrivacyPolicy_Title = string;
export type Shared_EmbeddedPrivacyPolicy_Body = string;
export type Shared_EmbeddedPrivacyPolicy = {
  title: Shared_EmbeddedPrivacyPolicy_Title;
  body: Shared_EmbeddedPrivacyPolicy_Body;
  last_updated?: string | undefined;
};

/**
 * Shared - Banner Copy Config.
 *
 * @since 1.0.0
 */
export type Shared_BannerCopyConfig_Title = string;
export type Shared_BannerCopyConfig_Description = string;
export type Shared_BannerCopyConfig_AcceptAllLabel = string;
export type Shared_BannerCopyConfig_RejectAllLabel = string;
export type Shared_BannerCopyConfig_PreferencesLabel = string;
export type Shared_BannerCopyConfig_SaveLabel = string;
export type Shared_BannerCopyConfig = {
  'title': Shared_BannerCopyConfig_Title;
  'description': Shared_BannerCopyConfig_Description;
  'accept_all_label': Shared_BannerCopyConfig_AcceptAllLabel;
  'reject_all_label': Shared_BannerCopyConfig_RejectAllLabel;
  'preferences_label': Shared_BannerCopyConfig_PreferencesLabel;
  'save_label': Shared_BannerCopyConfig_SaveLabel;
};

/**
 * Shared - Banner UI Translation.
 *
 * @since 1.0.0
 */
export type Shared_BannerUiTranslation_String = string;
export type Shared_BannerUiTranslation = {
  'privacy_policy_link'?: Shared_BannerUiTranslation_String | undefined;
  'dismiss_label'?: Shared_BannerUiTranslation_String | undefined;
  'close_label'?: Shared_BannerUiTranslation_String | undefined;
  'location_prefix'?: Shared_BannerUiTranslation_String | undefined;
  'policy_version_prefix'?: Shared_BannerUiTranslation_String | undefined;
  'gpc_notice'?: Shared_BannerUiTranslation_String | undefined;
  'blocked_notice'?: Shared_BannerUiTranslation_String | undefined;
  'last_updated_prefix'?: Shared_BannerUiTranslation_String | undefined;
  'privacy_modal_aria_label'?: Shared_BannerUiTranslation_String | undefined;
};

/**
 * Shared - Builtin Locale Bundle.
 *
 * @since 1.1.0
 */
export type Shared_BuiltinLocaleUi_String = string;
export type Shared_BuiltinLocaleUi = {
  'privacy_policy_link': Shared_BuiltinLocaleUi_String;
  'dismiss_label': Shared_BuiltinLocaleUi_String;
  'close_label': Shared_BuiltinLocaleUi_String;
  'location_prefix': Shared_BuiltinLocaleUi_String;
  'policy_version_prefix': Shared_BuiltinLocaleUi_String;
  'gpc_notice': Shared_BuiltinLocaleUi_String;
  'blocked_notice': Shared_BuiltinLocaleUi_String;
  'last_updated_prefix': Shared_BuiltinLocaleUi_String;
  'privacy_modal_aria_label': Shared_BuiltinLocaleUi_String;
};
export type Shared_BuiltinLocaleTag_String = string;
export type Shared_BuiltinLocaleTag = {
  'label': Shared_BuiltinLocaleTag_String;
  'description': Shared_BuiltinLocaleTag_String;
};
export type Shared_BuiltinLocaleTags = {
  'google_analytics': Shared_BuiltinLocaleTag;
  'microsoft_clarity': Shared_BuiltinLocaleTag;
};
export type Shared_BuiltinLocaleBanner = Shared_BannerCopyConfig & {
  'description_without_reject_all': Shared_BannerCopyConfig_Description;
};
export type Shared_BuiltinLocaleBundle = {
  'ui': Shared_BuiltinLocaleUi;
  'banner': Shared_BuiltinLocaleBanner;
  'tags': Shared_BuiltinLocaleTags;
};
export type Shared_BuiltinLocaleMap = Record<string, Shared_BuiltinLocaleBundle>;

/**
 * Shared - Banner Tag Translation.
 *
 * @since 1.0.0
 */
export type Shared_BannerTagTranslation_String = string;
export type Shared_BannerTagTranslation = {
  'label'?: Shared_BannerTagTranslation_String | undefined;
  'description'?: Shared_BannerTagTranslation_String | undefined;
};

/**
 * Shared - Banner Translation.
 *
 * @since 1.0.0
 */
export type Shared_BannerTranslation_Banner = {
  'title'?: Shared_BannerCopyConfig_Title | undefined;
  'description'?: Shared_BannerCopyConfig_Description | undefined;
  'accept_all_label'?: Shared_BannerCopyConfig_AcceptAllLabel | undefined;
  'reject_all_label'?: Shared_BannerCopyConfig_RejectAllLabel | undefined;
  'preferences_label'?: Shared_BannerCopyConfig_PreferencesLabel | undefined;
  'save_label'?: Shared_BannerCopyConfig_SaveLabel | undefined;
};
export type Shared_BannerTranslation_Tags = Record<string, Shared_BannerTagTranslation>;
export type Shared_BannerTranslation = {
  'banner'?: Shared_BannerTranslation_Banner | undefined;
  'tags'?: Shared_BannerTranslation_Tags | undefined;
  'privacy_policy_url'?: Shared_BannerDefinition_PrivacyPolicyUrl | undefined;
  'embedded_privacy_policy'?: Shared_EmbeddedPrivacyPolicy | undefined;
  'ui'?: Shared_BannerUiTranslation | undefined;
};
export type Shared_BannerTranslations = Record<string, Shared_BannerTranslation>;
export type Shared_BannerLocale = string;

/**
 * Shared - Banner Definition.
 *
 * @since 1.0.0
 */
export type Shared_BannerDefinition_Id = string;
export type Shared_BannerDefinition_Name = string;
export type Shared_BannerDefinition_EntityName = string;
export type Shared_BannerDefinition_PrivacyPolicyUrl = string;
export type Shared_BannerDefinition_EmbeddedPrivacyPolicy = Shared_EmbeddedPrivacyPolicy;
export type Shared_BannerDefinition_PolicyVersion = string;
export type Shared_BannerDefinition_ConsentMaxAgeDays = number;
export type Shared_BannerDefinition_AllowedOrigin = string;
export type Shared_BannerDefinition_AllowedOrigins = Shared_BannerDefinition_AllowedOrigin[];
export type Shared_BannerDefinition_Preset = Shared_BannerPreset;
export type Shared_BannerDefinition_DefaultMode = Shared_DefaultMode;
export type Shared_BannerDefinition_OptInRegion = string;
export type Shared_BannerDefinition_OptInRegions = Shared_BannerDefinition_OptInRegion[];
export type Shared_BannerDefinition_UnknownRegionMode = Shared_UnknownRegionMode;
export type Shared_BannerDefinition_RejectAll = Shared_RejectAllInput;
export type Shared_BannerDefinition_RejectAllRegion = string;
export type Shared_BannerDefinition_RejectAllRegions = Shared_BannerDefinition_RejectAllRegion[];
export type Shared_BannerDefinition_OptOutDefaultOn = boolean;
export type Shared_BannerDefinition_HonorGpc = boolean;
export type Shared_BannerDefinition_HonorGpcRegion = string;
export type Shared_BannerDefinition_HonorGpcRegions = Shared_BannerDefinition_HonorGpcRegion[];
export type Shared_BannerDefinition_Theme = Shared_BannerTheme;
export type Shared_BannerDefinition_Design = Shared_BannerDesign;
export type Shared_BannerDefinition_Position = Shared_BannerPosition;
export type Shared_BannerDefinition_Tags = Shared_ConsentTag[];
export type Shared_BannerDefinition_Banner = Shared_BannerCopyConfig;
export type Shared_BannerDefinition = {
  'id': Shared_BannerDefinition_Id;
  'name': Shared_BannerDefinition_Name;
  'entity_name': Shared_BannerDefinition_EntityName;
  'privacy_policy_url'?: Shared_BannerDefinition_PrivacyPolicyUrl | undefined;
  'embedded_privacy_policy'?: Shared_BannerDefinition_EmbeddedPrivacyPolicy | undefined;
  'policy_version': Shared_BannerDefinition_PolicyVersion;
  'allowed_origins': Shared_BannerDefinition_AllowedOrigins;
  'preset': Shared_BannerDefinition_Preset;
  'default_mode': Shared_BannerDefinition_DefaultMode;
  'opt_in_regions': Shared_BannerDefinition_OptInRegions;
  'unknown_region_mode': Shared_BannerDefinition_UnknownRegionMode;
  'dismissible': boolean;
  'show_location': boolean;
  'log_banner_shown': boolean;
  'log_banner_shown_path': boolean;
  'consent_max_age_days': Shared_BannerDefinition_ConsentMaxAgeDays;
  'reject_all': Shared_BannerDefinition_RejectAll;
  'reject_all_regions'?: Shared_BannerDefinition_RejectAllRegions | undefined;
  'opt_out_default_on': Shared_BannerDefinition_OptOutDefaultOn;
  'honor_gpc': Shared_BannerDefinition_HonorGpc;
  'honor_gpc_regions'?: Shared_BannerDefinition_HonorGpcRegions | undefined;
  'theme': Shared_BannerDefinition_Theme;
  'design': Shared_BannerDefinition_Design;
  'position': Shared_BannerDefinition_Position;
  'tags': Shared_BannerDefinition_Tags;
  'banner': Shared_BannerDefinition_Banner;
  'default_locale'?: Shared_BannerLocale | undefined;
  'translations'?: Shared_BannerTranslations | undefined;
};

/**
 * Shared - CookieGate Settings.
 *
 * @since 1.0.0
 */
export type Shared_CookieGateSettings_WorkerName = string;
export type Shared_CookieGateSettings_BaseDomain = string;
export type Shared_CookieGateSettings_LogRetentionDays = number;
export type Shared_CookieGateSettings_MaxRecords = number;
export type Shared_CookieGateSettings_BannerShownRetentionDays = number;
export type Shared_CookieGateSettings = {
  'worker_name': Shared_CookieGateSettings_WorkerName;
  'base_domain'?: Shared_CookieGateSettings_BaseDomain | undefined;
  'log_retention_days': Shared_CookieGateSettings_LogRetentionDays;
  'max_records': Shared_CookieGateSettings_MaxRecords;
  'banner_shown_retention_days': Shared_CookieGateSettings_BannerShownRetentionDays;
};

/**
 * Shared - CookieGate Config.
 *
 * @since 1.0.0
 */
export type Shared_CookieGateConfig_Settings = Shared_CookieGateSettings;
export type Shared_CookieGateConfig_Banners = Shared_BannerDefinition[];
export type Shared_CookieGateConfig = {
  'settings': Shared_CookieGateConfig_Settings;
  'banners': Shared_CookieGateConfig_Banners;
};

/**
 * Shared - Cloudflare Zone Info.
 *
 * @since 1.0.0
 */
export type Shared_CloudflareZoneInfo_ZoneId = string;
export type Shared_CloudflareZoneInfo_AccountId = string;
export type Shared_CloudflareZoneInfo_ZoneName = string;
export type Shared_CloudflareZoneInfo = {
  zoneId: Shared_CloudflareZoneInfo_ZoneId;
  accountId: Shared_CloudflareZoneInfo_AccountId;
  zoneName: Shared_CloudflareZoneInfo_ZoneName;
};

/**
 * Shared - Cloudflare Account.
 *
 * @since 1.1.0
 */
export type Shared_CloudflareAccount_Id = string;
export type Shared_CloudflareAccount_Name = string;
export type Shared_CloudflareAccount = {
  id: Shared_CloudflareAccount_Id;
  name: Shared_CloudflareAccount_Name;
};

/**
 * Shared - Cloudflare KV Namespace.
 *
 * @since 1.0.0
 */
export type Shared_CloudflareKvNamespace_Id = string;
export type Shared_CloudflareKvNamespace_Title = string;
export type Shared_CloudflareKvNamespace = {
  id: Shared_CloudflareKvNamespace_Id;
  title: Shared_CloudflareKvNamespace_Title;
};

/**
 * Shared - Cloudflare Worker Domain.
 *
 * @since 1.0.0
 */
export type Shared_CloudflareWorkerDomain_Hostname = string;
export type Shared_CloudflareWorkerDomain_WorkerName = string;
export type Shared_CloudflareWorkerDomain = {
  hostname: Shared_CloudflareWorkerDomain_Hostname;
  workerName: Shared_CloudflareWorkerDomain_WorkerName;
};

/**
 * Shared - Consent Submission.
 *
 * @since 1.0.0
 */
export type Shared_ConsentSubmission_BannerId = string;
export type Shared_ConsentSubmission_ConsentId = string;
export type Shared_ConsentSubmission_RecordedAt = string;
export type Shared_ConsentSubmission_Method = Shared_ConsentMethod;
export type Shared_ConsentSubmission_Reason = Shared_ConsentReason;
export type Shared_ConsentSubmission_PolicyVersion = string;
export type Shared_ConsentSubmission_Choices = Shared_ConsentChoices;
export type Shared_ConsentSubmission = {
  'banner_id': Shared_ConsentSubmission_BannerId;
  'consent_id': Shared_ConsentSubmission_ConsentId;
  'recorded_at'?: Shared_ConsentSubmission_RecordedAt | undefined;
  'method': Shared_ConsentSubmission_Method;
  'reason': Shared_ConsentSubmission_Reason;
  'policy_version': Shared_ConsentSubmission_PolicyVersion;
  'choices': Shared_ConsentSubmission_Choices;
};

/**
 * Shared - Consent Record.
 *
 * @since 1.0.0
 */
export type Shared_ConsentRecord_Id = string;
export type Shared_ConsentRecord_BannerId = string;
export type Shared_ConsentRecord_ConsentId = string;
export type Shared_ConsentRecord_RecordedAt = string;
export type Shared_ConsentRecord_Method = Shared_ConsentMethod;
export type Shared_ConsentRecord_Reason = Shared_ConsentReason;
export type Shared_ConsentRecord_PolicyVersion = string;
export type Shared_ConsentRecord_Country = string;
export type Shared_ConsentRecord_Region = string;
export type Shared_ConsentRecord_Choices = Shared_ConsentChoices;
export type Shared_ConsentRecord = {
  'id': Shared_ConsentRecord_Id;
  'banner_id': Shared_ConsentRecord_BannerId;
  'consent_id': Shared_ConsentRecord_ConsentId;
  'recorded_at': Shared_ConsentRecord_RecordedAt;
  'method': Shared_ConsentRecord_Method;
  'reason': Shared_ConsentRecord_Reason;
  'policy_version': Shared_ConsentRecord_PolicyVersion;
  'country': Shared_ConsentRecord_Country;
  'region': Shared_ConsentRecord_Region;
  'choices': Shared_ConsentRecord_Choices;
};

/**
 * Shared - Banner Shown Submission.
 *
 * @since 2.2.0
 */
export type Shared_BannerShownSubmission_BannerId = string;
export type Shared_BannerShownSubmission_ConsentId = string;
export type Shared_BannerShownSubmission_RecordedAt = string;
export type Shared_BannerShownSubmission_PolicyVersion = string;
export type Shared_BannerShownSubmission_PagePath = string;
export type Shared_BannerShownSubmission = {
  'event': 'banner_shown';
  'banner_id': Shared_BannerShownSubmission_BannerId;
  'consent_id': Shared_BannerShownSubmission_ConsentId;
  'recorded_at'?: Shared_BannerShownSubmission_RecordedAt | undefined;
  'policy_version': Shared_BannerShownSubmission_PolicyVersion;
  'page_path'?: Shared_BannerShownSubmission_PagePath | undefined;
};

/**
 * Shared - Banner Shown Record.
 *
 * @since 2.2.0
 */
export type Shared_BannerShownRecord_BannerId = string;
export type Shared_BannerShownRecord_ConsentId = string;
export type Shared_BannerShownRecord_RecordedAt = string;
export type Shared_BannerShownRecord_PolicyVersion = string;
export type Shared_BannerShownRecord_PagePath = string;
export type Shared_BannerShownRecord_Country = string;
export type Shared_BannerShownRecord_Region = string;
export type Shared_BannerShownRecord = {
  'event': 'banner_shown';
  'banner_id': Shared_BannerShownRecord_BannerId;
  'consent_id': Shared_BannerShownRecord_ConsentId;
  'recorded_at': Shared_BannerShownRecord_RecordedAt;
  'policy_version': Shared_BannerShownRecord_PolicyVersion;
  'page_path': Shared_BannerShownRecord_PagePath;
  'country': Shared_BannerShownRecord_Country;
  'region': Shared_BannerShownRecord_Region;
};

/**
 * Shared - Banner Shown Week.
 *
 * @since 2.2.0
 */
export type Shared_BannerShownWeek_Week = string;
export type Shared_BannerShownWeek_Count = number;
export type Shared_BannerShownWeek_Pct = number;
export type Shared_BannerShownWeek = {
  'week': Shared_BannerShownWeek_Week;
  'shown': Shared_BannerShownWeek_Count;
  'chosen': Shared_BannerShownWeek_Count;
  'no_choice': Shared_BannerShownWeek_Count;
  'no_choice_pct': Shared_BannerShownWeek_Pct;
};

/**
 * Shared - Consent Summary.
 *
 * @since 1.0.0
 */
export type Shared_ConsentSummary_Count = number;
export type Shared_ConsentSummary_Pct = number;
export type Shared_ConsentSummary = {
  total: Shared_ConsentSummary_Count;
  acceptAllCount: Shared_ConsentSummary_Count;
  acceptAllPct: Shared_ConsentSummary_Pct;
  everythingOffCount: Shared_ConsentSummary_Count;
  everythingOffPct: Shared_ConsentSummary_Pct;
  regionOffCount: Shared_ConsentSummary_Count;
  gpcOffCount: Shared_ConsentSummary_Count;
  rejectAllCount: Shared_ConsentSummary_Count;
  customCount: Shared_ConsentSummary_Count;
  customPct: Shared_ConsentSummary_Pct;
};

/**
 * Shared - Consent Log Filters.
 *
 * @since 1.0.0
 */
export type Shared_ConsentLogFilters_String = string;
export type Shared_ConsentLogFilters_State = 'off' | 'on';
export type Shared_ConsentLogFilters = {
  bannerId?: Shared_ConsentLogFilters_String | undefined;
  from?: Shared_ConsentLogFilters_String | undefined;
  to?: Shared_ConsentLogFilters_String | undefined;
  method?: Shared_ConsentMethod | undefined;
  reason?: Shared_ConsentReason | undefined;
  tag?: Shared_ConsentLogFilters_String | undefined;
  state?: Shared_ConsentLogFilters_State | undefined;
  country?: Shared_ConsentLogFilters_String | undefined;
  consentIdPrefix?: Shared_ConsentLogFilters_String | undefined;
};
