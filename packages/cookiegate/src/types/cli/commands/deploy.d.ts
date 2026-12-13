import type {
  Shared_CloudflareKvNamespace,
  Shared_CloudflareZoneInfo,
  Shared_CookieGateConfig,
  Shared_CookieGateSettings,
} from '../../shared.d.ts';

/**
 * Deploy.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_EnvKey = string;

/**
 * Deploy - Deploy.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_Deploy_ConfigPath = string;
export type Cli_Commands_Deploy_Deploy_Interactive = boolean;
export type Cli_Commands_Deploy_Deploy_Returns = Promise<void>;
export type Cli_Commands_Deploy_Deploy_ConfigDir = string;
export type Cli_Commands_Deploy_Deploy_EnvDir = string | undefined;
export type Cli_Commands_Deploy_Deploy_Token = string;
export type Cli_Commands_Deploy_Deploy_Config = Shared_CookieGateConfig;
export type Cli_Commands_Deploy_Deploy_Settings = Shared_CookieGateSettings;
export type Cli_Commands_Deploy_Deploy_WorkerName = string;
export type Cli_Commands_Deploy_Deploy_ZoneInfo = Shared_CloudflareZoneInfo;
export type Cli_Commands_Deploy_Deploy_AccountId = string;
export type Cli_Commands_Deploy_Deploy_KvNamespaceId = string;
export type Cli_Commands_Deploy_Deploy_WranglerTomlPath = string;
export type Cli_Commands_Deploy_Deploy_Deployed = boolean;
export type Cli_Commands_Deploy_Deploy_AdminToken = string | undefined;

/**
 * Deploy - Ensure Admin Token Secret.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_Token = string;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_AccountId = string;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_WorkerName = string;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_ConfigDir = string;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_Interactive = boolean;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_Returns = Promise<void>;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_AdminToken = string | undefined;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_ExistingSecrets = string[];
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_GeneratedToken = string;
export type Cli_Commands_Deploy_EnsureAdminTokenSecret_SecretStatus = 'missing_worker' | 'updated';

/**
 * Deploy - Ensure Kv Namespace.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_EnsureKvNamespace_Token = string;
export type Cli_Commands_Deploy_EnsureKvNamespace_AccountId = string;
export type Cli_Commands_Deploy_EnsureKvNamespace_WorkerName = string;
export type Cli_Commands_Deploy_EnsureKvNamespace_Returns = Promise<string>;
export type Cli_Commands_Deploy_EnsureKvNamespace_AllNamespaces = Shared_CloudflareKvNamespace[];
export type Cli_Commands_Deploy_EnsureKvNamespace_KvTitle = string;
export type Cli_Commands_Deploy_EnsureKvNamespace_Existing = Shared_CloudflareKvNamespace | undefined;

/**
 * Deploy - Get Zone Info.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_GetZoneInfo_Token = string;
export type Cli_Commands_Deploy_GetZoneInfo_BaseDomain = string;
export type Cli_Commands_Deploy_GetZoneInfo_Returns = Promise<Shared_CloudflareZoneInfo>;
export type Cli_Commands_Deploy_GetZoneInfo_Parts = string[];
export type Cli_Commands_Deploy_GetZoneInfo_Candidates = string[];
export type Cli_Commands_Deploy_GetZoneInfo_Zone = Shared_CloudflareZoneInfo | undefined;

/**
 * Deploy - Read Env Value.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_ReadEnvValue_Key = string;
export type Cli_Commands_Deploy_ReadEnvValue_ConfigDir = string;
export type Cli_Commands_Deploy_ReadEnvValue_Returns = string | undefined;
export type Cli_Commands_Deploy_ReadEnvValue_EnvDirs = string[];
export type Cli_Commands_Deploy_ReadEnvValue_EnvPath = string;
export type Cli_Commands_Deploy_ReadEnvValue_Content = string;
export type Cli_Commands_Deploy_ReadEnvValue_Lines = string[];
export type Cli_Commands_Deploy_ReadEnvValue_Prefix = string;
export type Cli_Commands_Deploy_ReadEnvValue_RawValue = string;
export type Cli_Commands_Deploy_ReadEnvValue_Trimmed = string;
export type Cli_Commands_Deploy_ReadEnvValue_ProcessValue = string | undefined;

/**
 * Deploy - Write Env Value.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_WriteEnvValue_Key = string;
export type Cli_Commands_Deploy_WriteEnvValue_Value = string;
export type Cli_Commands_Deploy_WriteEnvValue_TargetDir = string;
export type Cli_Commands_Deploy_WriteEnvValue_Returns = void;
export type Cli_Commands_Deploy_WriteEnvValue_EnvPath = string;
export type Cli_Commands_Deploy_WriteEnvValue_Lines = string[];
export type Cli_Commands_Deploy_WriteEnvValue_Prefix = string;
export type Cli_Commands_Deploy_WriteEnvValue_Updated = boolean;
export type Cli_Commands_Deploy_WriteEnvValue_Content = string;

/**
 * Deploy - Resolve Api Token.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_ResolveApiToken_ConfigDir = string;
export type Cli_Commands_Deploy_ResolveApiToken_Interactive = boolean;
export type Cli_Commands_Deploy_ResolveApiToken_Returns = Promise<string>;
export type Cli_Commands_Deploy_ResolveApiToken_EnvToken = string | undefined;
export type Cli_Commands_Deploy_ResolveApiToken_PromptResult = Record<string, unknown>;
export type Cli_Commands_Deploy_ResolveApiToken_Token = string;
export type Cli_Commands_Deploy_ResolveApiToken_TargetDir = string;

/**
 * Deploy - Verify Permissions.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_VerifyPermissions_Token = string;
export type Cli_Commands_Deploy_VerifyPermissions_BaseDomain = string;
export type Cli_Commands_Deploy_VerifyPermissions_Interactive = boolean;
export type Cli_Commands_Deploy_VerifyPermissions_Returns = Promise<Shared_CloudflareZoneInfo>;
export type Cli_Commands_Deploy_VerifyPermissions_ZoneInfo = Shared_CloudflareZoneInfo;
export type Cli_Commands_Deploy_VerifyPermissions_Missing = string[];
export type Cli_Commands_Deploy_VerifyPermissions_MissingMessage = string;
export type Cli_Commands_Deploy_VerifyPermissions_PromptResult = Record<string, unknown>;
