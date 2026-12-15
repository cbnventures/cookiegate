import type {
  Shared_CloudflareAccount,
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
 * Deploy - Account Id Hint.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Deploy_AccountIdHint = string;

/**
 * Deploy - Permissions Heading.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Deploy_PermissionsHeading = string;

/**
 * Deploy - Build Account Choices.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Deploy_BuildAccountChoices_Accounts = Shared_CloudflareAccount[];
export type Cli_Commands_Deploy_BuildAccountChoices_Returns = {
  title: string;
  value: string;
}[];

/**
 * Deploy - Deploy.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_Deploy_ConfigPath = string;
export type Cli_Commands_Deploy_Deploy_Interactive = boolean;
export type Cli_Commands_Deploy_Deploy_Returns = Promise<void>;
export type Cli_Commands_Deploy_Deploy_ConfigDir = string;
export type Cli_Commands_Deploy_Deploy_Token = string;
export type Cli_Commands_Deploy_Deploy_Config = Shared_CookieGateConfig;
export type Cli_Commands_Deploy_Deploy_Settings = Shared_CookieGateSettings;
export type Cli_Commands_Deploy_Deploy_WorkerName = string;
export type Cli_Commands_Deploy_Deploy_BaseDomain = string;
export type Cli_Commands_Deploy_Deploy_WorkersDev = boolean;
export type Cli_Commands_Deploy_Deploy_AccountId = string | undefined;
export type Cli_Commands_Deploy_Deploy_Target_AccountId = string;
export type Cli_Commands_Deploy_Deploy_Target_ZoneId = string | undefined;
export type Cli_Commands_Deploy_Deploy_Target = {
  accountId: Cli_Commands_Deploy_Deploy_Target_AccountId;
  zoneId: Cli_Commands_Deploy_Deploy_Target_ZoneId;
};
export type Cli_Commands_Deploy_Deploy_KvNamespaceId = string;
export type Cli_Commands_Deploy_Deploy_WranglerTomlPath = string;
export type Cli_Commands_Deploy_Deploy_Deployed = boolean;
export type Cli_Commands_Deploy_Deploy_LiveUrl = string;
export type Cli_Commands_Deploy_Deploy_WorkersDevUrl = string | undefined;
export type Cli_Commands_Deploy_Deploy_PreviousUrl = string | undefined;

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
 * Deploy - Format Account Name.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Deploy_FormatAccountName_Name = string;
export type Cli_Commands_Deploy_FormatAccountName_Returns = string;

/**
 * Deploy - Get Workers Dev Url.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Deploy_GetWorkersDevUrl_Token = string;
export type Cli_Commands_Deploy_GetWorkersDevUrl_AccountId = string;
export type Cli_Commands_Deploy_GetWorkersDevUrl_WorkerName = string;
export type Cli_Commands_Deploy_GetWorkersDevUrl_Returns = Promise<string | undefined>;
export type Cli_Commands_Deploy_GetWorkersDevUrl_Subdomain = string | undefined;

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
 * Deploy - Resolve Account Id.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Deploy_ResolveAccountId_Token = string;
export type Cli_Commands_Deploy_ResolveAccountId_ConfigDir = string;
export type Cli_Commands_Deploy_ResolveAccountId_Interactive = boolean;
export type Cli_Commands_Deploy_ResolveAccountId_Returns = Promise<string | undefined>;
export type Cli_Commands_Deploy_ResolveAccountId_Accounts = Shared_CloudflareAccount[];
export type Cli_Commands_Deploy_ResolveAccountId_ConfiguredId = string | undefined;
export type Cli_Commands_Deploy_ResolveAccountId_ConfiguredAccount = Shared_CloudflareAccount | undefined;
export type Cli_Commands_Deploy_ResolveAccountId_EnvPath = string;
export type Cli_Commands_Deploy_ResolveAccountId_OnlyAccount = Shared_CloudflareAccount | undefined;
export type Cli_Commands_Deploy_ResolveAccountId_AccountList = string[];
export type Cli_Commands_Deploy_ResolveAccountId_PromptResult = Record<string, unknown>;
export type Cli_Commands_Deploy_ResolveAccountId_PickedAccountId = unknown;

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

/**
 * Deploy - Verify Permissions.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Deploy_VerifyPermissions_Token = string;
export type Cli_Commands_Deploy_VerifyPermissions_ZoneId = string | undefined;
export type Cli_Commands_Deploy_VerifyPermissions_AccountId = string;
export type Cli_Commands_Deploy_VerifyPermissions_Interactive = boolean;
export type Cli_Commands_Deploy_VerifyPermissions_Returns = Promise<void>;
export type Cli_Commands_Deploy_VerifyPermissions_Missing = string[];
export type Cli_Commands_Deploy_VerifyPermissions_MissingMessage = string;
export type Cli_Commands_Deploy_VerifyPermissions_PromptResult = Record<string, unknown>;
