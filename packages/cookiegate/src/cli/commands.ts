import {
  access,
  readFile,
  writeFile,
} from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { Logger } from '@cbnventures/nova/toolkit';
import prompts from 'prompts';
import { ZodError } from 'zod';

import {
  bannerShownRecordsSchema,
  bannerShownWeeksSchema,
  computeBannerShownWeekly,
  filterBannerShownRecords,
} from '../lib/banner-shown.js';
import {
  computeConsentSummary,
  consentRecordsSchema,
  exportConsentRecordsCsv,
  filterConsentRecords,
  formatHowLabel,
  formatWhereLabel,
} from '../lib/consent-log.js';
import {
  bannerPresets,
  collectBannerWarnings,
  collectConfigWarnings,
  createDefaultBanner,
  createDefaultConfig,
  defaultTags,
  findBannerById,
  isValidHttpsUrl,
  parseConfig,
  resolveRejectAll,
} from '../lib/schema.js';
import { parseLoadedConfig, readEnvValue } from './commands/config-io.js';
import { resolveDefaultEndpoint } from './commands/endpoint.js';

import type {
  Cli_Commands_Banner,
  Cli_Commands_BannerAddOptions,
  Cli_Commands_BannerEditOptions,
  Cli_Commands_BannerListOptions,
  Cli_Commands_BannerOverrides,
  Cli_Commands_BannerRemoveOptions,
  Cli_Commands_Banners,
  Cli_Commands_Boolean,
  Cli_Commands_BooleanPromise,
  Cli_Commands_CancelState,
  Cli_Commands_ChoiceValue,
  Cli_Commands_Config,
  Cli_Commands_ConfigPromise,
  Cli_Commands_DefaultMode,
  Cli_Commands_Design,
  Cli_Commands_EmbeddedPolicy,
  Cli_Commands_Filters,
  Cli_Commands_FormatRow,
  Cli_Commands_InitOptions,
  Cli_Commands_LogsOptions,
  Cli_Commands_Number,
  Cli_Commands_NumberList,
  Cli_Commands_OptionalAdminSource,
  Cli_Commands_OptionalAdminSourcePromise,
  Cli_Commands_OptionalBanner,
  Cli_Commands_OptionalBannersPromise,
  Cli_Commands_OptionalConfigPromise,
  Cli_Commands_OptionalPromptResult,
  Cli_Commands_OptionalPromptResultPromise,
  Cli_Commands_OptionalRecordsPromise,
  Cli_Commands_OptionalShownWeeksPromise,
  Cli_Commands_OptionalString,
  Cli_Commands_OptionalStringPromise,
  Cli_Commands_OptionalSummaryPromise,
  Cli_Commands_OptionalTag,
  Cli_Commands_OptionalTags,
  Cli_Commands_Position,
  Cli_Commands_Preset,
  Cli_Commands_PresetDefaults,
  Cli_Commands_PromptQuestions,
  Cli_Commands_PromptResult,
  Cli_Commands_Record,
  Cli_Commands_Records,
  Cli_Commands_RecordsPromise,
  Cli_Commands_RejectAllConfig,
  Cli_Commands_RejectAllInput,
  Cli_Commands_RejectAllOptions,
  Cli_Commands_RejectAllPlacement,
  Cli_Commands_RejectAllPlacements,
  Cli_Commands_Response,
  Cli_Commands_SettingsEditOptions,
  Cli_Commands_SettingsShowOptions,
  Cli_Commands_ShownRecords,
  Cli_Commands_ShownWeeks,
  Cli_Commands_ShownWeeksPromise,
  Cli_Commands_SnippetOptions,
  Cli_Commands_String,
  Cli_Commands_StringList,
  Cli_Commands_StringSet,
  Cli_Commands_Summary,
  Cli_Commands_TableRows,
  Cli_Commands_TagIds,
  Cli_Commands_Tags,
  Cli_Commands_Theme,
  Cli_Commands_Unknown,
  Cli_Commands_UnknownRegionMode,
  Cli_Commands_UrlSearchParams,
  Cli_Commands_ValidateOptions,
} from '../types/cli/commands.d.ts';

/**
 * Commands - Default Config Filename.
 *
 * Defines the default CookieGate configuration filename when no path is given.
 * Shared by both direct CLI subcommands and the interactive TUI.
 *
 * @since 1.0.0
 */
export const DEFAULT_CONFIG_FILENAME: Cli_Commands_String = 'config.json';

/**
 * Commands - Format Error.
 *
 * Converts Zod validation issues or generic errors into readable diagnostics.
 * Ensures terminal output clearly points users to invalid config fields.
 *
 * @param {Cli_Commands_Unknown} error - Error.
 *
 * @returns {Cli_Commands_String}
 *
 * @since 1.0.0
 */
export function formatError(error: Cli_Commands_Unknown): Cli_Commands_String {
  if (error instanceof ZodError) {
    return error.issues
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
      .join('; ');
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Unknown error.';
}

/**
 * Commands - Load Config File.
 *
 * Reads and strictly validates a CookieGate JSON configuration file from disk,
 * ignoring the removed banner "mask" setting with a one-line notice.
 * Throws a ZodError or filesystem error if the file is missing or invalid.
 *
 * @param {Cli_Commands_String} configPath - Config path.
 *
 * @returns {Cli_Commands_ConfigPromise}
 *
 * @since 1.0.0
 */
export async function loadConfigFile(configPath: Cli_Commands_String): Cli_Commands_ConfigPromise {
  const resolvedPath: Cli_Commands_String = resolve(configPath);
  const rawContent: Cli_Commands_String = await readFile(resolvedPath, 'utf8');
  const parsedJson: Cli_Commands_Unknown = JSON.parse(rawContent);

  return parseLoadedConfig(parsedJson);
}

/**
 * Commands - Parse Region List.
 *
 * Splits a comma-separated --reject-all-regions or --honor-gpc-regions value
 * into trimmed codes. An empty list tells banner edit to remove the field.
 *
 * @param {Cli_Commands_String} raw - Raw.
 *
 * @returns {Cli_Commands_StringList}
 *
 * @since 1.1.0
 */
function parseRegionList(raw: Cli_Commands_String): Cli_Commands_StringList {
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
}

/**
 * Commands - Resolve Reject All Options.
 *
 * Builds the reject_all object for banner add and edit: the --reject-all
 * shorthand (or the current value) first, then --reject-all-first-screen
 * and --reject-all-preferences on top.
 *
 * @param {Cli_Commands_RejectAllInput}   current - Current.
 * @param {Cli_Commands_Preset}           preset  - Preset.
 * @param {Cli_Commands_RejectAllOptions} options - Options.
 *
 * @returns {Cli_Commands_RejectAllConfig}
 *
 * @since 1.2.0
 */
function resolveRejectAllOptions(current: Cli_Commands_RejectAllInput, preset: Cli_Commands_Preset, options: Cli_Commands_RejectAllOptions): Cli_Commands_RejectAllConfig {
  const base: Cli_Commands_RejectAllConfig = resolveRejectAll(options['rejectAll'] ?? current, preset);

  return {
    first_screen: options['rejectAllFirstScreen'] ?? base['first_screen'],
    preferences: options['rejectAllPreferences'] ?? base['preferences'],
  };
}

/**
 * Commands - Save Config File.
 *
 * Validates and writes a CookieGate configuration file to disk with formatting.
 * Rejects invalid configs before touching the file on disk.
 *
 * @param {Cli_Commands_String} configPath - Config path.
 * @param {Cli_Commands_Config} config     - Config.
 *
 * @returns {Cli_Commands_ConfigPromise}
 *
 * @since 1.0.0
 */
export async function saveConfigFile(
  configPath: Cli_Commands_String,
  config: Cli_Commands_Config,
): Cli_Commands_ConfigPromise {
  const resolvedPath: Cli_Commands_String = resolve(configPath);
  const validated: Cli_Commands_Config = parseConfig(config);

  await writeFile(resolvedPath, `${JSON.stringify(validated, null, 2)}\n`, 'utf8');

  return validated;
}

/**
 * Commands - Build Snippet Text.
 *
 * Formats the one-line multi-banner embed tag and host-managed per-tag
 * subscription example for a specific banner ID and Worker endpoint.
 *
 * @param {Cli_Commands_String} bannerId - Banner id.
 * @param {Cli_Commands_String} endpoint - Endpoint.
 * @param {Cli_Commands_TagIds} tagIds   - Tag ids.
 *
 * @returns {Cli_Commands_String}
 *
 * @since 1.0.0
 */
export function buildSnippetText(
  bannerId: Cli_Commands_String,
  endpoint: Cli_Commands_String,
  tagIds: Cli_Commands_TagIds,
): Cli_Commands_String {
  let normalizedEndpoint: Cli_Commands_String = endpoint.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

  while (normalizedEndpoint.endsWith('/') === true) {
    normalizedEndpoint = normalizedEndpoint.slice(0, -1);
  }

  const rawTags: Cli_Commands_StringList = (Array.isArray(tagIds) === true) ? tagIds : [tagIds];
  const resolvedTags: Cli_Commands_StringList = (rawTags.length > 0) ? rawTags : defaultTags.map((tag) => tag['key']);
  const perTagLines: Cli_Commands_StringList = resolvedTags.map((tagKey) => {
    const safeKey: Cli_Commands_String = JSON.stringify(tagKey).replaceAll('<', '\\u003c');

    return `      window.setTagEnabled(${safeKey}, state.choices[${safeKey}] === true);`;
  });

  return [
    '<!-- Define setTagEnabled on your site. Start off. Stop active trackers immediately on false. A true opt_out_default_on result can precede a decision. -->',
    '<script>',
    '  window.CookieGateOptions = {',
    '    // Optional presentation overrides: theme: \'auto\', design: \'docs-native\', position: \'bottom-right\', dismissible: true, showLocation: false,',
    '    // Optional: locale: \'auto\', // \'auto\' or BCP-47 tag (for example, \'fr\', \'de\', \'ar\')',
    '    // Optional: disabledUrls: [\'/checkout\', \'/privacy\'],',
    '    // Optional: policy: { markdown: \'# Privacy Policy\', lastUpdated: \'2026-12-12\' },',
    '    // Optional: styleMode: \'extend\', stylesheets: [\'/cookiegate.css\'], customCss: \':host { --cg-accent: #2563eb; }\',',
    '    onChange: function (state) {',
    ...perTagLines,
    '    }',
    '  };',
    '</script>',
    `<script src="${normalizedEndpoint}/v1/banner.js" data-banner-id="${bannerId.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')}" referrerpolicy="no-referrer" defer></script>`,
    '<!-- For late listeners use window.CookieGate.subscribe(callback). -->',
    '',
  ].join('\n');
}

/**
 * Commands - Ask Init Prompts.
 *
 * Wraps prompts() with an onCancel handler so Ctrl+C aborts init cleanly
 * without writing a config file to disk.
 *
 * @param {Cli_Commands_PromptQuestions} questions - Questions.
 *
 * @returns {Cli_Commands_OptionalPromptResultPromise}
 *
 * @since 1.1.0
 */
async function askInitPrompts(questions: Cli_Commands_PromptQuestions): Cli_Commands_OptionalPromptResultPromise {
  const cancelState: Cli_Commands_CancelState = { cancelled: false };
  const result: Cli_Commands_PromptResult = await prompts(questions, {
    onCancel: () => {
      Reflect.set(cancelState, 'cancelled', true);

      return false;
    },
  });

  if (cancelState['cancelled'] === true) {
    return undefined;
  }

  return result;
}

/**
 * Commands - Run Init.
 *
 * Writes a generic starter config.json file to disk.
 * Preserves existing files unless the caller passes --force.
 *
 * @param {Cli_Commands_InitOptions} [options] - Options.
 *
 * @returns {Cli_Commands_BooleanPromise}
 *
 * @since 1.0.0
 */
export async function runInit(options: Cli_Commands_InitOptions = {}): Cli_Commands_BooleanPromise {
  const targetPath: Cli_Commands_String = resolve(options['output'] ?? DEFAULT_CONFIG_FILENAME);
  const force: Cli_Commands_Boolean = options['force'] === true;

  let exists: Cli_Commands_Boolean = false;

  try {
    await access(targetPath);
    exists = true;
  } catch {
    exists = false;
  }

  if (exists === true && force === false) {
    Logger.error(`Config file already exists at ${targetPath}. Pass --force to overwrite.`);
    process.exitCode = 1;

    return false;
  }

  const shouldPrompt: Cli_Commands_Boolean = options['interactive'] === true
    || (
      options['interactive'] !== false
      && options['yes'] !== true
      && options['preset'] === undefined
      && process.stdin.isTTY === true
    );

  let selectedPreset: Cli_Commands_Preset = options['preset'] ?? 'strict';

  if (options['preset'] !== undefined && Object.hasOwn(bannerPresets, options['preset']) === false) {
    Logger.error(`Invalid preset "${String(options['preset'])}". Expected strict, balanced, permissive, or custom.`);
    process.exitCode = 1;

    return false;
  }

  let bannerOverrides: Cli_Commands_BannerOverrides = {
    preset: selectedPreset,
  };

  if (shouldPrompt === true) {
    const presetAnswer: Cli_Commands_OptionalPromptResult = await askInitPrompts({
      type: 'select',
      name: 'preset',
      message: 'Choose a starter privacy preset for your banner',
      initial: 0,
      choices: [
        {
          title: 'Strict (default): Ask for consent everywhere before optional tags run (best for Clarity or ad pixels)',
          value: 'strict',
        },
        {
          title: 'Balanced: Opt-in for strict regions (EU/UK/Quebec); off until chosen elsewhere',
          value: 'balanced',
        },
        {
          title: 'Permissive: Start optional tags on outside strict regions (carries US CIPA & opt-out symmetry risks)',
          value: 'permissive',
        },
        {
          title: 'Custom: Pick every privacy setting manually',
          value: 'custom',
        },
      ],
    });

    if (presetAnswer === undefined) {
      return false;
    }

    if (typeof presetAnswer['preset'] === 'string' && Object.hasOwn(bannerPresets, presetAnswer['preset']) === true) {
      selectedPreset = presetAnswer['preset'] as Cli_Commands_Preset;
    }

    bannerOverrides = {
      preset: selectedPreset,
    };

    if (selectedPreset === 'permissive') {
      Logger.warn('Permissive starts optional tracking before a visitor chooses outside strict regions. This carries US CIPA/session-replay and opt-out symmetry risks. Use "strict" if you run Microsoft Clarity or ad pixels.');
    }

    const customizeAnswer: Cli_Commands_OptionalPromptResult = await askInitPrompts({
      type: 'confirm',
      name: 'customize',
      message: 'Customize individual privacy and display settings now?',
      initial: selectedPreset === 'custom',
    });

    if (customizeAnswer === undefined) {
      return false;
    }

    if (customizeAnswer['customize'] === true) {
      const defaults: Cli_Commands_PresetDefaults = bannerPresets[selectedPreset];
      const rejectAllPlacements: Cli_Commands_RejectAllPlacements = [
        'always',
        'as-required',
        'never',
      ];
      const customAnswers: Cli_Commands_OptionalPromptResult = await askInitPrompts([
        {
          type: 'select',
          name: 'default_mode',
          message: 'Default consent mode',
          initial: (defaults['default_mode'] === 'opt-out') ? 1 : 0,
          choices: [
            {
              title: 'Opt-in (ask before tracking everywhere)',
              value: 'opt-in',
            },
            {
              title: 'Opt-out (ask before tracking in opt-in regions)',
              value: 'opt-out',
            },
          ],
        },
        {
          type: 'select',
          name: 'unknown_region_mode',
          message: 'When visitor location is unknown',
          initial: (defaults['unknown_region_mode'] === 'opt-out') ? 1 : 0,
          choices: [
            {
              title: 'Opt-in (recommended, fail closed)',
              value: 'opt-in',
            },
            {
              title: 'Opt-out (treat unknown location as non-strict)',
              value: 'opt-out',
            },
          ],
        },
        {
          type: 'confirm',
          name: 'dismissible',
          message: 'Allow dismissing the banner without choosing? (No dims and blocks the page)',
          initial: defaults['dismissible'],
        },
        {
          type: 'select',
          name: 'reject_all_first_screen',
          message: 'Show Reject all on the first screen',
          initial: rejectAllPlacements.indexOf(defaults['reject_all']['first_screen']),
          choices: [
            {
              title: 'Always',
              value: 'always',
            },
            {
              title: 'As required (only in regions that need it)',
              value: 'as-required',
            },
            {
              title: 'Never (check local compliance rules)',
              value: 'never',
            },
          ],
        },
        {
          type: 'select',
          name: 'reject_all_preferences',
          message: 'Show Reject all inside Preferences',
          initial: rejectAllPlacements.indexOf(defaults['reject_all']['preferences']),
          choices: [
            {
              title: 'Always',
              value: 'always',
            },
            {
              title: 'As required (only in regions that need it)',
              value: 'as-required',
            },
            {
              title: 'Never (visitors switch tags off one by one)',
              value: 'never',
            },
          ],
        },
        {
          type: 'confirm',
          name: 'opt_out_default_on',
          message: 'Start optional tags on for eligible opt-out visits?',
          initial: defaults['opt_out_default_on'],
        },
        {
          type: 'confirm',
          name: 'honor_gpc',
          message: 'Honor Global Privacy Control (GPC)? (Recommended)',
          initial: defaults['honor_gpc'],
        },
        {
          type: 'select',
          name: 'theme',
          message: 'Default banner theme',
          initial: 0,
          choices: [
            {
              title: 'Auto (follow site/OS theme)',
              value: 'auto',
            },
            {
              title: 'Light',
              value: 'light',
            },
            {
              title: 'Dark',
              value: 'dark',
            },
          ],
        },
        {
          type: 'select',
          name: 'design',
          message: 'Banner design',
          initial: 3,
          choices: [
            {
              title: 'Minimal Bar',
              value: 'minimal-bar',
            },
            {
              title: 'Floating Card',
              value: 'floating-card',
            },
            {
              title: 'Frosted Glass',
              value: 'frosted-glass',
            },
            {
              title: 'Docs Native',
              value: 'docs-native',
            },
          ],
        },
        {
          type: 'select',
          name: 'position',
          message: 'Banner position',
          initial: 0,
          choices: [
            {
              title: 'Bottom right',
              value: 'bottom-right',
            },
            {
              title: 'Bottom left',
              value: 'bottom-left',
            },
            {
              title: 'Bottom bar',
              value: 'bottom-bar',
            },
            {
              title: 'Center',
              value: 'center',
            },
          ],
        },
      ]);

      if (customAnswers === undefined) {
        return false;
      }

      bannerOverrides = {
        ...bannerOverrides,
        ...((typeof customAnswers['default_mode'] === 'string') ? { default_mode: customAnswers['default_mode'] as Cli_Commands_DefaultMode } : {}),
        ...((typeof customAnswers['unknown_region_mode'] === 'string') ? { unknown_region_mode: customAnswers['unknown_region_mode'] as Cli_Commands_UnknownRegionMode } : {}),
        ...((typeof customAnswers['dismissible'] === 'boolean') ? { dismissible: customAnswers['dismissible'] } : {}),
        reject_all: {
          first_screen: (typeof customAnswers['reject_all_first_screen'] === 'string') ? customAnswers['reject_all_first_screen'] as Cli_Commands_RejectAllPlacement : defaults['reject_all']['first_screen'],
          preferences: (typeof customAnswers['reject_all_preferences'] === 'string') ? customAnswers['reject_all_preferences'] as Cli_Commands_RejectAllPlacement : defaults['reject_all']['preferences'],
        },
        ...((typeof customAnswers['opt_out_default_on'] === 'boolean') ? { opt_out_default_on: customAnswers['opt_out_default_on'] } : {}),
        ...((typeof customAnswers['honor_gpc'] === 'boolean') ? { honor_gpc: customAnswers['honor_gpc'] } : {}),
        ...((typeof customAnswers['theme'] === 'string') ? { theme: customAnswers['theme'] as Cli_Commands_Theme } : {}),
        ...((typeof customAnswers['design'] === 'string') ? { design: customAnswers['design'] as Cli_Commands_Design } : {}),
        ...((typeof customAnswers['position'] === 'string') ? { position: customAnswers['position'] as Cli_Commands_Position } : {}),
      };
    }
  }

  const starterConfig: Cli_Commands_Config = {
    ...createDefaultConfig(),
    banners: [createDefaultBanner(bannerOverrides)],
  };
  const savedConfig: Cli_Commands_Config = await saveConfigFile(targetPath, starterConfig);

  for (const banner of savedConfig['banners']) {
    for (const warning of collectBannerWarnings(banner)) {
      Logger.warn(warning);
    }
  }

  Logger.info(`Created CookieGate config at ${targetPath} (preset: ${selectedPreset}).`);

  return true;
}

/**
 * Commands - Run Validate.
 *
 * Validates a CookieGate configuration file against the strict Zod schema.
 * Sets a non-zero exit code and logs actionable errors when invalid.
 *
 * @param {Cli_Commands_ValidateOptions} [options] - Options.
 *
 * @returns {Cli_Commands_BooleanPromise}
 *
 * @since 1.0.0
 */
export async function runValidate(options: Cli_Commands_ValidateOptions = {}): Cli_Commands_BooleanPromise {
  const configPath: Cli_Commands_String = options['config'] ?? DEFAULT_CONFIG_FILENAME;

  try {
    const config: Cli_Commands_Config = await loadConfigFile(configPath);

    for (const banner of config['banners']) {
      for (const warning of collectBannerWarnings(banner)) {
        Logger.warn(warning);
      }
    }

    for (const warning of collectConfigWarnings(config)) {
      Logger.warn(warning);
    }

    Logger.info(`Valid CookieGate config "${config['settings']['worker_name']}" (${config['banners'].length} banner(s), retention ${config['settings']['log_retention_days']}d, max ${config['settings']['max_records']} records).`);

    return true;
  } catch (error) {
    Logger.error(`Invalid CookieGate config: ${formatError(error)}`);
    process.exitCode = 1;

    return false;
  }
}

/**
 * Commands - Run Banner List.
 *
 * Lists all configured banners with their ID, design, mode, and origins.
 * Returns the loaded banners array or undefined on configuration error.
 *
 * @param {Cli_Commands_BannerListOptions} [options] - Options.
 *
 * @returns {Cli_Commands_OptionalBannersPromise}
 *
 * @since 1.0.0
 */
export async function runBannerList(options: Cli_Commands_BannerListOptions = {}): Cli_Commands_OptionalBannersPromise {
  const configPath: Cli_Commands_String = options['config'] ?? DEFAULT_CONFIG_FILENAME;

  try {
    const config: Cli_Commands_Config = await loadConfigFile(configPath);

    for (const banner of config['banners']) {
      process.stdout.write(`${banner['id']} | ${banner['name']} | ${banner['design']} (${banner['position']}) | ${banner['default_mode']} | ${banner['allowed_origins'].join(', ')}\n`);
    }

    return config['banners'];
  } catch (error) {
    Logger.error(`Unable to list banners: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Banner Add.
 *
 * Adds a new hosted banner to config.json after strict validation.
 * Rejects duplicate IDs or banners missing both URL and embedded policy.
 *
 * @param {Cli_Commands_BannerAddOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalConfigPromise}
 *
 * @since 1.0.0
 */
export async function runBannerAdd(options: Cli_Commands_BannerAddOptions): Cli_Commands_OptionalConfigPromise {
  const configPath: Cli_Commands_String = options['config'] ?? DEFAULT_CONFIG_FILENAME;

  try {
    const config: Cli_Commands_Config = await loadConfigFile(configPath);
    const hasEmbeddedTitle: Cli_Commands_Boolean = options['embeddedPolicyTitle'] !== undefined && options['embeddedPolicyTitle'].trim() !== '';
    const hasEmbeddedBody: Cli_Commands_Boolean = options['embeddedPolicyBody'] !== undefined && options['embeddedPolicyBody'].trim() !== '';

    if (hasEmbeddedTitle !== hasEmbeddedBody) {
      throw new Error('Both --embedded-policy-title and --embedded-policy-body must be provided together.');
    }

    const hasEmbedded: Cli_Commands_Boolean = hasEmbeddedTitle && hasEmbeddedBody;

    if (hasEmbedded !== (options['embeddedPolicyUpdated'] !== undefined)) {
      throw new Error('Provide --embedded-policy-updated with the embedded policy.');
    }

    let privacyPolicyUrl: Cli_Commands_OptionalString = options['privacyUrl'];

    if (privacyPolicyUrl === undefined && hasEmbedded === false) {
      privacyPolicyUrl = 'https://example.com/privacy';
    }

    let resolvedTags: Cli_Commands_OptionalTags = undefined;

    if (options['tags'] !== undefined) {
      const parsedKeys: Cli_Commands_StringList = options['tags']
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '');

      resolvedTags = parsedKeys.map((key) => {
        const matchedDefault: Cli_Commands_OptionalTag = defaultTags.find((tag) => tag['key'] === key);

        return (matchedDefault !== undefined) ? { ...matchedDefault } : {
          key,
          label: key,
          description: `Optional ${key} tag.`,
        };
      });
    }

    const rejectAllRegions: Cli_Commands_StringList = parseRegionList(options['rejectAllRegions'] ?? '');
    const honorGpcRegions: Cli_Commands_StringList = parseRegionList(options['honorGpcRegions'] ?? '');
    const newBanner: Cli_Commands_Banner = createDefaultBanner({
      id: options['id'],
      name: options['name'],
      entity_name: options['entityName'],
      privacy_policy_url: privacyPolicyUrl,
      embedded_privacy_policy: (hasEmbedded === true) ? {
        title: options['embeddedPolicyTitle'] ?? 'Privacy Policy',
        last_updated: options['embeddedPolicyUpdated'],
        body: options['embeddedPolicyBody'] ?? '',
      } : undefined,
      policy_version: options['policyVersion'] ?? '2026-12-12',
      allowed_origins: (options['origin'] !== undefined && options['origin'].length > 0) ? options['origin'] : ['https://example.com'],
      ...((options['preset'] !== undefined) ? { preset: options['preset'] } : {}),
      ...((options['defaultMode'] !== undefined) ? { default_mode: options['defaultMode'] } : {}),
      ...((options['unknownRegionMode'] !== undefined) ? { unknown_region_mode: options['unknownRegionMode'] } : {}),
      ...((options['dismissible'] !== undefined) ? { dismissible: options['dismissible'] } : {}),
      ...((options['showLocation'] !== undefined) ? { show_location: options['showLocation'] } : {}),
      ...((options['logBannerShown'] !== undefined) ? { log_banner_shown: options['logBannerShown'] } : {}),
      ...((options['logBannerShownPath'] !== undefined) ? { log_banner_shown_path: options['logBannerShownPath'] } : {}),
      ...((options['consentMaxAgeDays'] !== undefined) ? { consent_max_age_days: options['consentMaxAgeDays'] } : {}),
      reject_all: resolveRejectAllOptions(undefined, options['preset'] ?? 'strict', options),
      ...((rejectAllRegions.length > 0) ? { reject_all_regions: rejectAllRegions } : {}),
      ...((options['optOutDefaultOn'] !== undefined) ? { opt_out_default_on: options['optOutDefaultOn'] } : {}),
      ...((options['honorGpc'] !== undefined) ? { honor_gpc: options['honorGpc'] } : {}),
      ...((honorGpcRegions.length > 0) ? { honor_gpc_regions: honorGpcRegions } : {}),
      ...((options['theme'] !== undefined) ? { theme: options['theme'] } : {}),
      design: options['design'] ?? 'docs-native',
      position: options['position'] ?? 'bottom-right',
      ...((resolvedTags !== undefined) ? { tags: resolvedTags } : {}),
    });
    const updated: Cli_Commands_Config = await saveConfigFile(configPath, {
      ...config,
      banners: [
        ...config['banners'],
        newBanner,
      ],
    });

    for (const warning of collectBannerWarnings(newBanner)) {
      Logger.warn(warning);
    }

    Logger.info(`Added banner "${newBanner['id']}" to ${resolve(configPath)}.`);

    return updated;
  } catch (error) {
    Logger.error(`Unable to add banner: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Banner Edit.
 *
 * Updates fields on an existing banner identified by ID and validates the
 * resulting configuration before writing back to disk.
 *
 * @param {Cli_Commands_BannerEditOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalConfigPromise}
 *
 * @since 1.0.0
 */
export async function runBannerEdit(options: Cli_Commands_BannerEditOptions): Cli_Commands_OptionalConfigPromise {
  const configPath: Cli_Commands_String = options['config'] ?? DEFAULT_CONFIG_FILENAME;

  try {
    const config: Cli_Commands_Config = await loadConfigFile(configPath);
    const existing: Cli_Commands_OptionalBanner = findBannerById(config, options['id']);

    if (existing === undefined) {
      Logger.error(`Banner "${options['id']}" not found.`);
      process.exitCode = 1;

      return undefined;
    }

    let origins: Cli_Commands_StringList = [...existing['allowed_origins']];

    if (options['addOrigin'] !== undefined) {
      for (const origin of options['addOrigin']) {
        if (origins.includes(origin) === false) {
          origins.push(origin);
        }
      }
    }

    if (options['removeOrigin'] !== undefined) {
      const removals: Cli_Commands_StringList = options['removeOrigin'];

      origins = origins.filter((origin) => removals.includes(origin) === false);
    }

    const hasEmbeddedTitle: Cli_Commands_Boolean = options['embeddedPolicyTitle'] !== undefined && options['embeddedPolicyTitle'].trim() !== '';
    const hasEmbeddedBody: Cli_Commands_Boolean = options['embeddedPolicyBody'] !== undefined && options['embeddedPolicyBody'].trim() !== '';

    let mergedEmbedded: Cli_Commands_EmbeddedPolicy = existing['embedded_privacy_policy'];

    if (
      hasEmbeddedTitle === true
      || hasEmbeddedBody === true
      || options['embeddedPolicyUpdated'] !== undefined
    ) {
      const existingTitle: Cli_Commands_OptionalString = (existing['embedded_privacy_policy'] !== undefined) ? existing['embedded_privacy_policy']['title'] : undefined;
      const existingBody: Cli_Commands_OptionalString = (existing['embedded_privacy_policy'] !== undefined) ? existing['embedded_privacy_policy']['body'] : undefined;
      const nextTitle: Cli_Commands_OptionalString = (hasEmbeddedTitle === true) ? options['embeddedPolicyTitle'] : existingTitle;
      const nextBody: Cli_Commands_OptionalString = (hasEmbeddedBody === true) ? options['embeddedPolicyBody'] : existingBody;

      if (nextTitle === undefined || nextBody === undefined) {
        throw new Error('Both --embedded-policy-title and --embedded-policy-body must be provided when creating an embedded privacy policy.');
      }

      const updatedDate: Cli_Commands_OptionalString = options['embeddedPolicyUpdated'] ?? ((mergedEmbedded === undefined) ? undefined : mergedEmbedded['last_updated']);

      if (updatedDate === undefined) {
        throw new Error('Provide --embedded-policy-updated when editing an undated policy.');
      }

      mergedEmbedded = {
        last_updated: updatedDate,
        title: nextTitle,
        body: nextBody,
      };
    }

    let updatedTags: Cli_Commands_Tags = existing['tags'];

    if (options['tags'] !== undefined) {
      const parsedKeys: Cli_Commands_StringList = options['tags']
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '');

      updatedTags = parsedKeys.map((key) => {
        const matchedTag: Cli_Commands_OptionalTag = existing['tags'].find((tag) => tag['key'] === key)
          ?? defaultTags.find((tag) => tag['key'] === key);

        return (matchedTag !== undefined) ? { ...matchedTag } : {
          key,
          label: key,
          description: `Optional ${key} tag.`,
        };
      });
    }

    let presetBase: Cli_Commands_BannerOverrides = {};

    if (options['preset'] !== undefined && options['preset'] !== existing['preset']) {
      if (Object.hasOwn(bannerPresets, options['preset']) === false) {
        throw new Error(`Invalid preset "${String(options['preset'])}". Expected strict, balanced, permissive, or custom.`);
      }

      presetBase = {
        preset: options['preset'],
        ...bannerPresets[options['preset']],
      };
    }
    const updatedBanner: Cli_Commands_Banner = {
      ...existing,
      ...presetBase,
      ...((options['name'] !== undefined) ? { name: options['name'] } : {}),
      ...((options['entityName'] !== undefined) ? { entity_name: options['entityName'] } : {}),
      ...((options['privacyUrl'] !== undefined) ? { privacy_policy_url: options['privacyUrl'] } : {}),
      ...((mergedEmbedded !== undefined) ? { embedded_privacy_policy: mergedEmbedded } : {}),
      ...((options['policyVersion'] !== undefined) ? { policy_version: options['policyVersion'] } : {}),
      ...((options['preset'] !== undefined) ? { preset: options['preset'] } : {}),
      ...((options['defaultMode'] !== undefined) ? { default_mode: options['defaultMode'] } : {}),
      ...((options['unknownRegionMode'] !== undefined) ? { unknown_region_mode: options['unknownRegionMode'] } : {}),
      ...((options['dismissible'] !== undefined) ? { dismissible: options['dismissible'] } : {}),
      ...((options['showLocation'] !== undefined) ? { show_location: options['showLocation'] } : {}),
      ...((options['logBannerShown'] !== undefined) ? { log_banner_shown: options['logBannerShown'] } : {}),
      ...((options['logBannerShownPath'] !== undefined) ? { log_banner_shown_path: options['logBannerShownPath'] } : {}),
      ...((options['consentMaxAgeDays'] !== undefined) ? { consent_max_age_days: options['consentMaxAgeDays'] } : {}),
      reject_all: resolveRejectAllOptions((options['preset'] !== undefined && options['preset'] !== existing['preset']) ? undefined : existing['reject_all'], options['preset'] ?? existing['preset'], options),
      ...((options['rejectAllRegions'] !== undefined) ? { reject_all_regions: parseRegionList(options['rejectAllRegions']) } : {}),
      ...((options['optOutDefaultOn'] !== undefined) ? { opt_out_default_on: options['optOutDefaultOn'] } : {}),
      ...((options['honorGpc'] !== undefined) ? { honor_gpc: options['honorGpc'] } : {}),
      ...((options['honorGpcRegions'] !== undefined) ? { honor_gpc_regions: parseRegionList(options['honorGpcRegions']) } : {}),
      ...((options['theme'] !== undefined) ? { theme: options['theme'] } : {}),
      ...((options['design'] !== undefined) ? { design: options['design'] } : {}),
      ...((options['position'] !== undefined) ? { position: options['position'] } : {}),
      tags: updatedTags,
      allowed_origins: origins,
    };

    if (
      options['rejectAllRegions'] !== undefined
      && updatedBanner['reject_all_regions'] !== undefined
      && updatedBanner['reject_all_regions'].length === 0
    ) {
      Reflect.deleteProperty(updatedBanner, 'reject_all_regions');
    }

    if (
      options['honorGpcRegions'] !== undefined
      && updatedBanner['honor_gpc_regions'] !== undefined
      && updatedBanner['honor_gpc_regions'].length === 0
    ) {
      Reflect.deleteProperty(updatedBanner, 'honor_gpc_regions');
    }

    const updated: Cli_Commands_Config = await saveConfigFile(configPath, {
      ...config,
      banners: config['banners'].map((banner) => ((banner['id'] === options['id']) ? updatedBanner : banner)),
    });

    for (const warning of collectBannerWarnings(updatedBanner)) {
      Logger.warn(warning);
    }

    Logger.info(`Updated banner "${options['id']}".`);

    return updated;
  } catch (error) {
    Logger.error(`Unable to edit banner: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Banner Remove.
 *
 * Removes a banner from config.json by ID after validating that
 * at least one banner remains in the configuration.
 *
 * @param {Cli_Commands_BannerRemoveOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalConfigPromise}
 *
 * @since 1.0.0
 */
export async function runBannerRemove(options: Cli_Commands_BannerRemoveOptions): Cli_Commands_OptionalConfigPromise {
  const configPath: Cli_Commands_String = options['config'] ?? DEFAULT_CONFIG_FILENAME;

  try {
    const config: Cli_Commands_Config = await loadConfigFile(configPath);
    const remaining: Cli_Commands_Banners = config['banners'].filter((banner) => banner['id'] !== options['id']);

    if (remaining.length === config['banners'].length) {
      Logger.error(`Banner "${options['id']}" not found.`);
      process.exitCode = 1;

      return undefined;
    }

    const updated: Cli_Commands_Config = await saveConfigFile(configPath, {
      ...config,
      banners: remaining,
    });

    Logger.info(`Removed banner "${options['id']}".`);

    return updated;
  } catch (error) {
    Logger.error(`Unable to remove banner: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Settings Show.
 *
 * Loads and prints top-level CookieGate settings (worker_name, retention days,
 * and max_records) for quick terminal inspection.
 *
 * @param {Cli_Commands_SettingsShowOptions} [options] - Options.
 *
 * @returns {Cli_Commands_OptionalConfigPromise}
 *
 * @since 1.0.0
 */
export async function runSettingsShow(options: Cli_Commands_SettingsShowOptions = {}): Cli_Commands_OptionalConfigPromise {
  const configPath: Cli_Commands_String = options['config'] ?? DEFAULT_CONFIG_FILENAME;

  try {
    const config: Cli_Commands_Config = await loadConfigFile(configPath);

    process.stdout.write(`${JSON.stringify({
      worker_name: config['settings']['worker_name'],
      ...((config['settings']['base_domain'] !== undefined) ? { base_domain: config['settings']['base_domain'] } : {}),
      log_retention_days: config['settings']['log_retention_days'],
      banner_shown_retention_days: config['settings']['banner_shown_retention_days'],
      max_records: config['settings']['max_records'],
    }, null, 2)}\n`);

    return config;
  } catch (error) {
    Logger.error(`Unable to read CookieGate settings: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Settings Edit.
 *
 * Updates worker_name, base_domain, both retention settings, and max_records
 * from CLI flags and validates the configuration before saving to disk.
 *
 * @param {Cli_Commands_SettingsEditOptions} [options] - Options.
 *
 * @returns {Cli_Commands_OptionalConfigPromise}
 *
 * @since 1.0.0
 */
export async function runSettingsEdit(options: Cli_Commands_SettingsEditOptions = {}): Cli_Commands_OptionalConfigPromise {
  const configPath: Cli_Commands_String = options['config'] ?? DEFAULT_CONFIG_FILENAME;

  try {
    const config: Cli_Commands_Config = await loadConfigFile(configPath);
    const updated: Cli_Commands_Config = await saveConfigFile(configPath, {
      ...config,
      settings: {
        ...config['settings'],
        ...((options['workerName'] !== undefined) ? { worker_name: options['workerName'] } : {}),
        ...((options['baseDomain'] !== undefined) ? { base_domain: (options['baseDomain'].trim() !== '') ? options['baseDomain'] : undefined } : {}),
        ...((options['logRetentionDays'] !== undefined) ? { log_retention_days: options['logRetentionDays'] } : {}),
        ...((options['bannerShownRetentionDays'] !== undefined) ? { banner_shown_retention_days: options['bannerShownRetentionDays'] } : {}),
        ...((options['maxRecords'] !== undefined) ? { max_records: options['maxRecords'] } : {}),
      },
    });

    Logger.info(`Updated CookieGate settings in ${resolve(configPath)}.`);

    return updated;
  } catch (error) {
    Logger.error(`Unable to update CookieGate settings: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Snippet.
 *
 * Prints the multi-banner embed snippet targeting the requested banner ID.
 * Validates that the hosted endpoint uses HTTPS before generating HTML.
 *
 * @param {Cli_Commands_SnippetOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalStringPromise}
 *
 * @since 1.0.0
 */
export async function runSnippet(options: Cli_Commands_SnippetOptions): Cli_Commands_OptionalStringPromise {
  let resolvedEndpoint: Cli_Commands_OptionalString = options['endpoint'];
  let tagIds: Cli_Commands_StringList = defaultTags.map((tag) => tag['key']);

  if (options['config'] !== undefined) {
    try {
      const config: Cli_Commands_Config = await loadConfigFile(options['config']);

      if (resolvedEndpoint === undefined || resolvedEndpoint.trim() === '') {
        resolvedEndpoint = resolveDefaultEndpoint(config, options['config']);
      }

      const banner: Cli_Commands_OptionalBanner = findBannerById(config, options['bannerId']);

      if (banner !== undefined && banner['tags'].length > 0) {
        tagIds = banner['tags'].map((tag) => tag['key']);
      }
    } catch {
      // Fall back to default tags when optional config is absent.
    }
  }

  if (resolvedEndpoint === undefined || resolvedEndpoint.trim() === '') {
    Logger.error('No Worker URL found. Run "npx cookiegate deploy" first to use your workers.dev URL, pass --endpoint <url>, or set settings.base_domain.');
    process.exitCode = 1;

    return undefined;
  }

  if (isValidHttpsUrl(resolvedEndpoint) === false) {
    Logger.error('Endpoint must be a valid https:// URL (for example, https://consent.example.com).');
    process.exitCode = 1;

    return undefined;
  }

  const snippetText: Cli_Commands_String = buildSnippetText(options['bannerId'], resolvedEndpoint, tagIds);

  process.stdout.write(snippetText);

  return snippetText;
}

/**
 * Commands - Load Consent Records.
 *
 * Loads consent records from either a local JSON file or a live CookieGate
 * Worker's authenticated /v1/admin/consents endpoint.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_RecordsPromise}
 *
 * @since 1.0.0
 */
export async function loadConsentRecords(options: Cli_Commands_LogsOptions): Cli_Commands_RecordsPromise {
  if (options['file'] !== undefined && options['file'].trim() !== '') {
    const raw: Cli_Commands_String = await readFile(resolve(options['file']), 'utf8');
    const parsed: Cli_Commands_Unknown = JSON.parse(raw);

    if (Array.isArray(parsed) === true) {
      return consentRecordsSchema.parse(parsed);
    }

    if (
      parsed !== null
      && typeof parsed === 'object'
      && Array.isArray(Reflect.get(parsed, 'records')) === true
    ) {
      return consentRecordsSchema.parse(Reflect.get(parsed, 'records'));
    }

    throw new Error('JSON file must contain an array of consent records or { records: [...] }.');
  }

  const source: Cli_Commands_OptionalAdminSource = await resolveAdminSource(options);

  if (source === undefined) {
    throw new Error('Specify --file <path> or --endpoint <https://...>.');
  }

  const res: Cli_Commands_Response = await fetch(`${source['base']}/v1/admin/consents`, {
    headers: {
      Authorization: `Bearer ${source['token']}`,
    },
  });

  if (res.ok === false) {
    throw new Error(`Worker returned HTTP ${res.status} for /v1/admin/consents.`);
  }

  const body: Cli_Commands_Unknown = await res.json();

  if (
    body !== null
    && typeof body === 'object'
    && Array.isArray(Reflect.get(body, 'records')) === true
  ) {
    return consentRecordsSchema.parse(Reflect.get(body, 'records'));
  }

  throw new Error('Unexpected response format from /v1/admin/consents.');
}

/**
 * Commands - Resolve Admin Source.
 *
 * Resolves the live Worker base URL (from --endpoint, else the config's default
 * endpoint) and the admin token (from --token, else COOKIEGATE_ADMIN_TOKEN).
 * Returns undefined when no endpoint is available.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalAdminSourcePromise}
 *
 * @since 2.2.0
 */
async function resolveAdminSource(options: Cli_Commands_LogsOptions): Cli_Commands_OptionalAdminSourcePromise {
  let resolvedEndpoint: Cli_Commands_OptionalString = options['endpoint'];

  if (
    (
      resolvedEndpoint === undefined
      || resolvedEndpoint.trim() === ''
    )
    && options['config'] !== undefined
  ) {
    try {
      const config: Cli_Commands_Config = await loadConfigFile(options['config']);

      resolvedEndpoint = resolveDefaultEndpoint(config, options['config']);
    } catch {
      // Fall through to explicit error when config cannot provide a default endpoint.
    }
  }

  if (resolvedEndpoint !== undefined && resolvedEndpoint.trim() !== '') {
    if (isValidHttpsUrl(resolvedEndpoint) === false) {
      throw new Error('Endpoint must be a valid https:// URL.');
    }

    const configDir: Cli_Commands_OptionalString = (options['config'] !== undefined) ? dirname(resolve(options['config'])) : undefined;
    const token: Cli_Commands_OptionalString = options['token'] ?? readEnvValue('COOKIEGATE_ADMIN_TOKEN', configDir);

    if (token === undefined || token.trim() === '') {
      throw new Error('Missing admin token. Pass --token or set COOKIEGATE_ADMIN_TOKEN.');
    }

    let base: Cli_Commands_String = resolvedEndpoint.trim();

    while (base.endsWith('/') === true) {
      base = base.slice(0, -1);
    }

    return {
      base,
      token: token.trim(),
    };
  }

  return undefined;
}

/**
 * Commands - Load Banner Shown Weeks.
 *
 * Loads the weekly shown vs chosen vs no-choice report from a local JSON file
 * ({ events: [...], records: [...] }) or a live Worker's authenticated
 * /v1/admin/banner-shown endpoint, filtered by banner and date range.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_ShownWeeksPromise}
 *
 * @since 2.2.0
 */
export async function loadBannerShownWeeks(options: Cli_Commands_LogsOptions): Cli_Commands_ShownWeeksPromise {
  const filters: Cli_Commands_Filters = {
    bannerId: options['bannerId'],
    from: options['from'],
    to: options['to'],
  };

  if (options['file'] !== undefined && options['file'].trim() !== '') {
    const parsed: Cli_Commands_Unknown = JSON.parse(await readFile(resolve(options['file']), 'utf8'));
    const rawEvents: Cli_Commands_Unknown = (parsed !== null && typeof parsed === 'object') ? Reflect.get(parsed, 'events') : undefined;
    const rawRecords: Cli_Commands_Unknown = (parsed !== null && typeof parsed === 'object') ? Reflect.get(parsed, 'records') : undefined;

    if (Array.isArray(rawEvents) === false || Array.isArray(rawRecords) === false) {
      throw new Error('JSON file must contain { events: [...], records: [...] }.');
    }

    const events: Cli_Commands_ShownRecords = filterBannerShownRecords(bannerShownRecordsSchema.parse(rawEvents), filters);
    const records: Cli_Commands_Records = consentRecordsSchema.parse(rawRecords);

    return computeBannerShownWeekly(events, records);
  }

  const source: Cli_Commands_OptionalAdminSource = await resolveAdminSource(options);

  if (source === undefined) {
    throw new Error('Specify --file <path> or --endpoint <https://...>.');
  }

  const query: Cli_Commands_UrlSearchParams = new URLSearchParams();

  if (filters['bannerId'] !== undefined && filters['bannerId'].trim() !== '') {
    query.set('banner_id', filters['bannerId'].trim());
  }

  if (filters['from'] !== undefined && filters['from'].trim() !== '') {
    query.set('from', filters['from'].trim());
  }

  if (filters['to'] !== undefined && filters['to'].trim() !== '') {
    query.set('to', filters['to'].trim());
  }

  const queryString: Cli_Commands_String = query.toString();
  const querySuffix: Cli_Commands_String = (queryString !== '') ? `?${queryString}` : '';
  const res: Cli_Commands_Response = await fetch(`${source['base']}/v1/admin/banner-shown${querySuffix}`, {
    headers: {
      Authorization: `Bearer ${source['token']}`,
    },
  });

  if (res.ok === false) {
    throw new Error(`Worker returned HTTP ${res.status} for /v1/admin/banner-shown.`);
  }

  const body: Cli_Commands_Unknown = await res.json();
  const weeks: Cli_Commands_Unknown = (body !== null && typeof body === 'object') ? Reflect.get(body, 'weeks') : undefined;

  if (Array.isArray(weeks) === true) {
    return bannerShownWeeksSchema.parse(weeks);
  }

  throw new Error('Unexpected response format from /v1/admin/banner-shown.');
}

/**
 * Commands - Format Banner Shown Table.
 *
 * Renders the weekly banner shown report: how many page views showed the
 * banner, how many of those ended with a choice, and how many left without one.
 *
 * @param {Cli_Commands_ShownWeeks} weeks - Weeks.
 *
 * @returns {Cli_Commands_String}
 *
 * @since 2.2.0
 */
export function formatBannerShownTable(weeks: Cli_Commands_ShownWeeks): Cli_Commands_String {
  if (weeks.length === 0) {
    return 'No banner views found. Check the banner ID and dates. To start counting, run "npx cookiegate banner edit --id <id> --log-banner-shown", then deploy.\n';
  }

  const headers: Cli_Commands_StringList = [
    'Week of (Mon, UTC)',
    'Shown',
    'Chose',
    'No choice',
    'No choice %',
  ];
  const rows: Cli_Commands_TableRows = weeks.map((week) => [
    week['week'],
    String(week['shown']),
    String(week['chosen']),
    String(week['no_choice']),
    `${week['no_choice_pct']}%`,
  ]);
  const widths: Cli_Commands_NumberList = headers.map((header, index) => Math.max(header.length, ...rows.map((row) => (row[index] ?? '').length)));
  /**
   * Commands - Format Banner Shown Table - Format Row.
   *
   * Pads the week column on the right and the number columns on the left so
   * counts line up under their headers.
   *
   * @param {Cli_Commands_StringList} cells - Cells.
   *
   * @returns {Cli_Commands_String}
   *
   * @since 2.2.0
   */
  const formatRow: Cli_Commands_FormatRow = (cells: Cli_Commands_StringList): Cli_Commands_String => cells
    .map((cell, index) => ((index === 0) ? cell.padEnd(widths[index] ?? cell.length) : cell.padStart(widths[index] ?? cell.length)))
    .join(' | ');
  const lines: Cli_Commands_StringList = [
    'Banner views and choices by week',
    'A choice counts only when it happens on the same page view as the banner.',
    formatRow(headers),
    widths.map((width) => '-'.repeat(width)).join('-+-'),
    ...rows.map(formatRow),
  ];

  return `${lines.join('\n')}\n`;
}

/**
 * Commands - Run Logs Shown.
 *
 * Loads and prints the weekly banner shown vs chosen vs no-choice report.
 * Returns the weeks or undefined when loading fails.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalShownWeeksPromise}
 *
 * @since 2.2.0
 */
export async function runLogsShown(options: Cli_Commands_LogsOptions): Cli_Commands_OptionalShownWeeksPromise {
  try {
    const weeks: Cli_Commands_ShownWeeks = await loadBannerShownWeeks(options);

    process.stdout.write(formatBannerShownTable(weeks));

    return weeks;
  } catch (error) {
    Logger.error(`Unable to load banner views: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Collect Tag Keys.
 *
 * Gathers all unique optional tag keys across a set of consent records.
 * Preserves first-seen order for consistent table and CSV columns.
 *
 * @param {Cli_Commands_Records} records - Records.
 *
 * @returns {Cli_Commands_StringList}
 *
 * @since 1.0.0
 */
export function collectTagKeys(records: Cli_Commands_Records): Cli_Commands_StringList {
  const keys: Cli_Commands_StringSet = new Set();

  for (const record of records) {
    for (const key of Object.keys(record['choices'])) {
      keys.add(key);
    }
  }

  return [...keys];
}

/**
 * Commands - Extract Log Filters.
 *
 * Maps CLI log filter flags into the shared ConsentLogFilters structure.
 * Keeps filter handling identical across summary, list, and export commands.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_Filters}
 *
 * @since 1.0.0
 */
function extractLogFilters(options: Cli_Commands_LogsOptions): Cli_Commands_Filters {
  return {
    bannerId: options['bannerId'],
    from: options['from'],
    to: options['to'],
    method: options['method'],
    reason: options['reason'],
    tag: options['tag'],
    state: options['state'],
    country: options['country'],
    consentIdPrefix: options['id'],
  };
}

/**
 * Commands - Format Summary Text.
 *
 * Renders the Back Office-grade 30-day consent summary block with counts,
 * percentages, and Region vs. GPC default breakdown.
 *
 * @param {Cli_Commands_Summary} summary - Summary.
 *
 * @returns {Cli_Commands_String}
 *
 * @since 1.0.0
 */
export function formatSummaryText(summary: Cli_Commands_Summary): Cli_Commands_String {
  return [
    'Last 30 days consent summary:',
    `  Total records : ${summary['total']}`,
    `  Accept all    : ${summary['acceptAllCount']} (${summary['acceptAllPct']}%)`,
    `  Everything off: ${summary['everythingOffCount']} (${summary['everythingOffPct']}%) [Reject all: ${summary['rejectAllCount']} | Region default: ${summary['regionOffCount']} | GPC default: ${summary['gpcOffCount']}]`,
    `  Own choices   : ${summary['customCount']} (${summary['customPct']}%)`,
    '',
  ].join('\n');
}

/**
 * Commands - Format Choices Symbols.
 *
 * Formats per-tag tri-state choices using check, cross, and dash symbols.
 * Distinguishes accepted, rejected, and not-asked tags cleanly.
 *
 * @param {Cli_Commands_Record}     record  - Record.
 * @param {Cli_Commands_StringList} tagKeys - Tag keys.
 *
 * @returns {Cli_Commands_String}
 *
 * @since 1.0.0
 */
function formatChoicesSymbols(
  record: Cli_Commands_Record,
  tagKeys: Cli_Commands_StringList,
): Cli_Commands_String {
  return tagKeys.map((key) => {
    const val: Cli_Commands_ChoiceValue = record['choices'][key];

    if (val === true) {
      return `${key}:✓`;
    }

    if (val === false) {
      return `${key}:✗`;
    }

    return `${key}:—`;
  }).join(' ');
}

/**
 * Commands - Format Consent Table.
 *
 * Renders a scannable Back Office-grade consent log table with symbol legend.
 * Displays 8-character consent ID prefixes alongside method and region labels.
 *
 * @param {Cli_Commands_Records} records - Records.
 *
 * @returns {Cli_Commands_String}
 *
 * @since 1.0.0
 */
export function formatConsentTable(records: Cli_Commands_Records): Cli_Commands_String {
  if (records.length === 0) {
    return 'No matching consent records.\n';
  }

  const tagKeys: Cli_Commands_StringList = collectTagKeys(records);
  const headers: Cli_Commands_StringList = [
    'Recorded',
    'Banner',
    'Consent',
    'How',
    'Choices',
    'Policy',
    'Where',
  ];
  const rows: Cli_Commands_TableRows = records.map((record) => [
    record['recorded_at'].slice(0, 19).replace('T', ' '),
    record['banner_id'],
    record['consent_id'].slice(0, 8),
    formatHowLabel(record['method'], record['reason']),
    formatChoicesSymbols(record, tagKeys),
    record['policy_version'],
    formatWhereLabel(record['country'], record['region']),
  ]);
  const widths: Cli_Commands_NumberList = headers.map((header, index) => {
    let maxWidth: Cli_Commands_Number = header.length;

    for (const row of rows) {
      const cell: Cli_Commands_String = row[index] ?? '';

      if (cell.length > maxWidth) {
        maxWidth = cell.length;
      }
    }

    return maxWidth;
  });
  const separator: Cli_Commands_String = widths.map((width) => '-'.repeat(width)).join('-+-');
  const headerLine: Cli_Commands_String = headers
    .map((cell, index) => cell.padEnd(widths[index] ?? cell.length))
    .join(' | ');
  const rowLines: Cli_Commands_StringList = rows.map((cells) => cells
    .map((cell, index) => cell.padEnd(widths[index] ?? cell.length))
    .join(' | '));
  const lines: Cli_Commands_StringList = [
    'Legend: ✓ = on, ✗ = off, — = not asked',
    headerLine,
    separator,
    ...rowLines,
  ];

  return `${lines.join('\n')}\n`;
}

/**
 * Commands - Run Logs Summary.
 *
 * Loads, filters, and prints the 30-day consent summary to standard output.
 * Returns the computed summary or undefined when loading fails.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalSummaryPromise}
 *
 * @since 1.0.0
 */
export async function runLogsSummary(options: Cli_Commands_LogsOptions): Cli_Commands_OptionalSummaryPromise {
  try {
    const records: Cli_Commands_Records = await loadConsentRecords(options);
    const filtered: Cli_Commands_Records = filterConsentRecords(records, extractLogFilters(options));
    const summary: Cli_Commands_Summary = computeConsentSummary(filtered, new Date(), 30);

    process.stdout.write(formatSummaryText(summary));

    return summary;
  } catch (error) {
    Logger.error(`Unable to summarize consent logs: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Logs List.
 *
 * Loads, filters, and renders the consent log table to standard output.
 * Returns the matching records or undefined when loading fails.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalRecordsPromise}
 *
 * @since 1.0.0
 */
export async function runLogsList(options: Cli_Commands_LogsOptions): Cli_Commands_OptionalRecordsPromise {
  try {
    const records: Cli_Commands_Records = await loadConsentRecords(options);
    const filtered: Cli_Commands_Records = filterConsentRecords(records, extractLogFilters(options));

    process.stdout.write(formatConsentTable(filtered));

    return filtered;
  } catch (error) {
    Logger.error(`Unable to list consent logs: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}

/**
 * Commands - Run Logs Export.
 *
 * Exports filtered consent records to a formula-safe CSV file or stdout.
 * Writes directly to disk when --output is specified.
 *
 * @param {Cli_Commands_LogsOptions} options - Options.
 *
 * @returns {Cli_Commands_OptionalStringPromise}
 *
 * @since 1.0.0
 */
export async function runLogsExport(options: Cli_Commands_LogsOptions): Cli_Commands_OptionalStringPromise {
  try {
    const records: Cli_Commands_Records = await loadConsentRecords(options);
    const filtered: Cli_Commands_Records = filterConsentRecords(records, extractLogFilters(options));
    const tagKeys: Cli_Commands_StringList = collectTagKeys(filtered);
    const csv: Cli_Commands_String = exportConsentRecordsCsv(filtered, tagKeys);

    if (options['output'] !== undefined && options['output'].trim() !== '') {
      const target: Cli_Commands_String = resolve(options['output']);

      await writeFile(target, csv, 'utf8');

      Logger.info(`Exported ${filtered.length} consent record(s) to ${target}.`);
    } else {
      process.stdout.write(csv);
    }

    return csv;
  } catch (error) {
    Logger.error(`Unable to export consent logs: ${formatError(error)}`);
    process.exitCode = 1;

    return undefined;
  }
}
