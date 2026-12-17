import type { Command } from 'commander';

import type { Shared_RejectAllMode, Shared_RejectAllPlacement } from '../shared.d.ts';

/**
 * Index.
 *
 * @since 1.0.0
 */
export type Cli_Index_Program = Command;
export type Cli_Index_String = string;
export type Cli_Index_Boolean = boolean;
export type Cli_Index_CancelState = {
  cancelled: boolean;
};
export type Cli_Index_MigrateResult = {
  targetPath: string;
  moved: string[];
  skipped: string[];
  missing: string[];
  takenEntries: string[];
};
export type Cli_Index_OptionalString = string | undefined;
export type Cli_Index_PromptResult = Record<string, unknown>;
export type Cli_Index_StringList = string[];
export type Cli_Index_Number = number;
export type Cli_Index_VoidPromise = Promise<void>;
export type Cli_Index_Void = void;
export type Cli_Index_Command = Command;
export type Cli_Index_Unknown = unknown;
export type Cli_Index_OptionsRecord = Record<string, unknown>;
export type Cli_Index_RejectAllMode = Shared_RejectAllMode;
export type Cli_Index_RejectAllPlacement = Shared_RejectAllPlacement;
