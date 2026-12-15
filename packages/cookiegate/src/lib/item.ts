import type {
  Lib_Item_AppName,
  Lib_Item_ConfigFileName,
  Lib_Item_DefaultWorkerFolder,
  Lib_Item_LegacyRootConfigEntries,
  Lib_Item_WorkerFolderNameRule,
} from '../types/lib/item.d.ts';

/**
 * Item - App Name.
 *
 * Canonical XDG application directory name used with Nova's Bootstrap APIs
 * when discovering CookieGate configs, named worker folders, and .env files.
 *
 * @since 1.0.0
 */
export const APP_NAME: Lib_Item_AppName = 'cookiegate';

/**
 * Item - Config File Name.
 *
 * Standard gitignored configuration filename stored in the working directory,
 * XDG root config folder, or named per-worker XDG subfolders.
 *
 * @since 1.0.0
 */
export const CONFIG_FILE_NAME: Lib_Item_ConfigFileName = 'config.json';

/**
 * Item - Default Worker Folder.
 *
 * Default named XDG worker subdirectory used when seeding first-run configs
 * or migrating legacy un-namespaced root files.
 *
 * @since 1.1.0
 */
export const DEFAULT_WORKER_FOLDER: Lib_Item_DefaultWorkerFolder = 'default';

/**
 * Item - Legacy Root Config Entries.
 *
 * Root-level files and directories moved into a named worker subdirectory
 * when migrating legacy un-namespaced XDG configurations.
 *
 * @since 1.1.0
 */
export const legacyRootConfigEntries: Lib_Item_LegacyRootConfigEntries = [
  CONFIG_FILE_NAME,
  '.env',
  'wrangler.toml',
  '.wrangler',
];

/**
 * Item - Worker Folder Name Rule.
 *
 * Plain-language rule shown when a worker folder name is rejected, matching
 * the 64-character limit and Windows reserved names that Nova Bootstrap enforces.
 *
 * @since 1.1.0
 */
export const workerFolderNameRule: Lib_Item_WorkerFolderNameRule = 'Use 1 to 64 lowercase letters, digits, hyphens, or underscores, starting with a letter or digit. Windows reserved names such as "con" or "nul" aren\'t allowed.';
