#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Logger } from '@cbnventures/nova/toolkit';
import { Command } from 'commander';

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
  runLogsSummary,
  runSettingsEdit,
  runSettingsShow,
  runSnippet,
  runValidate,
} from './commands.js';
import {
  createWorkerFolder,
  discoverConfigDirs,
  listWorkerFolders,
  loadEnvForConfig,
  resolveActiveConfigPath,
} from './commands/config-io.js';
import { deploy } from './commands/deploy.js';
import { generateWranglerToml, getWranglerTomlPath } from './commands/generate.js';
import { interactiveMenu } from './menu/interactive.js';

import type {
  Cli_Index_Boolean,
  Cli_Index_Command,
  Cli_Index_Number,
  Cli_Index_OptionalString,
  Cli_Index_OptionsRecord,
  Cli_Index_Program,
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
 * Index - Resolve Command Config.
 *
 * Resolves the active config.json path from --config, --worker, or Bootstrap
 * discovery and loads the matching per-folder or shared root .env file.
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
    .option('--endpoint <url>', 'Live CookieGate Worker HTTPS URL (defaults to settings.base_domain)')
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

        Logger.info(`Created worker folder "${name}" at ${configPath}.`);
      } catch (error) {
        Logger.error(`Unable to create worker folder: ${formatError(error)}`);
        process.exitCode = 1;
      }

      return;
    });

  program
    .command('init')
    .description('Write a starter multi-banner config.json file')
    .option('-o, --output <path>', 'Output path for config.json')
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
    .option('--terms-url <url>', 'Optional HTTPS terms URL')
    .option('--policy-version <version>', 'Policy version string')
    .option('--origin <origin>', 'Allowed origin (repeatable)', collectValue, [] as Cli_Index_StringList)
    .option('--default-mode <mode>', 'Default mode (opt-in or opt-out)')
    .option('--mask', 'Dim the site behind the banner')
    .option('--no-mask', 'Skip dimming when dismissible')
    .option('--dismissible', 'Allow closing without a decision')
    .option('--no-dismissible', 'Require a choice and dim the site')
    .option('--show-location', 'Display coarse country and region codes')
    .option('--no-show-location', 'Hide location')
    .option('--reject-all <mode>', 'Reject all display (always, as-required)')
    .option('--opt-out-default-on', 'Start optional tags on for eligible opt-out visits')
    .option('--no-opt-out-default-on', 'Start optional tags off until chosen')
    .option('--honor-gpc', 'Honor Global Privacy Control (GPC)')
    .option('--no-honor-gpc', 'Do not honor Global Privacy Control (GPC)')
    .option('--design <design>', 'Banner design (minimal-bar, floating-card, frosted-glass, docs-native)')
    .option('--position <position>', 'Banner position (bottom-bar, bottom-left, bottom-right)')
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
    .option('--terms-url <url>', 'Optional HTTPS terms URL')
    .option('--policy-version <version>', 'Policy version string')
    .option('--default-mode <mode>', 'Default mode (opt-in or opt-out)')
    .option('--mask', 'Dim the site behind the banner')
    .option('--no-mask', 'Skip dimming when dismissible')
    .option('--dismissible', 'Allow closing without a decision')
    .option('--no-dismissible', 'Require a choice and dim the site')
    .option('--show-location', 'Display coarse country and region codes')
    .option('--no-show-location', 'Hide location')
    .option('--reject-all <mode>', 'Reject all display (always, as-required)')
    .option('--opt-out-default-on', 'Start optional tags on for eligible opt-out visits')
    .option('--no-opt-out-default-on', 'Start optional tags off until chosen')
    .option('--honor-gpc', 'Honor Global Privacy Control (GPC)')
    .option('--no-honor-gpc', 'Do not honor Global Privacy Control (GPC)')
    .option('--design <design>', 'Banner design (minimal-bar, floating-card, frosted-glass, docs-native)')
    .option('--position <position>', 'Banner position (bottom-bar, bottom-left, bottom-right)')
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
    .description('Print worker_name, base_domain, log_retention_days, and max_records')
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
    .option('--base-domain <domain>', 'Set settings.base_domain')
    .option('--log-retention-days <days>', 'Set settings.log_retention_days', parseInteger)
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
    .option('--endpoint <url>', 'Deployed CookieGate Worker HTTPS URL (defaults to settings.base_domain)')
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
