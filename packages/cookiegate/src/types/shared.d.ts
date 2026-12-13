/**
 * Shared - Default Mode.
 *
 * @since 1.0.0
 */
export type Shared_DefaultMode = 'opt-in' | 'opt-out';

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
export type Shared_BannerPosition = 'bottom-bar' | 'bottom-left' | 'bottom-right';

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
  'terms_link'?: Shared_BannerUiTranslation_String | undefined;
  'dismiss_label'?: Shared_BannerUiTranslation_String | undefined;
  'close_label'?: Shared_BannerUiTranslation_String | undefined;
  'location_prefix'?: Shared_BannerUiTranslation_String | undefined;
  'policy_version_prefix'?: Shared_BannerUiTranslation_String | undefined;
  'gpc_notice'?: Shared_BannerUiTranslation_String | undefined;
  'blocked_notice'?: Shared_BannerUiTranslation_String | undefined;
  'required_label'?: Shared_BannerUiTranslation_String | undefined;
  'last_updated_prefix'?: Shared_BannerUiTranslation_String | undefined;
};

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
  'terms_url'?: Shared_BannerDefinition_TermsUrl | undefined;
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
export type Shared_BannerDefinition_TermsUrl = string;
export type Shared_BannerDefinition_PolicyVersion = string;
export type Shared_BannerDefinition_AllowedOrigin = string;
export type Shared_BannerDefinition_AllowedOrigins = Shared_BannerDefinition_AllowedOrigin[];
export type Shared_BannerDefinition_DefaultMode = Shared_DefaultMode;
export type Shared_BannerDefinition_OptInRegion = string;
export type Shared_BannerDefinition_OptInRegions = Shared_BannerDefinition_OptInRegion[];
export type Shared_BannerDefinition_OptOutDefaultOn = boolean;
export type Shared_BannerDefinition_HonorGpc = boolean;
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
  'terms_url'?: Shared_BannerDefinition_TermsUrl | undefined;
  'policy_version': Shared_BannerDefinition_PolicyVersion;
  'allowed_origins': Shared_BannerDefinition_AllowedOrigins;
  'default_mode': Shared_BannerDefinition_DefaultMode;
  'opt_in_regions': Shared_BannerDefinition_OptInRegions;
  'mask': boolean;
  'dismissible': boolean;
  'show_location': boolean;
  'reject_all': 'always' | 'as-required';
  'opt_out_default_on': Shared_BannerDefinition_OptOutDefaultOn;
  'honor_gpc': Shared_BannerDefinition_HonorGpc;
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
export type Shared_CookieGateSettings = {
  'worker_name': Shared_CookieGateSettings_WorkerName;
  'base_domain'?: Shared_CookieGateSettings_BaseDomain | undefined;
  'log_retention_days': Shared_CookieGateSettings_LogRetentionDays;
  'max_records': Shared_CookieGateSettings_MaxRecords;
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
