import { randomBytes } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import {
  basename,
  dirname,
  join,
  resolve,
} from 'node:path';

import { Bootstrap, Logger } from '@cbnventures/nova/toolkit';

import {
  APP_NAME,
  CONFIG_FILE_NAME,
  DEFAULT_WORKER_FOLDER,
  legacyRootConfigEntries,
  workerFolderNameRule,
} from '../../lib/item.js';
import { getConfigSamplePath } from '../../lib/package-runtime.js';
import { PATTERN_OWN_TEMPORARY_FILE } from '../../lib/regex.js';
import {
  createDefaultConfig,
  parseConfig,
  stripLegacyBannerKeys,
} from '../../lib/schema.js';

import type {
  Cli_Commands_ConfigIo_AssertValidWorkerFolderName_FolderName,
  Cli_Commands_ConfigIo_AssertValidWorkerFolderName_Returns,
  Cli_Commands_ConfigIo_CreateWorkerFolder_ConfigPath,
  Cli_Commands_ConfigIo_CreateWorkerFolder_FolderDir,
  Cli_Commands_ConfigIo_CreateWorkerFolder_FolderName,
  Cli_Commands_ConfigIo_CreateWorkerFolder_Returns,
  Cli_Commands_ConfigIo_CreateWorkerFolder_StarterConfig,
  Cli_Commands_ConfigIo_DeleteWorkerFolder_FolderName,
  Cli_Commands_ConfigIo_DeleteWorkerFolder_Returns,
  Cli_Commands_ConfigIo_DiscoverConfigDirs_Returns,
  Cli_Commands_ConfigIo_FindActiveConfigDir_Returns,
  Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_FolderName,
  Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_InUse,
  Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_InUseNote,
  Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_Returns,
  Cli_Commands_ConfigIo_GetMigrateSkippedMessage_LeftNames,
  Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Result,
  Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Returns,
  Cli_Commands_ConfigIo_GetWorkerFolderName_ConfigPath,
  Cli_Commands_ConfigIo_GetWorkerFolderName_ConfigRoot,
  Cli_Commands_ConfigIo_GetWorkerFolderName_FolderDir,
  Cli_Commands_ConfigIo_GetWorkerFolderName_FolderName,
  Cli_Commands_ConfigIo_GetWorkerFolderName_Returns,
  Cli_Commands_ConfigIo_HasDirectoryEntry_EntryPath,
  Cli_Commands_ConfigIo_HasDirectoryEntry_Returns,
  Cli_Commands_ConfigIo_HasLegacyRootConfig_ConfigDir,
  Cli_Commands_ConfigIo_HasLegacyRootConfig_Returns,
  Cli_Commands_ConfigIo_IsEnvValueTail_Returns,
  Cli_Commands_ConfigIo_IsEnvValueTail_Tail,
  Cli_Commands_ConfigIo_IsEnvValueTail_TrimmedTail,
  Cli_Commands_ConfigIo_IsOwnTemporaryFileName_FileName,
  Cli_Commands_ConfigIo_IsOwnTemporaryFileName_Returns,
  Cli_Commands_ConfigIo_ListWorkerFolders_Returns,
  Cli_Commands_ConfigIo_LoadConfigSync_ConfigPath,
  Cli_Commands_ConfigIo_LoadConfigSync_Parsed,
  Cli_Commands_ConfigIo_LoadConfigSync_RawContent,
  Cli_Commands_ConfigIo_LoadConfigSync_Returns,
  Cli_Commands_ConfigIo_LoadedEnvEntries,
  Cli_Commands_ConfigIo_LoadEnvForConfig_BeforeEnv,
  Cli_Commands_ConfigIo_LoadEnvForConfig_BlockedKeys,
  Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir,
  Cli_Commands_ConfigIo_LoadEnvForConfig_EnvDir,
  Cli_Commands_ConfigIo_LoadEnvForConfig_EnvFilePath,
  Cli_Commands_ConfigIo_LoadEnvForConfig_EnvKey,
  Cli_Commands_ConfigIo_LoadEnvForConfig_EnvValue,
  Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedEntry,
  Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedKey,
  Cli_Commands_ConfigIo_LoadEnvForConfig_Returns,
  Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_FolderDir,
  Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_Returns,
  Cli_Commands_ConfigIo_MaskNotice,
  Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Migration,
  Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Returns,
  Cli_Commands_ConfigIo_MigrateLegacyRootConfig_RootDir,
  Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TakenEntries,
  Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TargetFolder,
  Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TargetPath,
  Cli_Commands_ConfigIo_PairedConfigEntries,
  Cli_Commands_ConfigIo_ParseEnvValue_ClosingIndex,
  Cli_Commands_ConfigIo_ParseEnvValue_Escaped,
  Cli_Commands_ConfigIo_ParseEnvValue_Position,
  Cli_Commands_ConfigIo_ParseEnvValue_RawValue,
  Cli_Commands_ConfigIo_ParseEnvValue_Result,
  Cli_Commands_ConfigIo_ParseEnvValue_Returns,
  Cli_Commands_ConfigIo_ParseEnvValue_TrimmedValue,
  Cli_Commands_ConfigIo_ParseLoadedConfig_Input,
  Cli_Commands_ConfigIo_ParseLoadedConfig_Returns,
  Cli_Commands_ConfigIo_ParseLoadedConfig_Stripped,
  Cli_Commands_ConfigIo_PrivateFolderMode,
  Cli_Commands_ConfigIo_ReadEnvFileValue_Content,
  Cli_Commands_ConfigIo_ReadEnvFileValue_EnvPath,
  Cli_Commands_ConfigIo_ReadEnvFileValue_Key,
  Cli_Commands_ConfigIo_ReadEnvFileValue_Lines,
  Cli_Commands_ConfigIo_ReadEnvFileValue_Parsed,
  Cli_Commands_ConfigIo_ReadEnvFileValue_Prefix,
  Cli_Commands_ConfigIo_ReadEnvFileValue_Returns,
  Cli_Commands_ConfigIo_ReadEnvFileValue_Trimmed,
  Cli_Commands_ConfigIo_ReadEnvValue_ConfigDir,
  Cli_Commands_ConfigIo_ReadEnvValue_EnvFilePath,
  Cli_Commands_ConfigIo_ReadEnvValue_FileValue,
  Cli_Commands_ConfigIo_ReadEnvValue_Key,
  Cli_Commands_ConfigIo_ReadEnvValue_ProcessValue,
  Cli_Commands_ConfigIo_ReadEnvValue_Returns,
  Cli_Commands_ConfigIo_RenameWorkerFolder_NewName,
  Cli_Commands_ConfigIo_RenameWorkerFolder_OldName,
  Cli_Commands_ConfigIo_RenameWorkerFolder_Returns,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_ConfigPath,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_DefaultDir,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_DiscoveredDir,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_ExplicitPath,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_FolderDir,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_Returns,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_SampleContent,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_SamplePath,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_WorkerFolder,
  Cli_Commands_ConfigIo_SaveConfigSync_Config,
  Cli_Commands_ConfigIo_SaveConfigSync_ConfigPath,
  Cli_Commands_ConfigIo_SaveConfigSync_Normalized,
  Cli_Commands_ConfigIo_SaveConfigSync_Returns,
  Cli_Commands_ConfigIo_SaveConfigSync_Validated,
  Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_EnvKey,
  Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_EnvPath,
  Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_NodeKeys,
  Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_Returns,
  Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_Trimmed,
  Cli_Commands_ConfigIo_StaleTemporaryFileAge,
  Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_Cutoff,
  Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_EntryPath,
  Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_EntryStats,
  Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_FolderDir,
  Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_Returns,
  Cli_Commands_ConfigIo_WarnAboutSharedRootKey_EnvFilePath,
  Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Key,
  Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Returns,
  Cli_Commands_ConfigIo_WarnAboutSharedRootKey_SharedEnvPath,
  Cli_Commands_ConfigIo_WarnAboutSharedRootKey_WarningKey,
  Cli_Commands_ConfigIo_WarnedSharedRootKeys,
  Cli_Commands_ConfigIo_WriteSecretFileSync_Content,
  Cli_Commands_ConfigIo_WriteSecretFileSync_Returns,
  Cli_Commands_ConfigIo_WriteSecretFileSync_TargetPath,
  Cli_Commands_ConfigIo_WriteSecretFileSync_TemporaryPath,
} from '../../types/cli/commands/config-io.d.ts';

/**
 * Config IO - Private Folder Mode.
 *
 * Owner-only mode for the config root and worker folders, which hold the
 * .env secrets for each Worker.
 *
 * @since 1.1.0
 */
const privateFolderMode: Cli_Commands_ConfigIo_PrivateFolderMode = Number.parseInt('700', 8);

/**
 * Config IO - Make Worker Folder Private.
 *
 * Sets a worker folder and the config root that holds it to owner-only access,
 * so other local users can't list or read a worker's .env. Windows has no POSIX
 * modes, so it is left alone there.
 *
 * @param {Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_FolderDir} folderDir - Folder dir.
 *
 * @returns {Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_Returns}
 *
 * @since 1.1.0
 */
function makeWorkerFolderPrivate(folderDir: Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_FolderDir): Cli_Commands_ConfigIo_MakeWorkerFolderPrivate_Returns {
  if (process.platform === 'win32') {
    return;
  }

  chmodSync(dirname(folderDir), privateFolderMode);
  chmodSync(folderDir, privateFolderMode);

  return;
}

/**
 * Config IO - Discover Config Dirs.
 *
 * Searches the working directory, project root, XDG root config directory,
 * and named XDG worker subdirectories for existing CookieGate config files.
 *
 * @returns {Cli_Commands_ConfigIo_DiscoverConfigDirs_Returns}
 *
 * @since 1.0.0
 */
export function discoverConfigDirs(): Cli_Commands_ConfigIo_DiscoverConfigDirs_Returns {
  return Bootstrap.resolveFileDirs(APP_NAME, CONFIG_FILE_NAME, [
    'cwd',
    'project-root',
    'config-dir',
    'config-subdirs',
  ]);
}

/**
 * Config IO - List Worker Folders.
 *
 * Returns sorted absolute paths to named CookieGate worker folders under the
 * user's XDG config directory that contain a config.json file.
 *
 * @returns {Cli_Commands_ConfigIo_ListWorkerFolders_Returns}
 *
 * @since 1.0.0
 */
export function listWorkerFolders(): Cli_Commands_ConfigIo_ListWorkerFolders_Returns {
  return Bootstrap.listConfigSubdirs(APP_NAME, CONFIG_FILE_NAME);
}

/**
 * Config IO - Create Worker Folder.
 *
 * Validates a worker folder slug via Nova Bootstrap, creates the named XDG
 * subdirectory, and writes a starter config.json with matching worker_name.
 *
 * @param {Cli_Commands_ConfigIo_CreateWorkerFolder_FolderName} folderName - Folder name.
 *
 * @returns {Cli_Commands_ConfigIo_CreateWorkerFolder_Returns}
 *
 * @since 1.0.0
 */
export function createWorkerFolder(folderName: Cli_Commands_ConfigIo_CreateWorkerFolder_FolderName): Cli_Commands_ConfigIo_CreateWorkerFolder_Returns {
  if (Bootstrap.isValidConfigSubdirName(folderName) === false) {
    throw new Error(`Invalid worker folder name "${folderName}". ${workerFolderNameRule}`);
  }

  const folderDir: Cli_Commands_ConfigIo_CreateWorkerFolder_FolderDir = Bootstrap.getConfigSubdir(APP_NAME, folderName);
  const configPath: Cli_Commands_ConfigIo_CreateWorkerFolder_ConfigPath = join(folderDir, CONFIG_FILE_NAME);

  makeWorkerFolderPrivate(folderDir);

  if (existsSync(configPath) === true) {
    throw new Error(`Worker folder "${folderName}" already has a "config.json" at "${configPath}".`);
  }

  const baseConfig: Cli_Commands_ConfigIo_CreateWorkerFolder_StarterConfig = createDefaultConfig();
  const starterConfig: Cli_Commands_ConfigIo_CreateWorkerFolder_StarterConfig = {
    ...baseConfig,
    settings: {
      ...baseConfig['settings'],
      worker_name: folderName,
    },
  };

  saveConfigSync(configPath, starterConfig);

  return configPath;
}

/**
 * Config IO - Has Legacy Root Config.
 *
 * Checks whether any legacy un-namespaced root configuration entry exists
 * directly inside the app's XDG config root without creating directories.
 *
 * @returns {Cli_Commands_ConfigIo_HasLegacyRootConfig_Returns}
 *
 * @since 1.1.0
 */
export function hasLegacyRootConfig(): Cli_Commands_ConfigIo_HasLegacyRootConfig_Returns {
  let configDir: Cli_Commands_ConfigIo_HasLegacyRootConfig_ConfigDir = '';

  try {
    configDir = dirname(Bootstrap.getConfigSubdirPath(APP_NAME, DEFAULT_WORKER_FOLDER));
  } catch {
    return false;
  }

  if (existsSync(configDir) === false) {
    return false;
  }

  return legacyRootConfigEntries.some((entry) => existsSync(join(configDir, entry)) === true);
}

/**
 * Config IO - Assert Valid Worker Folder Name.
 *
 * Throws the shared plain-language name rule before any folder is touched, so
 * migrate, rename, and delete explain a bad name the same way create does.
 *
 * @param {Cli_Commands_ConfigIo_AssertValidWorkerFolderName_FolderName} folderName - Folder name.
 *
 * @returns {Cli_Commands_ConfigIo_AssertValidWorkerFolderName_Returns}
 *
 * @since 1.1.0
 */
export function assertValidWorkerFolderName(folderName: Cli_Commands_ConfigIo_AssertValidWorkerFolderName_FolderName): Cli_Commands_ConfigIo_AssertValidWorkerFolderName_Returns {
  if (Bootstrap.isValidConfigSubdirName(folderName) === false) {
    throw new Error(`Invalid worker folder name "${folderName}". ${workerFolderNameRule}`);
  }

  return;
}

/**
 * Config IO - Paired Config Entries.
 *
 * config.json and the .env holding its secrets, which always move together, so a
 * migration never leaves a config without its .env or the other way round.
 *
 * @since 1.1.0
 */
const pairedConfigEntries: Cli_Commands_ConfigIo_PairedConfigEntries = [
  CONFIG_FILE_NAME,
  '.env',
];

/**
 * Config IO - Has Directory Entry.
 *
 * Whether anything sits at a path, including a dangling symlink, which existsSync
 * reports as missing because it follows the link.
 *
 * @param {Cli_Commands_ConfigIo_HasDirectoryEntry_EntryPath} entryPath - Entry path.
 *
 * @returns {Cli_Commands_ConfigIo_HasDirectoryEntry_Returns}
 *
 * @since 1.1.0
 */
function hasDirectoryEntry(entryPath: Cli_Commands_ConfigIo_HasDirectoryEntry_EntryPath): Cli_Commands_ConfigIo_HasDirectoryEntry_Returns {
  try {
    lstatSync(entryPath);

    return true;
  } catch {
    return false;
  }
}

/**
 * Config IO - Migrate Legacy Root Config.
 *
 * Moves legacy root config files into a named worker folder. When the folder
 * already has a config.json or .env, every old file stays at the root, so a
 * config.json never ends up apart from its .env or the files built from it.
 *
 * @param {Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TargetFolder} [targetFolder] - Target folder.
 *
 * @returns {Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Returns}
 *
 * @since 1.1.0
 */
export function migrateLegacyRootConfig(targetFolder: Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TargetFolder = DEFAULT_WORKER_FOLDER): Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Returns {
  assertValidWorkerFolderName(targetFolder);

  const targetPath: Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TargetPath = Bootstrap.getConfigSubdirPath(APP_NAME, targetFolder);
  const takenEntries: Cli_Commands_ConfigIo_MigrateLegacyRootConfig_TakenEntries = pairedConfigEntries.filter((entry) => hasDirectoryEntry(join(targetPath, entry)) === true);

  if (takenEntries.length === 0) {
    const migration: Cli_Commands_ConfigIo_MigrateLegacyRootConfig_Migration = Bootstrap.migrateRootConfigToSubdir(APP_NAME, targetFolder, [...legacyRootConfigEntries]);

    if (existsSync(migration['targetPath']) === true) {
      makeWorkerFolderPrivate(migration['targetPath']);
    }

    return {
      ...migration,
      takenEntries,
    };
  }

  const rootDir: Cli_Commands_ConfigIo_MigrateLegacyRootConfig_RootDir = dirname(targetPath);

  return {
    targetPath,
    moved: [],
    skipped: legacyRootConfigEntries.filter((entry) => existsSync(join(rootDir, entry)) === true),
    missing: legacyRootConfigEntries.filter((entry) => existsSync(join(rootDir, entry)) === false),
    takenEntries,
  };
}

/**
 * Config IO - Get Migrate Skipped Message.
 *
 * The warning after a migration that skipped files. When the target already had a
 * config.json or .env, it names the files left at the root and why.
 *
 * @param {Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Result} result - Result.
 *
 * @returns {Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Returns}
 *
 * @since 1.1.0
 */
export function getMigrateSkippedMessage(result: Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Result): Cli_Commands_ConfigIo_GetMigrateSkippedMessage_Returns {
  if (result['takenEntries'].length === 0) {
    return `Skipped existing entries in "${result['targetPath']}": ${result['skipped'].join(', ')}.`;
  }

  const leftNames: Cli_Commands_ConfigIo_GetMigrateSkippedMessage_LeftNames = (result['skipped'].length > 1) ? `${result['skipped'].slice(0, -1).join(', ')} and ${result['skipped'][result['skipped'].length - 1] ?? ''}` : (result['skipped'][0] ?? '');

  return `Left ${leftNames} in "${dirname(result['targetPath'])}" because "${result['targetPath']}" already has a ${result['takenEntries'].join(' and a ')}.`;
}

/**
 * Config IO - Rename Worker Folder.
 *
 * Validates both slugs and atomically renames an existing named XDG worker
 * folder without overwriting existing destinations or following symlinks.
 *
 * @param {Cli_Commands_ConfigIo_RenameWorkerFolder_OldName} oldName - Old name.
 * @param {Cli_Commands_ConfigIo_RenameWorkerFolder_NewName} newName - New name.
 *
 * @returns {Cli_Commands_ConfigIo_RenameWorkerFolder_Returns}
 *
 * @since 1.1.0
 */
export function renameWorkerFolder(
  oldName: Cli_Commands_ConfigIo_RenameWorkerFolder_OldName,
  newName: Cli_Commands_ConfigIo_RenameWorkerFolder_NewName,
): Cli_Commands_ConfigIo_RenameWorkerFolder_Returns {
  assertValidWorkerFolderName(oldName);

  assertValidWorkerFolderName(newName);

  return Bootstrap.renameConfigSubdir(APP_NAME, oldName, newName);
}

/**
 * Config IO - Delete Worker Folder.
 *
 * Validates the folder slug and deletes an existing named XDG worker folder
 * and its nested files cleanly without following external symlinks.
 *
 * @param {Cli_Commands_ConfigIo_DeleteWorkerFolder_FolderName} folderName - Folder name.
 *
 * @returns {Cli_Commands_ConfigIo_DeleteWorkerFolder_Returns}
 *
 * @since 1.1.0
 */
export function deleteWorkerFolder(folderName: Cli_Commands_ConfigIo_DeleteWorkerFolder_FolderName): Cli_Commands_ConfigIo_DeleteWorkerFolder_Returns {
  assertValidWorkerFolderName(folderName);

  Bootstrap.deleteConfigSubdir(APP_NAME, folderName);

  return;
}

/**
 * Config IO - Get Delete Worker Folder Prompt.
 *
 * Builds the delete confirmation, which says the folder's .env secrets go too
 * and that the deployed Worker stays.
 *
 * @param {Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_FolderName} folderName - Folder name.
 * @param {Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_InUse}      inUse      - In use.
 *
 * @returns {Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_Returns}
 *
 * @since 1.1.0
 */
export function getDeleteWorkerFolderPrompt(
  folderName: Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_FolderName,
  inUse: Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_InUse,
): Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_Returns {
  const inUseNote: Cli_Commands_ConfigIo_GetDeleteWorkerFolderPrompt_InUseNote = (inUse === true) ? ' (currently in use)' : '';

  return [
    `Delete worker folder "${folderName}"${inUseNote}?`,
    'Its .env file goes too, with the Cloudflare API token, COOKIEGATE_ADMIN_TOKEN and any other secrets in it.',
    'The deployed Worker stays on Cloudflare.',
  ].join(' ');
}

/**
 * Config IO - Get Worker Folder Name.
 *
 * Returns the worker folder name when config.json sits in a named folder right
 * under the XDG cookiegate folder, or undefined for any other location.
 *
 * @param {Cli_Commands_ConfigIo_GetWorkerFolderName_ConfigPath} configPath - Config path.
 *
 * @returns {Cli_Commands_ConfigIo_GetWorkerFolderName_Returns}
 *
 * @since 1.1.0
 */
export function getWorkerFolderName(configPath: Cli_Commands_ConfigIo_GetWorkerFolderName_ConfigPath): Cli_Commands_ConfigIo_GetWorkerFolderName_Returns {
  let configRoot: Cli_Commands_ConfigIo_GetWorkerFolderName_ConfigRoot = '';

  try {
    configRoot = dirname(Bootstrap.getConfigSubdirPath(APP_NAME, DEFAULT_WORKER_FOLDER));
  } catch {
    return undefined;
  }

  const folderDir: Cli_Commands_ConfigIo_GetWorkerFolderName_FolderDir = dirname(resolve(configPath));
  const folderName: Cli_Commands_ConfigIo_GetWorkerFolderName_FolderName = basename(folderDir);

  if (dirname(folderDir) !== resolve(configRoot) || Bootstrap.isValidConfigSubdirName(folderName) === false) {
    return undefined;
  }

  return folderName;
}

/**
 * Config IO - Find Active Config Dir.
 *
 * Returns the folder whose config.json commands use when no --worker or --config
 * is given, searching the working directory, project root, and worker folders
 * without creating anything.
 *
 * @returns {Cli_Commands_ConfigIo_FindActiveConfigDir_Returns}
 *
 * @since 1.1.0
 */
export function findActiveConfigDir(): Cli_Commands_ConfigIo_FindActiveConfigDir_Returns {
  return Bootstrap.resolveFileDir(APP_NAME, CONFIG_FILE_NAME, [
    'cwd',
    'project-root',
    'config-dir',
    'config-subdirs',
  ]);
}

/**
 * Config IO - Is Env Value Tail.
 *
 * Whether the text after a closing quote is empty or a "#" comment, the only
 * tails Nova's Bootstrap.loadEnv accepts.
 *
 * @param {Cli_Commands_ConfigIo_IsEnvValueTail_Tail} tail - Tail.
 *
 * @returns {Cli_Commands_ConfigIo_IsEnvValueTail_Returns}
 *
 * @since 1.1.0
 */
function isEnvValueTail(tail: Cli_Commands_ConfigIo_IsEnvValueTail_Tail): Cli_Commands_ConfigIo_IsEnvValueTail_Returns {
  const trimmedTail: Cli_Commands_ConfigIo_IsEnvValueTail_TrimmedTail = tail.trim();

  return trimmedTail === '' || trimmedTail.startsWith('#') === true;
}

/**
 * Config IO - Parse Env Value.
 *
 * Parses a raw .env value exactly like Nova's Bootstrap.loadEnv: quoted values may hold "#"
 * and end in a "# comment", an unquoted value is kept as written, and a bad or unclosed
 * quote returns undefined, so the value read always equals the value loaded.
 *
 * @param {Cli_Commands_ConfigIo_ParseEnvValue_RawValue} rawValue - Raw value.
 *
 * @returns {Cli_Commands_ConfigIo_ParseEnvValue_Returns}
 *
 * @since 1.1.0
 */
function parseEnvValue(rawValue: Cli_Commands_ConfigIo_ParseEnvValue_RawValue): Cli_Commands_ConfigIo_ParseEnvValue_Returns {
  const trimmedValue: Cli_Commands_ConfigIo_ParseEnvValue_TrimmedValue = rawValue.trim();

  if (trimmedValue.startsWith('\'') === true) {
    const closingIndex: Cli_Commands_ConfigIo_ParseEnvValue_ClosingIndex = trimmedValue.indexOf('\'', 1);

    if (closingIndex < 0 || isEnvValueTail(trimmedValue.slice(closingIndex + 1)) === false) {
      return undefined;
    }

    return trimmedValue.slice(1, closingIndex);
  }

  if (trimmedValue.startsWith('"') === false) {
    return trimmedValue;
  }

  let result: Cli_Commands_ConfigIo_ParseEnvValue_Result = '';
  let escaped: Cli_Commands_ConfigIo_ParseEnvValue_Escaped = false;
  let position: Cli_Commands_ConfigIo_ParseEnvValue_Position = 1;

  for (const character of trimmedValue.slice(1)) {
    position += character.length;

    if (escaped === true) {
      result += (character === '\\' || character === '"') ? character : `\\${character}`;
      escaped = false;

      continue;
    }

    if (character === '\\') {
      escaped = true;

      continue;
    }

    if (character === '"') {
      return (isEnvValueTail(trimmedValue.slice(position)) === true) ? result : undefined;
    }

    result += character;
  }

  return undefined;
}

/**
 * Config IO - Read Env File Value.
 *
 * Reads a key from one .env file the way Nova's Bootstrap.loadEnv would: only a whole
 * "KEY=" line counts ("export KEY=" doesn't), the first accepted line wins, and an empty
 * value counts as unset. Lines are trimmed, so CRLF files read the same as LF.
 *
 * @param {Cli_Commands_ConfigIo_ReadEnvFileValue_EnvPath} envPath - Env path.
 * @param {Cli_Commands_ConfigIo_ReadEnvFileValue_Key}     key     - Key.
 *
 * @returns {Cli_Commands_ConfigIo_ReadEnvFileValue_Returns}
 *
 * @since 1.1.0
 */
function readEnvFileValue(
  envPath: Cli_Commands_ConfigIo_ReadEnvFileValue_EnvPath,
  key: Cli_Commands_ConfigIo_ReadEnvFileValue_Key,
): Cli_Commands_ConfigIo_ReadEnvFileValue_Returns {
  if (existsSync(envPath) === false) {
    return undefined;
  }

  const content: Cli_Commands_ConfigIo_ReadEnvFileValue_Content = readFileSync(envPath, 'utf-8');
  const lines: Cli_Commands_ConfigIo_ReadEnvFileValue_Lines = content.split('\n');
  const prefix: Cli_Commands_ConfigIo_ReadEnvFileValue_Prefix = `${key}=`;

  for (const line of lines) {
    const trimmedLine: Cli_Commands_ConfigIo_ReadEnvFileValue_Trimmed = line.trim();

    if (trimmedLine.startsWith(prefix) === false) {
      continue;
    }

    const parsed: Cli_Commands_ConfigIo_ReadEnvFileValue_Parsed = parseEnvValue(trimmedLine.slice(prefix.length));

    if (parsed !== undefined) {
      return (parsed !== '') ? parsed : undefined;
    }
  }

  return undefined;
}

/**
 * Config IO - Scan Env File Node Keys.
 *
 * Lists the NODE_* keys a .env sets on a whole "KEY=" line, in file order, so a key is
 * reported even when its value matches the shell and loading it changes nothing.
 *
 * @param {Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_EnvPath} envPath - Env path.
 *
 * @returns {Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_Returns}
 *
 * @since 1.1.0
 */
function scanEnvFileNodeKeys(envPath: Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_EnvPath): Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_Returns {
  const nodeKeys: Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_NodeKeys = [];

  if (existsSync(envPath) === false) {
    return nodeKeys;
  }

  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const trimmedLine: Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_Trimmed = line.trim();
    const envKey: Cli_Commands_ConfigIo_ScanEnvFileNodeKeys_EnvKey = trimmedLine.slice(0, trimmedLine.indexOf('='));

    if (
      envKey.startsWith('NODE_') === true
      && envKey.includes(' ') === false
      && nodeKeys.includes(envKey) === false
    ) {
      nodeKeys.push(envKey);
    }
  }

  return nodeKeys;
}

/**
 * Config IO - Warned Shared Root Keys.
 *
 * Key and path pairs already reported by warnAboutSharedRootKey in this
 * process, so a command that reads the same key several times warns once.
 *
 * @since 1.1.0
 */
const warnedSharedRootKeys: Cli_Commands_ConfigIo_WarnedSharedRootKeys = new Set();

/**
 * Config IO - Warn About Shared Root Key.
 *
 * Writes one line to stderr when a key missing from the active .env is still in the
 * shared root .env, which is no longer read for a worker, so the user can move it.
 * Only the paths are printed, never the value.
 *
 * @param {Cli_Commands_ConfigIo_WarnAboutSharedRootKey_EnvFilePath} envFilePath - Env file path.
 * @param {Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Key}         key         - Key.
 *
 * @returns {Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Returns}
 *
 * @since 1.1.0
 */
function warnAboutSharedRootKey(
  envFilePath: Cli_Commands_ConfigIo_WarnAboutSharedRootKey_EnvFilePath,
  key: Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Key,
): Cli_Commands_ConfigIo_WarnAboutSharedRootKey_Returns {
  let sharedEnvPath: Cli_Commands_ConfigIo_WarnAboutSharedRootKey_SharedEnvPath = '';

  try {
    sharedEnvPath = join(dirname(Bootstrap.getConfigSubdirPath(APP_NAME, DEFAULT_WORKER_FOLDER)), '.env');
  } catch {
    return;
  }

  const warningKey: Cli_Commands_ConfigIo_WarnAboutSharedRootKey_WarningKey = `${envFilePath}\0${key}`;

  if (
    resolve(sharedEnvPath) === resolve(envFilePath)
    || warnedSharedRootKeys.has(warningKey) === true
    || readEnvFileValue(sharedEnvPath, key) === undefined
  ) {
    return;
  }

  warnedSharedRootKeys.add(warningKey);

  // stderr keeps command output (such as CSV exports) clean for scripts.
  process.stderr.write(`${key} is in "${sharedEnvPath}", which isn't read for this Worker anymore. Move it into "${envFilePath}".\n`);

  return;
}

/**
 * Config IO - Read Env Value.
 *
 * Resolves a key from the .env beside the active config.json, then the shell,
 * so that .env wins and a shell variable is used only when it lacks the key.
 * Without a config dir, no .env is read and only the shell counts.
 *
 * @param {Cli_Commands_ConfigIo_ReadEnvValue_Key}       key         - Key.
 * @param {Cli_Commands_ConfigIo_ReadEnvValue_ConfigDir} [configDir] - Config dir.
 *
 * @returns {Cli_Commands_ConfigIo_ReadEnvValue_Returns}
 *
 * @since 1.0.0
 */
export function readEnvValue(
  key: Cli_Commands_ConfigIo_ReadEnvValue_Key,
  configDir?: Cli_Commands_ConfigIo_ReadEnvValue_ConfigDir,
): Cli_Commands_ConfigIo_ReadEnvValue_Returns {
  if (configDir !== undefined) {
    const envFilePath: Cli_Commands_ConfigIo_ReadEnvValue_EnvFilePath = join(resolve(configDir), '.env');
    const fileValue: Cli_Commands_ConfigIo_ReadEnvValue_FileValue = readEnvFileValue(envFilePath, key);

    if (fileValue !== undefined) {
      return fileValue;
    }

    warnAboutSharedRootKey(envFilePath, key);
  }

  const processValue: Cli_Commands_ConfigIo_ReadEnvValue_ProcessValue = process.env[key];

  return (processValue !== undefined && processValue.trim() !== '') ? processValue.trim() : undefined;
}

/**
 * Config IO - Is Own Temporary File Name.
 *
 * Whether a file name is one of our own temp files, so nothing else in the
 * folder is ever swept.
 *
 * @param {Cli_Commands_ConfigIo_IsOwnTemporaryFileName_FileName} fileName - File name.
 *
 * @returns {Cli_Commands_ConfigIo_IsOwnTemporaryFileName_Returns}
 *
 * @since 1.1.0
 */
function isOwnTemporaryFileName(fileName: Cli_Commands_ConfigIo_IsOwnTemporaryFileName_FileName): Cli_Commands_ConfigIo_IsOwnTemporaryFileName_Returns {
  return PATTERN_OWN_TEMPORARY_FILE.test(fileName);
}

/**
 * Config IO - Stale Temporary File Age.
 *
 * How old, in milliseconds, a leftover temp file must be before it is swept, so a
 * write still in progress in another CookieGate process is never removed.
 *
 * @since 1.1.0
 */
const staleTemporaryFileAge: Cli_Commands_ConfigIo_StaleTemporaryFileAge = 60 * 1000;

/**
 * Config IO - Sweep Stale Temporary Files.
 *
 * Removes temp files left in a folder by earlier interrupted secret writes. Only
 * names matching our own temp pattern and older than a minute are removed.
 *
 * @param {Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_FolderDir} folderDir - Folder dir.
 *
 * @returns {Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_Returns}
 *
 * @since 1.1.0
 */
function sweepStaleTemporaryFiles(folderDir: Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_FolderDir): Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_Returns {
  const cutoff: Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_Cutoff = Date.now() - staleTemporaryFileAge;

  for (const entryName of readdirSync(folderDir)) {
    if (isOwnTemporaryFileName(entryName) === false) {
      continue;
    }

    const entryPath: Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_EntryPath = join(folderDir, entryName);

    try {
      // lstat never follows a symlink, so only a regular file of our own is removed.
      const entryStats: Cli_Commands_ConfigIo_SweepStaleTemporaryFiles_EntryStats = lstatSync(entryPath);

      if (entryStats.isFile() === true && entryStats.mtimeMs < cutoff) {
        rmSync(entryPath, { force: true });
      }
    } catch {
      // Another process removed or renamed it first.
    }
  }

  return;
}

/**
 * Config IO - Write Secret File Sync.
 *
 * Writes content to a new temporary file beside the target with 0600 mode and
 * renames it over the target, so a looser existing file never holds the new
 * secret content and the target is never half-written.
 *
 * @param {Cli_Commands_ConfigIo_WriteSecretFileSync_TargetPath} targetPath - Target path.
 * @param {Cli_Commands_ConfigIo_WriteSecretFileSync_Content}    content    - Content.
 *
 * @returns {Cli_Commands_ConfigIo_WriteSecretFileSync_Returns}
 *
 * @since 1.1.0
 */
export function writeSecretFileSync(
  targetPath: Cli_Commands_ConfigIo_WriteSecretFileSync_TargetPath,
  content: Cli_Commands_ConfigIo_WriteSecretFileSync_Content,
): Cli_Commands_ConfigIo_WriteSecretFileSync_Returns {
  mkdirSync(dirname(targetPath), { recursive: true });

  sweepStaleTemporaryFiles(dirname(targetPath));

  const temporaryPath: Cli_Commands_ConfigIo_WriteSecretFileSync_TemporaryPath = join(dirname(targetPath), `.${basename(targetPath)}.${randomBytes(6).toString('hex')}.tmp`);

  try {
    writeFileSync(temporaryPath, content, {
      encoding: 'utf-8',
      flag: 'wx',
      mode: Number.parseInt('600', 8),
    });
    chmodSync(temporaryPath, Number.parseInt('600', 8));
    renameSync(temporaryPath, targetPath);
  } catch (error) {
    rmSync(temporaryPath, { force: true });

    throw error;
  }

  return;
}

/**
 * Config IO - Loaded Env Entries.
 *
 * Tracks environment keys populated from worker .env files alongside their
 * prior values so switching worker folders restores the shell environment.
 *
 * @since 1.1.0
 */
const loadedEnvEntries: Cli_Commands_ConfigIo_LoadedEnvEntries = new Map();

/**
 * Config IO - Load Env For Config.
 *
 * Resets environment keys loaded for a previous worker when they still hold the
 * loaded value, then loads only the .env beside the active config.json, so no
 * other folder's or shared .env values reach the selected worker.
 *
 * @param {Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir} configDir - Config dir.
 *
 * @returns {Cli_Commands_ConfigIo_LoadEnvForConfig_Returns}
 *
 * @since 1.0.0
 */
export function loadEnvForConfig(configDir: Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir): Cli_Commands_ConfigIo_LoadEnvForConfig_Returns {
  for (const loadedEnvPair of loadedEnvEntries) {
    const loadedKey: Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedKey = loadedEnvPair[0];
    const loadedEntry: Cli_Commands_ConfigIo_LoadEnvForConfig_LoadedEntry = loadedEnvPair[1];

    if (process.env[loadedKey] === loadedEntry['loadedValue']) {
      if (loadedEntry['originalValue'] === undefined) {
        Reflect.deleteProperty(process.env, loadedKey);
      } else {
        Reflect.set(process.env, loadedKey, loadedEntry['originalValue']);
      }
    }
  }

  loadedEnvEntries.clear();

  const envDir: Cli_Commands_ConfigIo_LoadEnvForConfig_EnvDir = resolve(configDir);
  const envFilePath: Cli_Commands_ConfigIo_LoadEnvForConfig_EnvFilePath = join(envDir, '.env');
  const beforeEnv: Cli_Commands_ConfigIo_LoadEnvForConfig_BeforeEnv = { ...process.env };

  // The pre-scan catches a NODE_* key whose value matches the shell; the before/after check catches the rest.
  const blockedKeys: Cli_Commands_ConfigIo_LoadEnvForConfig_BlockedKeys = scanEnvFileNodeKeys(envFilePath);

  try {
    Bootstrap.loadEnv(envDir);
  } finally {
    for (const envPair of Object.entries(process.env)) {
      const envKey: Cli_Commands_ConfigIo_LoadEnvForConfig_EnvKey = envPair[0];
      const envValue: Cli_Commands_ConfigIo_LoadEnvForConfig_EnvValue = envPair[1];

      if (beforeEnv[envKey] === envValue) {
        continue;
      }

      // Keep NODE_OPTIONS and other NODE_* keys from a worker .env out of the CLI's own process.env.
      if (envKey.startsWith('NODE_') === true) {
        if (beforeEnv[envKey] === undefined) {
          Reflect.deleteProperty(process.env, envKey);
        } else {
          Reflect.set(process.env, envKey, beforeEnv[envKey]);
        }

        if (blockedKeys.includes(envKey) === false) {
          blockedKeys.push(envKey);
        }

        continue;
      }

      loadedEnvEntries.set(envKey, {
        originalValue: beforeEnv[envKey],
        loadedValue: envValue,
      });
    }
  }

  for (const blockedKey of blockedKeys) {
    // Only the key and path are printed, never the value.
    process.stderr.write(`Skipped ${blockedKey} in "${envFilePath}". The CLI doesn't load NODE_* keys from a worker .env.\n`);
  }

  return;
}

/**
 * Config IO - Resolve Active Config Path.
 *
 * Resolves the target config.json path from an explicit path, a named XDG
 * worker folder, or Bootstrap discovery, seeding from config.sample.json on
 * first run when no config exists yet.
 *
 * @param {Cli_Commands_ConfigIo_ResolveActiveConfigPath_ExplicitPath} [explicitPath] - Explicit path.
 * @param {Cli_Commands_ConfigIo_ResolveActiveConfigPath_WorkerFolder} [workerFolder] - Worker folder.
 *
 * @returns {Cli_Commands_ConfigIo_ResolveActiveConfigPath_Returns}
 *
 * @since 1.0.0
 */
export function resolveActiveConfigPath(
  explicitPath?: Cli_Commands_ConfigIo_ResolveActiveConfigPath_ExplicitPath,
  workerFolder?: Cli_Commands_ConfigIo_ResolveActiveConfigPath_WorkerFolder,
): Cli_Commands_ConfigIo_ResolveActiveConfigPath_Returns {
  if (explicitPath !== undefined && explicitPath.trim() !== '') {
    return resolve(explicitPath);
  }

  if (workerFolder !== undefined && workerFolder.trim() !== '') {
    if (Bootstrap.isValidConfigSubdirName(workerFolder) === false) {
      throw new Error(`Invalid worker folder name "${workerFolder}". ${workerFolderNameRule}`);
    }

    const folderDir: Cli_Commands_ConfigIo_ResolveActiveConfigPath_FolderDir = Bootstrap.getConfigSubdirPath(APP_NAME, workerFolder);

    return join(folderDir, CONFIG_FILE_NAME);
  }

  const discoveredDir: Cli_Commands_ConfigIo_ResolveActiveConfigPath_DiscoveredDir = findActiveConfigDir();

  if (discoveredDir !== undefined) {
    return join(discoveredDir, CONFIG_FILE_NAME);
  }

  const defaultDir: Cli_Commands_ConfigIo_ResolveActiveConfigPath_DefaultDir = Bootstrap.getConfigSubdir(APP_NAME, DEFAULT_WORKER_FOLDER);

  makeWorkerFolderPrivate(defaultDir);

  const configPath: Cli_Commands_ConfigIo_ResolveActiveConfigPath_ConfigPath = join(defaultDir, CONFIG_FILE_NAME);
  const samplePath: Cli_Commands_ConfigIo_ResolveActiveConfigPath_SamplePath = getConfigSamplePath();

  if (existsSync(configPath) === false) {
    const sampleContent: Cli_Commands_ConfigIo_ResolveActiveConfigPath_SampleContent = readFileSync(samplePath, 'utf-8');

    writeSecretFileSync(configPath, sampleContent);
  }

  return configPath;
}

/**
 * Config IO - Mask Notice.
 *
 * One-line notice printed when a loaded config still has the removed banner
 * "mask" setting, which is ignored because the backdrop follows "dismissible".
 *
 * @since 1.1.0
 */
const MASK_NOTICE: Cli_Commands_ConfigIo_MaskNotice = 'The "mask" setting is no longer used and was ignored. The dimmed backdrop now follows "dismissible". You can remove "mask" from config.json.';

/**
 * Config IO - Parse Loaded Config.
 *
 * Drops the removed banner "mask" key from config read from disk, prints one
 * notice per load when any banner had it, and strictly validates the rest.
 * The file on disk is left unchanged.
 *
 * @param {Cli_Commands_ConfigIo_ParseLoadedConfig_Input} input - Input.
 *
 * @returns {Cli_Commands_ConfigIo_ParseLoadedConfig_Returns}
 *
 * @since 1.1.0
 */
export function parseLoadedConfig(input: Cli_Commands_ConfigIo_ParseLoadedConfig_Input): Cli_Commands_ConfigIo_ParseLoadedConfig_Returns {
  const stripped: Cli_Commands_ConfigIo_ParseLoadedConfig_Stripped = stripLegacyBannerKeys(input);

  if (stripped['removedMask'] === true) {
    Logger.warn(MASK_NOTICE);
  }

  return parseConfig(stripped['config']);
}

/**
 * Config IO - Load Config Sync.
 *
 * Reads and strictly validates a CookieGate config.json file synchronously,
 * ignoring the removed banner "mask" setting with a one-line notice.
 * Throws a filesystem or Zod validation error when the file is unreadable or invalid.
 *
 * @param {Cli_Commands_ConfigIo_LoadConfigSync_ConfigPath} configPath - Config path.
 *
 * @returns {Cli_Commands_ConfigIo_LoadConfigSync_Returns}
 *
 * @since 1.0.0
 */
export function loadConfigSync(configPath: Cli_Commands_ConfigIo_LoadConfigSync_ConfigPath): Cli_Commands_ConfigIo_LoadConfigSync_Returns {
  const rawContent: Cli_Commands_ConfigIo_LoadConfigSync_RawContent = readFileSync(resolve(configPath), 'utf-8');
  const parsed: Cli_Commands_ConfigIo_LoadConfigSync_Parsed = JSON.parse(rawContent);

  return parseLoadedConfig(parsed);
}

/**
 * Config IO - Save Config Sync.
 *
 * Validates, normalizes key ordering, and atomically writes a CookieGate
 * config.json file with 0600 permissions so only the current user can read it.
 *
 * @param {Cli_Commands_ConfigIo_SaveConfigSync_ConfigPath} configPath - Config path.
 * @param {Cli_Commands_ConfigIo_SaveConfigSync_Config}     config     - Config.
 *
 * @returns {Cli_Commands_ConfigIo_SaveConfigSync_Returns}
 *
 * @since 1.0.0
 */
export function saveConfigSync(
  configPath: Cli_Commands_ConfigIo_SaveConfigSync_ConfigPath,
  config: Cli_Commands_ConfigIo_SaveConfigSync_Config,
): Cli_Commands_ConfigIo_SaveConfigSync_Returns {
  const validated: Cli_Commands_ConfigIo_SaveConfigSync_Validated = parseConfig(config);
  const normalized: Cli_Commands_ConfigIo_SaveConfigSync_Normalized = {
    settings: validated['settings'],
    banners: validated['banners'],
  };
  const resolvedPath: Cli_Commands_ConfigIo_SaveConfigSync_ConfigPath = resolve(configPath);

  writeSecretFileSync(resolvedPath, `${JSON.stringify(normalized, null, 2)}\n`);

  return normalized;
}
