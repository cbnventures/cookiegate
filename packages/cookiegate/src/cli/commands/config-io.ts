import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { Bootstrap } from '@cbnventures/nova/toolkit';

import { APP_NAME, CONFIG_FILE_NAME } from '../../lib/item.js';
import { getConfigSamplePath } from '../../lib/package-runtime.js';
import { createDefaultConfig, isValidWorkerName, parseConfig } from '../../lib/schema.js';

import type {
  Cli_Commands_ConfigIo_CreateWorkerFolder_ConfigPath,
  Cli_Commands_ConfigIo_CreateWorkerFolder_FolderDir,
  Cli_Commands_ConfigIo_CreateWorkerFolder_FolderName,
  Cli_Commands_ConfigIo_CreateWorkerFolder_Returns,
  Cli_Commands_ConfigIo_CreateWorkerFolder_StarterConfig,
  Cli_Commands_ConfigIo_DiscoverConfigDirs_Returns,
  Cli_Commands_ConfigIo_IsValidWorkerFolder_Name,
  Cli_Commands_ConfigIo_IsValidWorkerFolder_Returns,
  Cli_Commands_ConfigIo_ListWorkerFolders_Returns,
  Cli_Commands_ConfigIo_ListWorkerFolders_Root,
  Cli_Commands_ConfigIo_LoadConfigSync_ConfigPath,
  Cli_Commands_ConfigIo_LoadConfigSync_Parsed,
  Cli_Commands_ConfigIo_LoadConfigSync_RawContent,
  Cli_Commands_ConfigIo_LoadConfigSync_Returns,
  Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir,
  Cli_Commands_ConfigIo_LoadEnvForConfig_EnvDirs,
  Cli_Commands_ConfigIo_LoadEnvForConfig_Returns,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_ConfigPath,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_DefaultDir,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_DiscoveredDir,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_ExplicitPath,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_FolderDir,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_Returns,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_SamplePath,
  Cli_Commands_ConfigIo_ResolveActiveConfigPath_WorkerFolder,
  Cli_Commands_ConfigIo_ResolveEnvDirForConfig_ConfigDir,
  Cli_Commands_ConfigIo_ResolveEnvDirForConfig_Returns,
  Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_ConfigDir,
  Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_Returns,
  Cli_Commands_ConfigIo_SaveConfigSync_Config,
  Cli_Commands_ConfigIo_SaveConfigSync_ConfigPath,
  Cli_Commands_ConfigIo_SaveConfigSync_Normalized,
  Cli_Commands_ConfigIo_SaveConfigSync_Returns,
  Cli_Commands_ConfigIo_SaveConfigSync_Validated,
} from '../../types/cli/commands/config-io.d.ts';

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
  ]).concat(listWorkerFolders());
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
  const root: Cli_Commands_ConfigIo_ListWorkerFolders_Root = Bootstrap.getConfigDir(APP_NAME);

  if (existsSync(root) === false) {
    return [];
  }

  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() === true && isValidWorkerFolder(entry.name) === true)
    .map((entry) => join(root, entry.name))
    .filter((directory) => existsSync(join(directory, CONFIG_FILE_NAME)) === true)
    .sort();
}

/**
 * Config IO - Is Valid Worker Folder.
 *
 * Restricts named folders to worker slugs beginning with a letter or digit.
 * This keeps selection and creation within the application directory.
 *
 * @param {Cli_Commands_ConfigIo_IsValidWorkerFolder_Name} name - Name.
 *
 * @returns {Cli_Commands_ConfigIo_IsValidWorkerFolder_Returns}
 *
 * @since 1.0.0
 */
export function isValidWorkerFolder(name: Cli_Commands_ConfigIo_IsValidWorkerFolder_Name): Cli_Commands_ConfigIo_IsValidWorkerFolder_Returns {
  return isValidWorkerName(name) === true && name.startsWith('_') === false;
}

/**
 * Config IO - Create Worker Folder.
 *
 * Validates a worker folder slug, creates the named XDG
 * subdirectory, and writes a starter config.json with matching worker_name.
 *
 * @param {Cli_Commands_ConfigIo_CreateWorkerFolder_FolderName} folderName - Folder name.
 *
 * @returns {Cli_Commands_ConfigIo_CreateWorkerFolder_Returns}
 *
 * @since 1.0.0
 */
export function createWorkerFolder(folderName: Cli_Commands_ConfigIo_CreateWorkerFolder_FolderName): Cli_Commands_ConfigIo_CreateWorkerFolder_Returns {
  if (isValidWorkerFolder(folderName) === false) {
    throw new Error(`Invalid worker folder name "${folderName}". Use lowercase letters, digits, hyphens, or underscores starting with a letter or digit.`);
  }

  const folderDir: Cli_Commands_ConfigIo_CreateWorkerFolder_FolderDir = join(Bootstrap.getConfigDir(APP_NAME), folderName);
  const configPath: Cli_Commands_ConfigIo_CreateWorkerFolder_ConfigPath = join(folderDir, CONFIG_FILE_NAME);

  if (existsSync(configPath) === true) {
    throw new Error(`Worker folder "${folderName}" already has a config.json at ${configPath}.`);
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
 * Config IO - Resolve Env Dir For Config.
 *
 * Resolves the active .env directory for a selected config folder so per-folder
 * .env overrides take priority before falling back to shared locations.
 *
 * @param {Cli_Commands_ConfigIo_ResolveEnvDirForConfig_ConfigDir} configDir - Config dir.
 *
 * @returns {Cli_Commands_ConfigIo_ResolveEnvDirForConfig_Returns}
 *
 * @since 1.0.0
 */
export function resolveEnvDirForConfig(configDir: Cli_Commands_ConfigIo_ResolveEnvDirForConfig_ConfigDir): Cli_Commands_ConfigIo_ResolveEnvDirForConfig_Returns {
  return Bootstrap.resolveFileDir(APP_NAME, '.env', [
    configDir,
    'cwd',
    'project-root',
    'config-dir',
  ]);
}

/**
 * Config IO - Resolve Env Dirs For Config.
 *
 * Resolves all .env directories in priority order so per-folder .env overrides
 * take precedence while shared root .env files still supply fallback keys.
 *
 * @param {Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_ConfigDir} configDir - Config dir.
 *
 * @returns {Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_Returns}
 *
 * @since 1.0.0
 */
export function resolveEnvDirsForConfig(configDir: Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_ConfigDir): Cli_Commands_ConfigIo_ResolveEnvDirsForConfig_Returns {
  return Bootstrap.resolveFileDirs(APP_NAME, '.env', [
    configDir,
    'cwd',
    'project-root',
    'config-dir',
  ]);
}

/**
 * Config IO - Load Env For Config.
 *
 * Finds and loads every .env file in priority order so per-folder overrides
 * win while shared root .env files continue supplying fallback variables.
 *
 * @param {Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir} configDir - Config dir.
 *
 * @returns {Cli_Commands_ConfigIo_LoadEnvForConfig_Returns}
 *
 * @since 1.0.0
 */
export function loadEnvForConfig(configDir: Cli_Commands_ConfigIo_LoadEnvForConfig_ConfigDir): Cli_Commands_ConfigIo_LoadEnvForConfig_Returns {
  const envDirs: Cli_Commands_ConfigIo_LoadEnvForConfig_EnvDirs = resolveEnvDirsForConfig(configDir);

  for (const envDir of envDirs) {
    Bootstrap.loadEnv(envDir);
  }

  return envDirs[0];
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
    if (isValidWorkerFolder(workerFolder) === false) {
      throw new Error(`Invalid worker folder name "${workerFolder}". Use lowercase letters, digits, hyphens, or underscores starting with a letter or digit.`);
    }

    const folderDir: Cli_Commands_ConfigIo_ResolveActiveConfigPath_FolderDir = join(Bootstrap.getConfigDir(APP_NAME), workerFolder);

    return join(folderDir, CONFIG_FILE_NAME);
  }

  const discoveredDir: Cli_Commands_ConfigIo_ResolveActiveConfigPath_DiscoveredDir = discoverConfigDirs().at(0);

  if (discoveredDir !== undefined) {
    return join(discoveredDir, CONFIG_FILE_NAME);
  }

  const defaultDir: Cli_Commands_ConfigIo_ResolveActiveConfigPath_DefaultDir = Bootstrap.getConfigDir(APP_NAME);
  const configPath: Cli_Commands_ConfigIo_ResolveActiveConfigPath_ConfigPath = join(defaultDir, CONFIG_FILE_NAME);
  const samplePath: Cli_Commands_ConfigIo_ResolveActiveConfigPath_SamplePath = getConfigSamplePath();

  if (existsSync(configPath) === false) {
    mkdirSync(dirname(configPath), { recursive: true });
    copyFileSync(samplePath, configPath);
  }

  return configPath;
}

/**
 * Config IO - Load Config Sync.
 *
 * Reads and strictly validates a CookieGate config.json file synchronously.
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

  return parseConfig(parsed);
}

/**
 * Config IO - Save Config Sync.
 *
 * Validates, normalizes key ordering, and writes a CookieGate config.json file
 * synchronously so CLI commands and generation share one consistent layout.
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

  mkdirSync(dirname(resolvedPath), { recursive: true });
  writeFileSync(resolvedPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf-8');

  return normalized;
}
