import type {
  Lib_Item_AppName,
  Lib_Item_ConfigFileName,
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
