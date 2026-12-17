import type {
  Command,
  Option,
} from 'commander';
import type { MockInstance } from 'vitest';

/**
 * Index Test.
 *
 * @since 1.0.0
 */
export type Cli_IndexTest_String = string;
export type Cli_IndexTest_OptionalString = string | undefined;
export type Cli_IndexTest_OptionalBoolean = boolean | undefined;
export type Cli_IndexTest_Program = Command;
export type Cli_IndexTest_OptionalProgram = Command | undefined;
export type Cli_IndexTest_ProgramList = Command[];
export type Cli_IndexTest_OptionalOption = Option | undefined;
export type Cli_IndexTest_ParseArg = NonNullable<Option['parseArg']>;
export type Cli_IndexTest_StringList = string[];
export type Cli_IndexTest_LoggerSpy = MockInstance;
export type Cli_IndexTest_ConfigIoModule = typeof import('../../cli/commands/config-io.js');
