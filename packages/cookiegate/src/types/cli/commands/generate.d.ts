import type {
  Shared_CookieGateConfig,
  Shared_CookieGateSettings,
} from '../../shared.d.ts';

/**
 * Generate.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Generate_BundleDirectory = string;

/**
 * Generate - Resolve Rate Limit Namespace Id.
 *
 * @since UNRELEASED
 */
export type Cli_Commands_Generate_ResolveRateLimitNamespaceId_WorkerName = string;
export type Cli_Commands_Generate_ResolveRateLimitNamespaceId_Returns = string;
export type Cli_Commands_Generate_ResolveRateLimitNamespaceId_Hash = number;

/**
 * Generate - Get Wrangler Toml Path.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Generate_GetWranglerTomlPath_ConfigPath = string;
export type Cli_Commands_Generate_GetWranglerTomlPath_Returns = string;

/**
 * Generate - Generate Wrangler Toml.
 *
 * @since 1.0.0
 */
export type Cli_Commands_Generate_GenerateWranglerToml_ConfigPath = string;
export type Cli_Commands_Generate_GenerateWranglerToml_OutputPath = string;
export type Cli_Commands_Generate_GenerateWranglerToml_AccountId = string | undefined;
export type Cli_Commands_Generate_GenerateWranglerToml_KvNamespaceId = string | undefined;
export type Cli_Commands_Generate_GenerateWranglerToml_Returns = void;
export type Cli_Commands_Generate_GenerateWranglerToml_Config = Shared_CookieGateConfig;
export type Cli_Commands_Generate_GenerateWranglerToml_Settings = Shared_CookieGateSettings;
export type Cli_Commands_Generate_GenerateWranglerToml_CompatibilityDate = string;
export type Cli_Commands_Generate_GenerateWranglerToml_OutputDir = string;
export type Cli_Commands_Generate_GenerateWranglerToml_BundleDir = string;
export type Cli_Commands_Generate_GenerateWranglerToml_BundleConfigPath = string;
export type Cli_Commands_Generate_GenerateWranglerToml_BundleEntryPath = string;
export type Cli_Commands_Generate_GenerateWranglerToml_RealBundleDir = string;
export type Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryPath = string;
export type Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryRelativePath = string;
export type Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryImportPath = string;
export type Cli_Commands_Generate_GenerateWranglerToml_WorkerEntryImport = string;
export type Cli_Commands_Generate_GenerateWranglerToml_EntryLines = string[];
export type Cli_Commands_Generate_GenerateWranglerToml_Lines = string[];
