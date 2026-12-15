/**
 * Wrangler Test.
 *
 * @since 1.1.0
 */
export type Lib_WranglerTest_OptionalString = string | undefined;
export type Lib_WranglerTest_String = string;
export type Lib_WranglerTest_ChildProcessModule = typeof import('node:child_process');
export type Lib_WranglerTest_SpawnSyncMock = import('vitest').MockedFunction<typeof import('node:child_process').spawnSync>;
