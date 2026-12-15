import type { Stats } from 'node:fs';

import type { Lib_Schema_StripLegacyBannerKeys_Returns } from '../../lib/schema.d.ts';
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
export type Cli_Commands_ConfigIo_ListWorkerFolders_Returns = string[];

/**
 * Config IO - Has Legacy Root Config.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_HasLegacyRootConfig_ConfigDir = string;
export type Cli_Commands_ConfigIo_HasLegacyRootConfig_Returns = boolean;

/**
 * Config IO - Has Directory Entry.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_HasDirectoryEntry_EntryPath = string;
export type Cli_Commands_ConfigIo_HasDirectoryEntry_Returns = boolean;

/**
 * Config IO - Migrate Legacy Root Config.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TargetFolder = string;
export type Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Result = {
  targetPath: string;
  moved: string[];
  skipped: string[];
  missing: string[];
  takenEntries: string[];
};
export type Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Returns = Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Result;
export type Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TargetPath = string;
export type Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TakenEntries = string[];
export type Cli_Commands_ConfigIo_MigrateLegacyRootConfig_RootDir = string;
export type Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Migration = ReturnType<typeof import('@cbnventures/nova/toolkit').Bootstrap.migrateRootConfigToSubdir>;

/**
 * Config IO - Paired Config Entries.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_PairedConfigEntries = string[];

/**
 * Config IO - Get Migrate Skipped Message.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_GetMigrateSkippedMessage_ResultTargetPath = string;
export type Cli_Commands_ConfigIo_GetMigrateSkippedMessage_ResultSkipped = string[];
export type Cli_Commands_ConfigIo_GetMigrateSkippedMessage_ResultTakenEntries = string[];
export type Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Result = {
  targetPath: Cli_Commands_ConfigIo_GetMigrateSkippedMessage_ResultTargetPath;
  skipped: Cli_Commands_ConfigIo_GetMigrateSkippedMessage_ResultSkipped;
  takenEntries: Cli_Commands_ConfigIo_GetMigrateSkippedMessage_ResultTakenEntries;
};
export type Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Returns = string;
export type Cli_Commands_ConfigIo_GetMigrateSkippedMessage_LeftNames = string;

/**
 * Config IO - Rename Worker Folder.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_RenameWorkerFolder_OldName = string;
export type Cli_Commands_ConfigIo_RenameWorkerFolder_NewName = string;
export type Cli_Commands_ConfigIo_RenameWorkerFolder_Returns = string;

/**
 * Config IO - Delete Worker Folder.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_DeleteWorkerFolder_FolderName = string;
export type Cli_Commands_ConfigIo_DeleteWorkerFolder_Returns = void;

/**
 * Config IO - Get Delete Worker Folder Prompt.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_FolderName = string;
export type Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_InUse = boolean;
export type Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_Returns = string;
export type Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_InUseNote = string;

/**
 * Config IO - Get Worker Folder Name.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_GetWorkerFolderName_ConfigPath = string;
export type Cli_Commands_ConfigIo_GetWorkerFolderName_Returns = string | undefined;
export type Cli_Commands_ConfigIo_GetWorkerFolderName_ConfigRoot = string;
export type Cli_Commands_ConfigIo_GetWorkerFolderName_FolderDir = string;
export type Cli_Commands_ConfigIo_GetWorkerFolderName_FolderName = string;

/**
 * Config IO - Find Active Config Dir.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_FindActiveConfigDir_Returns = string | undefined;

/**
 * Config IO - Mask Notice.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_MaskNotice = string;

/**
 * Config IO - Parse Loaded Config.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_ParseLoadedConfig_Input = unknown;
export type Cli_Commands_ConfigIo_ParseLoadedConfig_Returns = Shared_CookieGateConfig;
export type Cli_Commands_ConfigIo_ParseLoadedConfig_Stripped = Lib_Schema_StripLegacyBannerKeys_Returns;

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
 * Config IO - Loaded Env Entries.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_LoadedEnvEntryOriginalValue = string | undefined;
export type Cli_Commands_ConfigIo_LoadedEnvEntryLoadedValue = string | undefined;
export type Cli_Commands_ConfigIo_LoadedEnvEntry = {
  originalValue: Cli_Commands_ConfigIo_LoadedEnvEntryOriginalValue;
  loadedValue: Cli_Commands_ConfigIo_LoadedEnvEntryLoadedValue;
};
export type Cli_Commands_ConfigIo_LoadedEnvEntries = Map<string, Cli_Commands_ConfigIo_LoadedEnvEntry>;

/**
 * Config IO - Load Env For Config.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir = string;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_Returns = void;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedKey = string;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedEntryOriginalValue = string | undefined;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedEntryLoadedValue = string | undefined;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedEntry = {
  originalValue: Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedEntryOriginalValue;
  loadedValue: Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedEntryLoadedValue;
};
export type Cli_Commands_ConfigIo_LoadEnvForConfig_EnvDir = string;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_EnvFilePath = string;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_BlockedKeys = string[];
export type Cli_Commands_ConfigIo_LoadEnvForConfig_BeforeEnv = Record<string, string | undefined>;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_EnvKey = string;
export type Cli_Commands_ConfigIo_LoadEnvForConfig_EnvValue = string | undefined;

/**
 * Config IO - Read Env Value.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIo_ReadEnvValue_Key = string;
export type Cli_Commands_ConfigIo_ReadEnvValue_ConfigDir = string | undefined;
export type Cli_Commands_ConfigIo_ReadEnvValue_Returns = string | undefined;
export type Cli_Commands_ConfigIo_ReadEnvValue_EnvFilePath = string;
export type Cli_Commands_ConfigIo_ReadEnvValue_FileValue = string | undefined;
export type Cli_Commands_ConfigIo_ReadEnvValue_ProcessValue = string | undefined;

/**
 * Config IO - Read Env File Value.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_ReadEnvFileValue_EnvPath = string;
export type Cli_Commands_ConfigIo_ReadEnvFileValue_Key = string;
export type Cli_Commands_ConfigIo_ReadEnvFileValue_Returns = string | undefined;
export type Cli_Commands_ConfigIo_ReadEnvFileValue_Content = string;
export type Cli_Commands_ConfigIo_ReadEnvFileValue_Lines = string[];
export type Cli_Commands_ConfigIo_ReadEnvFileValue_Prefix = string;
export type Cli_Commands_ConfigIo_ReadEnvFileValue_Parsed = string | undefined;
export type Cli_Commands_ConfigIo_ReadEnvFileValue_Trimmed = string;

/**
 * Config IO - Scan Env File Node Keys.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_EnvPath = string;
export type Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_Returns = string[];
export type Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_NodeKeys = string[];
export type Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_Trimmed = string;
export type Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_EnvKey = string;

/**
 * Config IO - Warned Shared Root Keys.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_WarnedSharedRootKeys = Set<string>;

/**
 * Config IO - Warn About Shared Root Key.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_WarnAboutSharedRootKey_EnvFilePath = string;
export type Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Key = string;
export type Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Returns = void;
export type Cli_Commands_ConfigIo_WarnAboutSharedRootKey_SharedEnvPath = string;
export type Cli_Commands_ConfigIo_WarnAboutSharedRootKey_WarningKey = string;

/**
 * Config IO - Assert Valid Worker Folder Name.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_AssertValidWorkerFolderName_FolderName = string;
export type Cli_Commands_ConfigIo_AssertValidWorkerFolderName_Returns = void;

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
export type Cli_Commands_ConfigIo_ResolveActiveConfigPath_SampleContent = string;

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
 * Config IO - Write Secret File Sync.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_WriteSecretFileSync_TargetPath = string;
export type Cli_Commands_ConfigIo_WriteSecretFileSync_Content = string;
export type Cli_Commands_ConfigIo_WriteSecretFileSync_Returns = void;
export type Cli_Commands_ConfigIo_WriteSecretFileSync_TemporaryPath = string;

/**
 * Config IO - Is Env Value Tail.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_IsEnvValueTail_Tail = string;
export type Cli_Commands_ConfigIo_IsEnvValueTail_Returns = boolean;
export type Cli_Commands_ConfigIo_IsEnvValueTail_TrimmedTail = string;

/**
 * Config IO - Parse Env Value.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_ParseEnvValue_RawValue = string;
export type Cli_Commands_ConfigIo_ParseEnvValue_Returns = string | undefined;
export type Cli_Commands_ConfigIo_ParseEnvValue_TrimmedValue = string;
export type Cli_Commands_ConfigIo_ParseEnvValue_ClosingIndex = number;
export type Cli_Commands_ConfigIo_ParseEnvValue_Result = string;
export type Cli_Commands_ConfigIo_ParseEnvValue_Escaped = boolean;
export type Cli_Commands_ConfigIo_ParseEnvValue_Position = number;

/**
 * Config IO - Private Folder Mode.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_PrivateFolderMode = number;

/**
 * Config IO - Make Worker Folder Private.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_FolderDir = string;
export type Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_Returns = void;

/**
 * Config IO - Is Own Temporary File Name.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_IsOwnTemporaryFileName_FileName = string;
export type Cli_Commands_ConfigIo_IsOwnTemporaryFileName_Returns = boolean;

/**
 * Config IO - Stale Temporary File Age.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_StaleTemporaryFileAge = number;

/**
 * Config IO - Sweep Stale Temporary Files.
 *
 * @since 1.1.0
 */
export type Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_FolderDir = string;
export type Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_Returns = void;
export type Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_Cutoff = number;
export type Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_EntryPath = string;
export type Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_EntryStats = Stats;
