import type { PassThrough } from 'node:stream';

import type prompts from 'prompts';
import type { MockInstance } from 'vitest';

import type {
  Shared_BannerDefinition,
  Shared_CookieGateConfig,
} from '../../shared.d.ts';

/**
 * Interactive.
 *
 * @since 1.0.0
 */
export type Cli_Menu_InteractiveTest_String = string;
export type Cli_Menu_InteractiveTest_OptionalString = string | undefined;
export type Cli_Menu_InteractiveTest_StringList = string[];
export type Cli_Menu_InteractiveTest_Config = Shared_CookieGateConfig;
export type Cli_Menu_InteractiveTest_EnvSnapshot = Record<string, string | undefined>;
export type Cli_Menu_InteractiveTest_OptionalBanner = Shared_BannerDefinition | undefined;
export type Cli_Menu_InteractiveTest_LoggerSpy = MockInstance;
export type Cli_Menu_InteractiveTest_ConfigIoModule = typeof import('../../../cli/commands/config-io.js');
export type Cli_Menu_InteractiveTest_DeployModule = typeof import('../../../cli/commands/deploy.js');
export type Cli_Menu_InteractiveTest_FetchMock = MockInstance<typeof globalThis.fetch>;
export type Cli_Menu_InteractiveTest_StdoutSpy = MockInstance;
export type Cli_Menu_InteractiveTest_FetchInput = Parameters<typeof globalThis.fetch>[0];
export type Cli_Menu_InteractiveTest_PromptAnswers = (string | number | boolean)[];
export type Cli_Menu_InteractiveTest_RealPrompts = typeof prompts;
export type Cli_Menu_InteractiveTest_PromptsModule = {
  default: Cli_Menu_InteractiveTest_RealPrompts;
};
export type Cli_Menu_InteractiveTest_PromptMenu = {
  message: string;
  titles: string[];
};
export type Cli_Menu_InteractiveTest_PromptMenus = Cli_Menu_InteractiveTest_PromptMenu[];
export type Cli_Menu_InteractiveTest_OptionalPromptObject = prompts.PromptObject | undefined;
export type Cli_Menu_InteractiveTest_PassThrough = PassThrough;
export type Cli_Menu_InteractiveTest_Unknown = unknown;
export type Cli_Menu_InteractiveTest_UnknownPromise = Promise<unknown>;
