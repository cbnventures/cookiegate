import type { Shared_CookieGateConfig } from '../../shared.d.ts';

/**
 * Deploy Test.
 *
 * @since 1.0.0
 */
export type Cli_Commands_DeployTest_String = string;
export type Cli_Commands_DeployTest_OptionalString = string | undefined;
export type Cli_Commands_DeployTest_Number = number;
export type Cli_Commands_DeployTest_Config = Shared_CookieGateConfig;
export type Cli_Commands_DeployTest_ChildProcessModule = typeof import('node:child_process');
export type Cli_Commands_DeployTest_SpawnSyncMock = import('vitest').MockedFunction<typeof import('node:child_process').spawnSync>;
export type Cli_Commands_DeployTest_Spy = ReturnType<typeof import('vitest').vi.spyOn>;
export type Cli_Commands_DeployTest_SaveWorkersDevConfig = (folderName: string) => string;
