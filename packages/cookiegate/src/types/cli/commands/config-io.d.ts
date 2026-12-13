import type { Shared_CookieGateConfig } from '../../shared.d.ts';

/**
 * Config IO - Create Worker Folder.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_CreateWorkerFolder_FolderName = string;
export type Cli_Commands_ConfigIo_CreateWorkerFolder_Returns = string;
export type Cli_Commands_ConfigIo_CreateWorkerFolder_FolderDir = string;
export type Cli_Commands_ConfigIo_CreateWorkerFolder_ConfigPath = string;
export type Cli_Commands_ConfigIo_CreateWorkerFolder_StarterConfig = Shared_CookieGateConfig;

/**
 * Config IO - Discover Config Dirs.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_DiscoverConfigDirs_Returns = string[];

/**
 * Config IO - List Worker Folders.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_ListWorkerFolders_Root = string;
export type Cli_Commands_ConfigIo_ListWorkerFolders_Returns = string[];

/**
 * Config IO - Load Config Sync.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_LoadConfigSync_ConfigPath = string;
export type Cli_Commands_ConfigIo_LoadConfigSync_Returns = Shared_CookieGateConfig;
export type Cli_Commands_ConfigIo_LoadConfigSync_RawContent = string;
export type Cli_Commands_ConfigIo_LoadConfigSync_Parsed = unknown;

/**
 * Config IO - Load Env For Config.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir = string;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_Returns = string | undefined;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_EnvDirs = string[];

/**
 * Config IO - Resolve Active Config Path.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_ExplicitPath = string | undefined;
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_WorkerFolder = string | undefined;
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_Returns = string;
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_FolderDir = string;
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_DiscoveredDir = string | undefined;
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_DefaultDir = string;
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_ConfigPath = string;
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_SamplePath = string;

/**
 * Config IO - Resolve Env Dir For Config.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_ResolveEnvDirForConfig_ConfigDir = string;
export type Cli_Commands_ConfigIo_ResolveEnvDirForConfig_Returns = string | undefined;

/**
 * Config IO - Resolve Env Dirs For Config.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_ConfigDir = string;
export type Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_Returns = string[];

/**
 * Config IO - Save Config Sync.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_SaveConfigSync_ConfigPath = string;
export type Cli_Commands_ConfigIo_SaveConfigSync_Config = Shared_CookieGateConfig;
export type Cli_Commands_ConfigIo_SaveConfigSync_Returns = Shared_CookieGateConfig;
export type Cli_Commands_ConfigIo_SaveConfigSync_Validated = Shared_CookieGateConfig;
export type Cli_Commands_ConfigIo_SaveConfigSync_Normalized = Shared_CookieGateConfig;

/**
 * Config IO - Is Valid Worker Folder.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_IsValidWorkerFolder_Name = string;
export type Cli_Commands_ConfigIo_IsValidWorkerFolder_Returns = boolean;
