#!/usr/bin/env node
import { existsSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Bootstrap, Logger } from '@cbnventures/nova/toolkit';
import { Command, InvalidArgumentError } from 'commander';
import prompts from 'prompts';

import { APP_NAME, DEFAULT_WORKER_FOLDER } from '../lib/item.js';
import { getPackageVersion } from '../lib/package-runtime.js';
import {
  formatError,
  runBannerAdd,
  runBannerEdit,
  runBannerList,
  runBannerRemove,
  runInit,
  runLogsExport,
  runLogsList,
  runLogsShown,
  runLogsSummary,
  runSettingsEdit,
  runSettingsShow,
  runSnippet,
  runValidate,
} from './commands.js';
import {
  assertValidWorkerFolderName,
  createWorkerFolder,
  deleteWorkerFolder,
  discoverConfigDirs,
  findActiveConfigDir,
  getDeleteWorkerFolderPrompt,
  getMigrateSkippedMessage,
  listWorkerFolders,
  loadEnvForConfig,
  migrateLegacyRootConfig,
  renameWorkerFolder,
  resolveActiveConfigPath,
} from './commands/config-io.js';
import { deploy } from './commands/deploy.js';
import { generateWranglerToml, getWranglerTomlPath } from './commands/generate.js';
import { interactiveMenu } from './menu/interactive.js';

import type {
  Cli_Index_Boolean,
  Cli_Index_CancelState,
  Cli_Index_Command,
  Cli_Index_MigrateResult,
  Cli_Index_Number,
  Cli_Index_OptionalString,
  Cli_Index_OptionsRecord,
  Cli_Index_Program,
  Cli_Index_PromptResult,
  Cli_Index_RejectAllMode,
  Cli_Index_RejectAllPlacement,
  Cli_Index_String,
  Cli_Index_StringList,
  Cli_Index_VoidPromise,
} from '../types/cli/index.d.ts';

/**
 * Index - Collect Value.
 *
 * Appends repeatable CLI option values into an ordered string array for Commander.
 * Keeps repeatable flags like --origin and --add-origin strictly typed.
 *
 * @param {Cli_Index_String}     value    - Value.
 * @param {Cli_Index_StringList} previous - Previous.
 *
 * @returns {Cli_Index_StringList}
 *
 * @since 1.0.0
 */
function collectValue(value: Cli_Index_String, previous: Cli_Index_StringList): Cli_Index_StringList {
  return [
    ...previous,
    value,
  ];
}

/**
 * Index - Parse Integer.
 *
 * Converts numeric CLI flag strings into base-10 integers for retention and
 * record limit settings.
 *
 * @param {Cli_Index_String} value - Value.
 *
 * @returns {Cli_Index_Number}
 *
 * @since 1.0.0
 */
function parseInteger(value: Cli_Index_String): Cli_Index_Number {
  return Number.parseInt(value, 10);
}

/**
 * Index - Parse Reject All Mode.
 *
 * Accepts only the older single-string reject_all values for the --reject-all
 * shorthand, so a typo such as "never" stops instead of saving the preset.
 *
 * @param {Cli_Index_String} value - Value.
 *
 * @returns {Cli_Index_RejectAllMode}
 *
 * @since 1.2.0
 */
function parseRejectAllMode(value: Cli_Index_String): Cli_Index_RejectAllMode {
  if (
    value === 'always'
    || value === 'as-required'
    || value === 'preferences-only'
  ) {
    return value;
  }

  throw new InvalidArgumentError('Use always, as-required, or preferences-only.');
}

/**
 * Index - Parse Reject All Placement.
 *
 * Accepts only the three placements a reject_all layer understands, so a
 * typo stops the command instead of saving a value the banner ignores.
 *
 * @param {Cli_Index_String} value - Value.
 *
 * @returns {Cli_Index_RejectAllPlacement}
 *
 * @since 1.2.0
 */
function parseRejectAllPlacement(value: Cli_Index_String): Cli_Index_RejectAllPlacement {
  if (
    value === 'always'
    || value === 'as-required'
    || value === 'never'
  ) {
    return value;
  }

  throw new InvalidArgumentError('Use always, as-required, or never.');
}

/**
 * Index - Resolve Command Config.
 *
 * Resolves the active config.json path from --config, --worker, or Bootstrap
 * discovery and loads only the .env in the same folder as that config.json.
 *
 * @param {Cli_Index_OptionsRecord} options - Options.
 *
 * @returns {Cli_Index_String}
 *
 * @since 1.0.0
 */
function resolveCommandConfig(options: Cli_Index_OptionsRecord): Cli_Index_String {
  const explicitConfig: Cli_Index_OptionalString = (typeof options['config'] === 'string') ? options['config'] : undefined;
  const workerFolder: Cli_Index_OptionalString = (typeof options['worker'] === 'string') ? options['worker'] : undefined;
  const configPath: Cli_Index_String = resolveActiveConfigPath(explicitConfig, workerFolder);

  loadEnvForConfig(dirname(resolve(configPath)));

  return configPath;
}

/**
 * Index - Attach Log Filter Options.
 *
 * Registers shared source and filter flags across all logs subcommands so
 * summary, list, and export accept identical arguments.
 *
 * @param {Cli_Index_Command} command - Command.
 *
 * @returns {Cli_Index_Command}
 *
 * @since 1.0.0
 */
function attachLogFilterOptions(command: Cli_Index_Command): Cli_Index_Command {
  return command
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .option('--file <path>', 'Local consent logs JSON file')
    .option('--endpoint <url>', 'Live CookieGate Worker HTTPS URL (defaults to settings.base_domain, else the last workers.dev deploy)')
    .option('--token <token>', 'Admin Bearer token (or set COOKIEGATE_ADMIN_TOKEN)')
    .option('--banner-id <id>', 'Filter by banner ID')
    .option('--from <date>', 'Filter from date (YYYY-MM-DD or ISO-8601)')
    .option('--to <date>', 'Filter to date (YYYY-MM-DD or ISO-8601)')
    .option('--method <method>', 'Filter by method (accept-all, reject-all, custom, default)')
    .option('--reason <reason>', 'Filter by reason (region, gpc, new-choice-added, asked-again, not-all-accepted)')
    .option('--tag <key>', 'Filter by tag key')
    .option('--state <state>', 'Filter tag state (on or off)')
    .option('--country <code>', 'Filter by country or country-region (e.g. US or US-CA)')
    .option('--id <prefix>', 'Filter by consent_id prefix');
}

/**
 * Index - Create Program.
 *
 * Builds the top-level Commander program for both "cookiegate" and "cg" with
 * multi-worker folder management, generation, deployment, and domain commands.
 *
 * @returns {Cli_Index_Program}
 *
 * @since 1.0.0
 */
export function createProgram(): Cli_Index_Program {
  const program: Cli_Index_Program = new Command();

  program
    .name('cookiegate')
    .alias('cg')
    .description('Self-hosted Cloudflare Workers cookie and consent banner CLI')
    .version(getPackageVersion());

  const workerCommand: Cli_Index_Command = program
    .command('worker')
    .description('Manage named XDG worker folders');

  workerCommand
    .command('list')
    .description('List named XDG worker folders containing config.json')
    .action(() => {
      const folders: Cli_Index_StringList = listWorkerFolders();

      if (folders.length === 0) {
        Logger.info('No named worker folders found. Run "npx cookiegate worker create <name>" to create one.');

        return;
      }

      for (const folder of folders) {
        process.stdout.write(`${folder}\n`);
      }

      return;
    });

  workerCommand
    .command('create <name>')
    .description('Create a new named XDG worker folder with a starter config.json')
    .action((name: Cli_Index_String) => {
      try {
        const configPath: Cli_Index_String = createWorkerFolder(name);

        Logger.info(`Created worker folder "${name}" at "${configPath}".`);
      } catch (error) {
        Logger.error(`Unable to create worker folder: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  workerCommand
    .command('migrate [target]')
    .description(`Migrate legacy root config files into a named XDG worker folder (default: "${DEFAULT_WORKER_FOLDER}")`)
    .action((target?: Cli_Index_OptionalString) => {
      try {
        const targetFolder: Cli_Index_String = (target !== undefined && target.trim() !== '') ? target.trim() : DEFAULT_WORKER_FOLDER;
        const result: Cli_Index_MigrateResult = migrateLegacyRootConfig(targetFolder);

        if (result['moved'].length > 0) {
          Logger.info(`Migrated ${result['moved'].join(', ')} into "${result['targetPath']}".`);
        }

        if (result['skipped'].length > 0) {
          Logger.warn(getMigrateSkippedMessage(result));
        }

        if (result['moved'].length === 0 && result['skipped'].length === 0) {
          Logger.info('No legacy root config files found to migrate.');
        }
      } catch (error) {
        Logger.error(`Unable to migrate legacy root config: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  workerCommand
    .command('rename <old> <new>')
    .description('Rename an existing named XDG worker folder')
    .action((oldName: Cli_Index_String, newName: Cli_Index_String) => {
      try {
        const newDir: Cli_Index_String = renameWorkerFolder(oldName, newName);

        Logger.info(`Renamed worker folder "${oldName}" to "${newName}" at "${newDir}".`);
      } catch (error) {
        Logger.error(`Unable to rename worker folder: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  workerCommand
    .command('delete <name>')
    .description('Delete an existing named XDG worker folder')
    .option('-y, --yes', 'Skip confirmation prompt')
    .action(async (name: Cli_Index_String, options: Cli_Index_OptionsRecord) => {
      try {
        assertValidWorkerFolderName(name);

        const targetDir: Cli_Index_String = Bootstrap.getConfigSubdirPath(APP_NAME, name);

        if (existsSync(targetDir) === false) {
          throw new Error(`Worker folder "${name}" does not exist.`);
        }

        const confirmed: Cli_Index_Boolean = options['yes'] === true;

        if (confirmed === false) {
          if (process.stdin.isTTY !== true) {
            throw new Error(`Refusing to delete worker folder "${name}" without "--yes" in non-interactive mode.`);
          }

          const activeDir: Cli_Index_OptionalString = findActiveConfigDir();
          const inUse: Cli_Index_Boolean = activeDir !== undefined && resolve(activeDir) === resolve(targetDir);
          const cancelState: Cli_Index_CancelState = { cancelled: false };
          const answer: Cli_Index_PromptResult = await prompts({
            type: 'confirm',
            name: 'confirmed',
            message: getDeleteWorkerFolderPrompt(name, inUse),
            initial: false,
          }, {
            onCancel: () => {
              Reflect.set(cancelState, 'cancelled', true);

              return false;
            },
          });

          if (cancelState['cancelled'] === true || answer['confirmed'] !== true) {
            Logger.warn('Deletion cancelled.');

            return;
          }
        }

        deleteWorkerFolder(name);

        Logger.info(`Deleted worker folder "${name}".`);
      } catch (error) {
        Logger.error(`Unable to delete worker folder: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  program
    .command('init')
    .description('Write a starter multi-banner config.json file')
    .option('-o, --output <path>', 'Output path for config.json')
    .option('-p, --preset <preset>', 'Privacy preset (strict, balanced, permissive, custom)')
    .option('-y, --yes', 'Skip interactive prompts and use the selected preset defaults', false)
    .option('-f, --force', 'Overwrite an existing config file', false)
    .action(async (options) => {
      await runInit(options);

      return;
    });

  program
    .command('validate')
    .description('Validate config.json against the strict schema')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .action(async (options) => {
      try {
        const configPath: Cli_Index_String = resolveCommandConfig(options);

        await runValidate({ config: configPath });
      } catch (error) {
        Logger.error(`Unable to validate config: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  program
    .command('generate')
    .description('Generate wrangler.toml and bundled Worker config beside config.json')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .action((options) => {
      try {
        const configPath: Cli_Index_String = resolveCommandConfig(options);
        const tomlPath: Cli_Index_String = getWranglerTomlPath(configPath);

        generateWranglerToml(configPath, tomlPath);

        Logger.info(`Generated "wrangler.toml" at "${tomlPath}".`);
      } catch (error) {
        Logger.error(`Unable to generate wrangler.toml: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  program
    .command('deploy')
    .description('Provision Cloudflare resources, generate config, and deploy the Worker')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .action(async (options) => {
      try {
        const configPath: Cli_Index_String = resolveCommandConfig(options);

        await deploy(configPath, false);
      } catch (error) {
        Logger.error(`Deploy failed: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  const bannerCommand: Cli_Index_Command = program
    .command('banner')
    .description('Manage hosted banners in config.json');

  bannerCommand
    .command('list')
    .description('List configured banners')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .action(async (options) => {
      const configPath: Cli_Index_String = resolveCommandConfig(options);

      await runBannerList({ config: configPath });

      return;
    });

  bannerCommand
    .command('add')
    .description('Add a new hosted banner')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .requiredOption('--id <id>', 'Unique banner ID slug')
    .requiredOption('--name <name>', 'Banner display name')
    .requiredOption('--entity-name <name>', 'Entity name')
    .option('--privacy-url <url>', 'External HTTPS privacy policy URL')
    .option('--embedded-policy-title <title>', 'Embedded privacy policy title')
    .option('--embedded-policy-updated <date>', 'Last update (YYYY-MM-DD)')
    .option('--embedded-policy-body <body>', 'Embedded privacy policy body')
    .option('--policy-version <version>', 'Policy version string')
    .option('--origin <origin>', 'Allowed origin (repeatable)', collectValue, [] as Cli_Index_StringList)
    .option('--preset <preset>', 'Privacy preset (strict, balanced, permissive, custom)')
    .option('--default-mode <mode>', 'Default mode (opt-in or opt-out)')
    .option('--unknown-region-mode <mode>', 'Fallback when location is unknown (opt-in or opt-out)')
    .option('--dismissible', 'Allow closing without a decision')
    .option('--no-dismissible', 'Require a choice with a blocking backdrop')
    .option('--show-location', 'Display coarse country and region codes')
    .option('--no-show-location', 'Hide location')
    .option('--log-banner-shown', 'Count banner views from visitors not asked to opt in, so "logs shown" can compare them with choices')
    .option('--no-log-banner-shown', 'Stop counting banner views')
    .option('--log-banner-shown-path', 'Store the page path with each banner view')
    .option('--no-log-banner-shown-path', 'Store banner views without a page path')
    .option('--consent-max-age-days <days>', 'Days a saved choice stays valid before the banner asks again', parseInteger)
    .option('--reject-all <mode>', 'Shorthand for both Reject all placements (always, as-required, preferences-only)', parseRejectAllMode)
    .option('--reject-all-first-screen <placement>', 'Reject all on the first screen (always, as-required, never)', parseRejectAllPlacement)
    .option('--reject-all-preferences <placement>', 'Reject all inside Preferences (always, as-required, never)', parseRejectAllPlacement)
    .option('--reject-all-regions <codes>', 'Comma-separated opt-in regions where as-required shows Reject all')
    .option('--opt-out-default-on', 'Start optional tags on for eligible opt-out visits')
    .option('--no-opt-out-default-on', 'Start optional tags off until chosen')
    .option('--honor-gpc', 'Honor Global Privacy Control (GPC)')
    .option('--no-honor-gpc', 'Do not honor Global Privacy Control (GPC)')
    .option('--honor-gpc-regions <codes>', 'Comma-separated regions where GPC is honored when honor_gpc is off')
    .option('--theme <theme>', 'Default theme (auto, light, dark)')
    .option('--design <design>', 'Banner design (minimal-bar, floating-card, frosted-glass, docs-native)')
    .option('--position <position>', 'Banner position (bottom-bar, bottom-left, bottom-right, center)')
    .option('--tags <keys>', 'Comma-separated optional tracking tag keys')
    .action(async (options) => {
      const configPath: Cli_Index_String = resolveCommandConfig(options);

      await runBannerAdd({
        ...options,
        config: configPath,
      });

      return;
    });

  bannerCommand
    .command('edit')
    .description('Edit an existing hosted banner')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .requiredOption('--id <id>', 'Target banner ID')
    .option('--name <name>', 'Banner display name')
    .option('--entity-name <name>', 'Entity name')
    .option('--privacy-url <url>', 'External HTTPS privacy policy URL')
    .option('--embedded-policy-title <title>', 'Embedded privacy policy title')
    .option('--embedded-policy-updated <date>', 'Last update (YYYY-MM-DD)')
    .option('--embedded-policy-body <body>', 'Embedded privacy policy body')
    .option('--policy-version <version>', 'Policy version string')
    .option('--preset <preset>', 'Privacy preset (strict, balanced, permissive, custom)')
    .option('--default-mode <mode>', 'Default mode (opt-in or opt-out)')
    .option('--unknown-region-mode <mode>', 'Fallback when location is unknown (opt-in or opt-out)')
    .option('--dismissible', 'Allow closing without a decision')
    .option('--no-dismissible', 'Require a choice with a blocking backdrop')
    .option('--show-location', 'Display coarse country and region codes')
    .option('--no-show-location', 'Hide location')
    .option('--log-banner-shown', 'Count banner views from visitors not asked to opt in, so "logs shown" can compare them with choices')
    .option('--no-log-banner-shown', 'Stop counting banner views')
    .option('--log-banner-shown-path', 'Store the page path with each banner view')
    .option('--no-log-banner-shown-path', 'Store banner views without a page path')
    .option('--consent-max-age-days <days>', 'Days a saved choice stays valid before the banner asks again', parseInteger)
    .option('--reject-all <mode>', 'Shorthand for both Reject all placements (always, as-required, preferences-only)', parseRejectAllMode)
    .option('--reject-all-first-screen <placement>', 'Reject all on the first screen (always, as-required, never)', parseRejectAllPlacement)
    .option('--reject-all-preferences <placement>', 'Reject all inside Preferences (always, as-required, never)', parseRejectAllPlacement)
    .option('--reject-all-regions <codes>', 'Comma-separated opt-in regions where as-required shows Reject all (pass "" to clear)')
    .option('--opt-out-default-on', 'Start optional tags on for eligible opt-out visits')
    .option('--no-opt-out-default-on', 'Start optional tags off until chosen')
    .option('--honor-gpc', 'Honor Global Privacy Control (GPC)')
    .option('--no-honor-gpc', 'Do not honor Global Privacy Control (GPC)')
    .option('--honor-gpc-regions <codes>', 'Comma-separated regions where GPC is honored when honor_gpc is off (pass "" to clear)')
    .option('--theme <theme>', 'Default theme (auto, light, dark)')
    .option('--design <design>', 'Banner design (minimal-bar, floating-card, frosted-glass, docs-native)')
    .option('--position <position>', 'Banner position (bottom-bar, bottom-left, bottom-right, center)')
    .option('--tags <keys>', 'Comma-separated optional tracking tag keys')
    .option('--add-origin <origin>', 'Add an allowed origin', collectValue, [] as Cli_Index_StringList)
    .option('--remove-origin <origin>', 'Remove an allowed origin', collectValue, [] as Cli_Index_StringList)
    .action(async (options) => {
      const configPath: Cli_Index_String = resolveCommandConfig(options);

      await runBannerEdit({
        ...options,
        config: configPath,
      });

      return;
    });

  bannerCommand
    .command('remove')
    .description('Remove a hosted banner by ID')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .requiredOption('--id <id>', 'Target banner ID')
    .action(async (options) => {
      const configPath: Cli_Index_String = resolveCommandConfig(options);

      await runBannerRemove({
        ...options,
        config: configPath,
      });

      return;
    });

  const settingsCommand: Cli_Index_Command = program
    .command('settings')
    .description('Inspect or update CookieGate settings');

  settingsCommand
    .command('show')
    .description('Print worker_name, base_domain, log_retention_days, banner_shown_retention_days, and max_records')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .action(async (options) => {
      const configPath: Cli_Index_String = resolveCommandConfig(options);

      await runSettingsShow({ config: configPath });

      return;
    });

  settingsCommand
    .command('edit')
    .description('Edit CookieGate settings')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .option('--worker-name <name>', 'Set settings.worker_name')
    .option('--base-domain <domain>', 'Set settings.base_domain (pass "" to clear it and deploy to workers.dev)')
    .option('--log-retention-days <days>', 'Set settings.log_retention_days', parseInteger)
    .option('--banner-shown-retention-days <days>', 'Set settings.banner_shown_retention_days (max 395)', parseInteger)
    .option('--max-records <count>', 'Set settings.max_records', parseInteger)
    .action(async (options) => {
      const configPath: Cli_Index_String = resolveCommandConfig(options);

      await runSettingsEdit({
        ...options,
        config: configPath,
      });

      return;
    });

  program
    .command('snippet')
    .description('Print the multi-banner embed tag and host consent subscription')
    .requiredOption('--banner-id <id>', 'Target banner ID')
    .option('--endpoint <url>', 'Live CookieGate Worker HTTPS URL (defaults to settings.base_domain, else the last workers.dev deploy)')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .action(async (options) => {
      const configPath: Cli_Index_String = resolveCommandConfig(options);

      await runSnippet({
        ...options,
        config: configPath,
      });

      return;
    });

  const logsCommand: Cli_Index_Command = program
    .command('logs')
    .description('Inspect, filter, and export privacy-safe consent logs');

  attachLogFilterOptions(
    logsCommand
      .command('summary')
      .description('Show 30-day consent log summary stats'),
  ).action(async (options) => {
    const configPath: Cli_Index_OptionalString = (options['file'] === undefined) ? resolveCommandConfig(options) : undefined;

    await runLogsSummary({
      ...options,
      config: configPath,
    });

    return;
  });

  attachLogFilterOptions(
    logsCommand
      .command('list')
      .description('Render filtered consent records as a table'),
  ).action(async (options) => {
    const configPath: Cli_Index_OptionalString = (options['file'] === undefined) ? resolveCommandConfig(options) : undefined;

    await runLogsList({
      ...options,
      config: configPath,
    });

    return;
  });

  logsCommand
    .command('shown')
    .description('Show banner views, choices, and views with no choice by week')
    .option('-c, --config <path>', 'Path to config.json')
    .option('-w, --worker <name>', 'Named XDG worker folder')
    .option('--file <path>', 'Local JSON file with { events: [...], records: [...] }')
    .option('--endpoint <url>', 'Live CookieGate Worker HTTPS URL (defaults to settings.base_domain, else the last workers.dev deploy)')
    .option('--token <token>', 'Admin Bearer token (or set COOKIEGATE_ADMIN_TOKEN)')
    .option('--banner-id <id>', 'Filter by banner ID')
    .option('--from <date>', 'Filter from date (YYYY-MM-DD or ISO-8601)')
    .option('--to <date>', 'Filter to date (YYYY-MM-DD or ISO-8601)')
    .action(async (options) => {
      const configPath: Cli_Index_OptionalString = (options['file'] === undefined) ? resolveCommandConfig(options) : undefined;

      await runLogsShown({
        ...options,
        config: configPath,
      });

      return;
    });

  attachLogFilterOptions(
    logsCommand
      .command('export')
      .description('Export filtered consent records as formula-safe CSV')
      .option('-o, --output <path>', 'CSV output file path'),
  ).action(async (options) => {
    const configPath: Cli_Index_OptionalString = (options['file'] === undefined) ? resolveCommandConfig(options) : undefined;

    await runLogsExport({
      ...options,
      config: configPath,
    });

    return;
  });

  return program;
}

/**
 * Index - Main.
 *
 * Launches the interactive menu when invoked with no arguments, or dispatches
 * the requested CLI subcommand through Commander.
 *
 * @param {Cli_Index_StringList} [argv] - Argv.
 *
 * @returns {Cli_Index_VoidPromise}
 *
 * @since 1.0.0
 */
export async function main(argv: Cli_Index_StringList = process.argv): Cli_Index_VoidPromise {
  if (argv.length <= 2) {
    resolveActiveConfigPath();

    const configDirs: Cli_Index_StringList = discoverConfigDirs();

    await interactiveMenu({ configDirs });

    return;
  }

  const program: Cli_Index_Program = createProgram();

  await program.parseAsync(argv);

  return;
}

/**
 * Index - Is Direct Execution.
 *
 * Compares symlink-resolved real paths for import.meta.url and process.argv[1]
 * so main() runs reliably through npm bin symlinks (cookiegate and cg).
 *
 * @returns {Cli_Index_Boolean}
 *
 * @since 1.0.0
 */
function isDirectExecution(): Cli_Index_Boolean {
  if (process.argv[1] === undefined) {
    return false;
  }

  try {
    const moduleRealPath: Cli_Index_String = realpathSync(fileURLToPath(import.meta.url));
    const entryRealPath: Cli_Index_String = realpathSync(resolve(process.argv[1]));

    return moduleRealPath === entryRealPath;
  } catch {
    return fileURLToPath(import.meta.url) === resolve(process.argv[1]);
  }
}

if (isDirectExecution() === true) {
  main().catch((error) => {
    Logger.error(formatError(error));
    process.exitCode = 1;

    return;
  });
}
