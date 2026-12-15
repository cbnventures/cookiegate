import type { MockInstance } from 'vitest';

import type { Shared_CookieGateConfig } from '../../shared.d.ts';

/**
 * Config IO.
 *
 * @since 1.0.0
 */
export type Cli_Commands_ConfigIoTest_String = string;
export type Cli_Commands_ConfigIoTest_OptionalString = string | undefined;
export type Cli_Commands_ConfigIoTest_StringList = string[];
export type Cli_Commands_ConfigIoTest_Config = Shared_CookieGateConfig;
export type Cli_Commands_ConfigIoTest_FileMode = number;
export type Cli_Commands_ConfigIoTest_Date = Date;
export type Cli_Commands_ConfigIoTest_LoggerSpy = MockInstance;
export type Cli_Commands_ConfigIoTest_RawConfig = Record<string, unknown>;
export type Cli_Commands_ConfigIoTest_Inode = number;
export type Cli_Commands_ConfigIoTest_LoadEnvCallCount = number;
export type Cli_Commands_ConfigIoTest_LoadEnvOriginal = (envDir: string) => void;
export type Cli_Commands_ConfigIoTest_MigrateResult = {
  targetPath: string;
  moved: string[];
  skipped: string[];
  missing: string[];
  takenEntries: string[];
};
