import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import {
  basename,
  dirname,
  join,
  resolve,
} from 'node:path';

import {
  Bootstrap,
  CLIHeader,
  Logger,
} from '@cbnventures/nova/toolkit';
import chalk from 'chalk';
import prompts from 'prompts';

import {
  computeConsentSummary,
  exportConsentRecordsCsv,
  filterConsentRecords,
} from '../../lib/consent-log.js';
import {
  APP_NAME,
  CONFIG_FILE_NAME,
  DEFAULT_WORKER_FOLDER,
  workerFolderNameRule,
} from '../../lib/item.js';
import { getPackageVersion } from '../../lib/package-runtime.js';
import {
  bannerPresets,
  collectBannerWarnings,
  createDefaultBanner,
  createDefaultConfig,
  defaultConsentMaxAgeDays,
  defaultTags,
  findBannerById,
  isValidHttpsUrl,
  resolveRejectAll,
} from '../../lib/schema.js';
import {
  buildSnippetText,
  collectTagKeys,
  formatBannerShownTable,
  formatConsentTable,
  formatError,
  formatSummaryText,
  loadBannerShownWeeks,
  loadConfigFile,
  loadConsentRecords,
  saveConfigFile,
} from '../commands.js';
import {
  createWorkerFolder,
  deleteWorkerFolder,
  discoverConfigDirs,
  getDeleteWorkerFolderPrompt,
  getMigrateSkippedMessage,
  getWorkerFolderName,
  hasLegacyRootConfig,
  listWorkerFolders,
  loadEnvForConfig,
  migrateLegacyRootConfig,
  readEnvValue,
  renameWorkerFolder,
  resolveActiveConfigPath,
} from '../commands/config-io.js';
import { deploy } from '../commands/deploy.js';
import { resolveDefaultEndpoint } from '../commands/endpoint.js';

import type {
  Cli_Menu_Interactive_Banner,
  Cli_Menu_Interactive_BannerPresetChoices,
  Cli_Menu_Interactive_Boolean,
  Cli_Menu_Interactive_CancelState,
  Cli_Menu_Interactive_Config,
  Cli_Menu_Interactive_ConfigPromise,
  Cli_Menu_Interactive_Date,
  Cli_Menu_Interactive_Design,
  Cli_Menu_Interactive_Filters,
  Cli_Menu_Interactive_Method,
  Cli_Menu_Interactive_MigrateResult,
  Cli_Menu_Interactive_Mode,
  Cli_Menu_Interactive_Number,
  Cli_Menu_Interactive_OptionalBanner,
  Cli_Menu_Interactive_OptionalPromptResult,
  Cli_Menu_Interactive_OptionalPromptResultPromise,
  Cli_Menu_Interactive_OptionalPromptType,
  Cli_Menu_Interactive_OptionalString,
  Cli_Menu_Interactive_OptionalStringPromise,
  Cli_Menu_Interactive_OptionalTag,
  Cli_Menu_Interactive_Options,
  Cli_Menu_Interactive_Position,
  Cli_Menu_Interactive_Preset,
  Cli_Menu_Interactive_PromptQuestions,
  Cli_Menu_Interactive_PromptResult,
  Cli_Menu_Interactive_Reason,
  Cli_Menu_Interactive_Records,
  Cli_Menu_Interactive_RejectAllConfig,
  Cli_Menu_Interactive_RejectAllPlacement,
  Cli_Menu_Interactive_RejectAllPlacements,
  Cli_Menu_Interactive_ShownWeeks,
  Cli_Menu_Interactive_String,
  Cli_Menu_Interactive_StringList,
  Cli_Menu_Interactive_Summary,
  Cli_Menu_Interactive_Tags,
  Cli_Menu_Interactive_TextPromptState,
  Cli_Menu_Interactive_Theme,
  Cli_Menu_Interactive_Unknown,
  Cli_Menu_Interactive_UnknownRegionMode,
  Cli_Menu_Interactive_ValidationResult,
  Cli_Menu_Interactive_Void,
  Cli_Menu_Interactive_VoidPromise,
} from '../../types/cli/menu/interactive.d.ts';

/**
 * Interactive - Banner Preset Choices.
 *
 * Privacy preset choices shared by the add and edit banner prompts, with the
 * strict default listed first to match "init".
 *
 * @since 1.1.0
 */
export const bannerPresetChoices: Cli_Menu_Interactive_BannerPresetChoices = [
  {
    title: 'Strict (default): opt-in everywhere, best for Clarity or ad pixels',
    value: 'strict',
  },
  {
    title: 'Balanced (opt-in for EU/UK/Quebec, off until chosen elsewhere)',
    value: 'balanced',
  },
  {
    title: 'Permissive (default-on outside strict regions; CIPA & opt-out symmetry risks)',
    value: 'permissive',
  },
  {
    title: 'Custom',
    value: 'custom',
  },
];

/**
 * Interactive - Reject All Placements.
 *
 * Lists the reject_all placements in the order the first-screen and
 * Preferences prompts show them.
 *
 * @since 1.2.0
 */
const rejectAllPlacements: Cli_Menu_Interactive_RejectAllPlacements = [
  'always',
  'as-required',
  'never',
];

/**
 * Interactive - Ask Prompts.
 *
 * Wraps prompts() with an onCancel handler so Ctrl+C immediately aborts the
 * current flow and returns undefined without mutating config or filters.
 *
 * @param {Cli_Menu_Interactive_PromptQuestions} questions - Questions.
 *
 * @returns {Cli_Menu_Interactive_OptionalPromptResultPromise}
 *
 * @since 1.0.0
 */
async function askPrompts(questions: Cli_Menu_Interactive_PromptQuestions): Cli_Menu_Interactive_OptionalPromptResultPromise {
  const cancelState: Cli_Menu_Interactive_CancelState = { cancelled: false };
  const result: Cli_Menu_Interactive_PromptResult = await prompts(questions, {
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
 * Interactive - Find Choice Index.
 *
 * Resolves the zero-based initial index for a select prompt so pressing Enter
 * preserves the banner's existing setting instead of resetting to index 0.
 *
 * @param {Cli_Menu_Interactive_StringList} values  - Values.
 * @param {Cli_Menu_Interactive_String}     current - Current.
 *
 * @returns {Cli_Menu_Interactive_Number}
 *
 * @since 1.0.0
 */
function findChoiceIndex(values: Cli_Menu_Interactive_StringList, current: Cli_Menu_Interactive_String): Cli_Menu_Interactive_Number {
  const index: Cli_Menu_Interactive_Number = values.indexOf(current);

  return (index >= 0) ? index : 0;
}

/**
 * Interactive - Load Or Create Config.
 *
 * Loads config.json or falls back to in-memory generic defaults.
 * Allows interactive setup even before a config file exists on disk.
 *
 * @param {Cli_Menu_Interactive_String} configPath - Config path.
 *
 * @returns {Cli_Menu_Interactive_ConfigPromise}
 *
 * @since 1.0.0
 */
async function loadOrCreateConfig(configPath: Cli_Menu_Interactive_String): Cli_Menu_Interactive_ConfigPromise {
  try {
    return await loadConfigFile(configPath);
  } catch {
    return createDefaultConfig();
  }
}

/**
 * Interactive - Parse Comma List.
 *
 * Splits a comma-separated prompt string into trimmed non-empty entries.
 * Used for allowed origins and optional tracking tag key lists.
 *
 * @param {Cli_Menu_Interactive_String} raw - Raw.
 *
 * @returns {Cli_Menu_Interactive_StringList}
 *
 * @since 1.0.0
 */
function parseCommaList(raw: Cli_Menu_Interactive_String): Cli_Menu_Interactive_StringList {
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
}

/**
 * Interactive - Validate Last Updated Date.
 *
 * Validates that an embedded policy update date uses exact YYYY-MM-DD format
 * and represents a real calendar date so invalid input is caught inline.
 *
 * @param {Cli_Menu_Interactive_Unknown} value - Value.
 *
 * @returns {Cli_Menu_Interactive_ValidationResult}
 *
 * @since 1.0.0
 */
export function validateLastUpdatedDate(value: Cli_Menu_Interactive_Unknown): Cli_Menu_Interactive_ValidationResult {
  const trimmed: Cli_Menu_Interactive_String = (typeof value === 'string') ? value.trim() : '';

  if (
    trimmed.length !== 10
    || trimmed.charAt(4) !== '-'
    || trimmed.charAt(7) !== '-'
  ) {
    return 'Enter a valid date in YYYY-MM-DD format (for example, 2026-12-12).';
  }

  for (let i: Cli_Menu_Interactive_Number = 0; i < 10; i += 1) {
    if (i === 4 || i === 7) {
      continue;
    }

    const ch: Cli_Menu_Interactive_String = trimmed.charAt(i);

    if (ch < '0' || ch > '9') {
      return 'Enter a valid date in YYYY-MM-DD format (for example, 2026-12-12).';
    }
  }

  const parsed: Cli_Menu_Interactive_Date = new Date(`${trimmed}T00:00:00.000Z`);

  if (Number.isNaN(parsed.getTime()) === true || parsed.toISOString().slice(0, 10) !== trimmed) {
    return 'Enter a real calendar date in YYYY-MM-DD format (for example, 2026-12-12).';
  }

  return true;
}

/**
 * Interactive - Run Manage Banners Menu.
 *
 * Interactive sub-menu to create, list, modify, remove banners, and generate
 * multi-banner embed snippets.
 *
 * @param {Cli_Menu_Interactive_String} configPath - Config path.
 *
 * @returns {Cli_Menu_Interactive_VoidPromise}
 *
 * @since 1.0.0
 */
async function runManageBannersMenu(configPath: Cli_Menu_Interactive_String): Cli_Menu_Interactive_VoidPromise {
  let active: Cli_Menu_Interactive_Boolean = true;

  while (active === true) {
    const answer: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'select',
      name: 'action',
      message: chalk.cyan('Manage Banners'),
      choices: [
        {
          title: 'Add',
          value: 'create',
        },
        {
          title: 'List',
          value: 'list',
        },
        {
          title: 'Edit',
          value: 'modify',
        },
        {
          title: 'Remove',
          value: 'remove',
        },
        {
          title: 'Show Embed Snippet',
          value: 'snippet',
        },
        {
          title: chalk.dim('Go back'),
          value: 'back',
        },
      ],
    });

    if (answer === undefined) {
      active = false;
      continue;
    }

    const action: Cli_Menu_Interactive_OptionalString = (typeof answer['action'] === 'string') ? answer['action'] : undefined;

    if (action === undefined || action === 'back') {
      active = false;
      continue;
    }

    const config: Cli_Menu_Interactive_Config = await loadOrCreateConfig(configPath);

    if (action === 'list') {
      for (const banner of config['banners']) {
        process.stdout.write(`- ${banner['id']} (${banner['name']}) | ${banner['design']} / ${banner['position']} | ${banner['default_mode']} | ${banner['allowed_origins'].join(', ')}\n`);
      }

      continue;
    }

    if (action === 'create') {
      const created: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts([
        {
          type: 'text',
          name: 'id',
          message: 'Banner ID slug (e.g. docs-site):',
          initial: 'new-site',
        },
        {
          type: 'text',
          name: 'name',
          message: 'Banner display name:',
          initial: 'New Site',
        },
        {
          type: 'text',
          name: 'entity_name',
          message: 'Entity name:',
          initial: 'Example Organization',
        },
        {
          type: 'select',
          name: 'theme',
          message: 'Default theme:',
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
          message: 'Banner design:',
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
          message: 'Banner position:',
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
        {
          type: 'text',
          name: 'allowed_origins',
          message: 'Allowed origins (comma-separated):',
          initial: 'https://example.com',
        },
        {
          type: 'text',
          name: 'privacy_policy_url',
          message: 'Privacy policy URL (optional if embedding policy):',
          initial: 'https://example.com/privacy',
        },
        {
          type: 'text',
          name: 'embedded_title',
          message: 'Embedded privacy policy title (optional):',
          initial: '',
        },
        {
          type: 'text',
          name: 'embedded_body',
          message: 'Embedded privacy policy body (optional):',
          initial: '',
        },
        {
          type: (prev: Cli_Menu_Interactive_Unknown): Cli_Menu_Interactive_OptionalPromptType => ((typeof prev === 'string' && prev.trim() !== '') ? 'text' : null),
          name: 'last_updated',
          message: 'Embedded policy last updated (YYYY-MM-DD):',
          initial: new Date().toISOString().slice(0, 10),
          validate: validateLastUpdatedDate,
        },
        {
          type: 'text',
          name: 'policy_version',
          message: 'Policy version:',
          initial: new Date().toISOString().slice(0, 10),
        },
        {
          type: 'select',
          name: 'preset',
          message: 'Privacy preset:',
          choices: bannerPresetChoices,
        },
        {
          type: 'select',
          name: 'default_mode',
          message: 'Default mode:',
          initial: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_Number => {
            const presetKey: Cli_Menu_Interactive_String = (typeof values['preset'] === 'string' && Object.hasOwn(bannerPresets, values['preset']) === true) ? values['preset'] : 'strict';

            return (bannerPresets[presetKey as Cli_Menu_Interactive_Preset]['default_mode'] === 'opt-out') ? 1 : 0;
          },
          choices: [
            {
              title: 'Opt-in (strict)',
              value: 'opt-in',
            },
            {
              title: 'Opt-out (opt-in for EU/EEA/GB/CH/CA-QC)',
              value: 'opt-out',
            },
          ],
        },
        {
          type: 'select',
          name: 'unknown_region_mode',
          message: 'When visitor location is unknown:',
          initial: 0,
          choices: [
            {
              title: 'Opt-in (recommended, fail closed)',
              value: 'opt-in',
            },
            {
              title: 'Opt-out',
              value: 'opt-out',
            },
          ],
        },
        {
          type: 'confirm',
          name: 'dismissible',
          message: 'Allow dismissal without a choice? (No dims and blocks the page)',
          initial: true,
        },
        {
          type: 'confirm',
          name: 'show_location',
          message: 'Show country and region codes?',
          initial: false,
        },
        {
          type: 'number',
          name: 'consent_max_age_days',
          message: `Days a saved choice stays valid before the banner asks again (default ${defaultConsentMaxAgeDays}):`,
          initial: defaultConsentMaxAgeDays,
          min: 1,
        },
        {
          type: 'select',
          name: 'reject_all_first_screen',
          message: 'Show Reject all on the first screen:',
          initial: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_Number => {
            const presetKey: Cli_Menu_Interactive_String = (typeof values['preset'] === 'string' && Object.hasOwn(bannerPresets, values['preset']) === true) ? values['preset'] : 'strict';

            return rejectAllPlacements.indexOf(bannerPresets[presetKey as Cli_Menu_Interactive_Preset]['reject_all']['first_screen']);
          },
          choices: [
            {
              title: 'Always',
              value: 'always',
            },
            {
              title: 'As required',
              value: 'as-required',
            },
            {
              title: 'Never',
              value: 'never',
            },
          ],
        },
        {
          type: 'select',
          name: 'reject_all_preferences',
          message: 'Show Reject all inside Preferences:',
          initial: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_Number => {
            const presetKey: Cli_Menu_Interactive_String = (typeof values['preset'] === 'string' && Object.hasOwn(bannerPresets, values['preset']) === true) ? values['preset'] : 'strict';

            return rejectAllPlacements.indexOf(bannerPresets[presetKey as Cli_Menu_Interactive_Preset]['reject_all']['preferences']);
          },
          choices: [
            {
              title: 'Always',
              value: 'always',
            },
            {
              title: 'As required',
              value: 'as-required',
            },
            {
              title: 'Never',
              value: 'never',
            },
          ],
        },
        {
          type: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_OptionalPromptType => ((values['reject_all_first_screen'] === 'as-required' || values['reject_all_preferences'] === 'as-required') ? 'text' : null),
          name: 'reject_all_regions',
          message: 'Opt-in regions that need Reject all (comma-separated, blank for all):',
          initial: '',
        },
        {
          type: 'confirm',
          name: 'opt_out_default_on',
          message: 'Start optional tags on for eligible opt-out visits?',
          initial: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_Boolean => {
            const presetKey: Cli_Menu_Interactive_String = (typeof values['preset'] === 'string' && Object.hasOwn(bannerPresets, values['preset']) === true) ? values['preset'] : 'strict';

            return bannerPresets[presetKey as Cli_Menu_Interactive_Preset]['opt_out_default_on'];
          },
        },
        {
          type: 'confirm',
          name: 'honor_gpc',
          message: 'Honor Global Privacy Control (GPC)?',
          initial: true,
        },
        {
          type: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_OptionalPromptType => ((values['honor_gpc'] === false) ? 'text' : null),
          name: 'honor_gpc_regions',
          message: 'Honor GPC only in these regions (comma-separated, blank for none):',
          initial: '',
        },
        {
          type: 'text',
          name: 'tags',
          message: 'Tag keys (comma-separated):',
          initial: defaultTags.map((tag) => tag['key']).join(', '),
        },
      ]);

      if (
        created === undefined
        || typeof created['id'] !== 'string'
        || created['id'].trim() === ''
      ) {
        continue;
      }

      const privacyUrl: Cli_Menu_Interactive_String = (typeof created['privacy_policy_url'] === 'string') ? created['privacy_policy_url'].trim() : '';
      const defaultPolicyVersion: Cli_Menu_Interactive_String = new Date().toISOString().slice(0, 10);
      const policyVersion: Cli_Menu_Interactive_String = (typeof created['policy_version'] === 'string' && created['policy_version'].trim() !== '') ? created['policy_version'].trim() : defaultPolicyVersion;
      const embeddedTitle: Cli_Menu_Interactive_String = (typeof created['embedded_title'] === 'string') ? created['embedded_title'].trim() : '';
      const embeddedBody: Cli_Menu_Interactive_String = (typeof created['embedded_body'] === 'string') ? created['embedded_body'].trim() : '';

      const lastUpdated: Cli_Menu_Interactive_String = (typeof created['last_updated'] === 'string') ? created['last_updated'].trim() : '';

      if (embeddedBody !== '' && lastUpdated === '') {
        Logger.error('Provide the embedded policy update date.');
        continue;
      }

      if ((embeddedTitle !== '') !== (embeddedBody !== '')) {
        Logger.error('Both embedded privacy policy title and body must be provided together.');
        continue;
      }

      const createdTagKeys: Cli_Menu_Interactive_StringList = parseCommaList((typeof created['tags'] === 'string') ? created['tags'] : '');
      const createdTags: Cli_Menu_Interactive_Tags = createdTagKeys.map((key) => {
        const matchedDefault: Cli_Menu_Interactive_OptionalTag = defaultTags.find((tag) => tag['key'] === key);

        return (matchedDefault !== undefined) ? { ...matchedDefault } : {
          key,
          label: key,
          description: `Optional ${key} tag.`,
        };
      });

      const createdRejectAllRegions: Cli_Menu_Interactive_StringList = parseCommaList((typeof created['reject_all_regions'] === 'string') ? created['reject_all_regions'] : '');
      const createdHonorGpcRegions: Cli_Menu_Interactive_StringList = parseCommaList((typeof created['honor_gpc_regions'] === 'string') ? created['honor_gpc_regions'] : '');
      const banner: Cli_Menu_Interactive_Banner = createDefaultBanner({
        id: created['id'].trim(),
        name: (typeof created['name'] === 'string') ? created['name'].trim() : 'New Site',
        entity_name: (typeof created['entity_name'] === 'string') ? created['entity_name'].trim() : 'Example Organization',
        theme: (created['theme'] as Cli_Menu_Interactive_Theme) ?? 'auto',
        design: (created['design'] as Cli_Menu_Interactive_Design) ?? 'docs-native',
        position: (created['position'] as Cli_Menu_Interactive_Position) ?? 'bottom-right',
        allowed_origins: parseCommaList((typeof created['allowed_origins'] === 'string') ? created['allowed_origins'] : 'https://example.com'),
        privacy_policy_url: (privacyUrl !== '') ? privacyUrl : undefined,
        preset: (created['preset'] as Cli_Menu_Interactive_Preset) ?? 'strict',
        dismissible: created['dismissible'] !== false,
        show_location: created['show_location'] === true,
        consent_max_age_days: (typeof created['consent_max_age_days'] === 'number') ? created['consent_max_age_days'] : defaultConsentMaxAgeDays,
        reject_all: resolveRejectAll({
          ...((typeof created['reject_all_first_screen'] === 'string') ? { first_screen: created['reject_all_first_screen'] as Cli_Menu_Interactive_RejectAllPlacement } : {}),
          ...((typeof created['reject_all_preferences'] === 'string') ? { preferences: created['reject_all_preferences'] as Cli_Menu_Interactive_RejectAllPlacement } : {}),
        }, (created['preset'] as Cli_Menu_Interactive_Preset) ?? 'strict'),
        ...((createdRejectAllRegions.length > 0) ? { reject_all_regions: createdRejectAllRegions } : {}),
        embedded_privacy_policy: (embeddedTitle !== '' && embeddedBody !== '') ? {
          title: embeddedTitle,
          body: embeddedBody,
          last_updated: (lastUpdated === '') ? undefined : lastUpdated,
        } : undefined,
        policy_version: policyVersion,
        default_mode: (created['default_mode'] as Cli_Menu_Interactive_Mode) ?? 'opt-out',
        unknown_region_mode: (created['unknown_region_mode'] as Cli_Menu_Interactive_UnknownRegionMode) ?? 'opt-in',
        opt_out_default_on: created['opt_out_default_on'] === true,
        honor_gpc: created['honor_gpc'] !== false,
        ...((createdHonorGpcRegions.length > 0) ? { honor_gpc_regions: createdHonorGpcRegions } : {}),
        ...((createdTags.length > 0) ? { tags: createdTags } : {}),
      });

      try {
        await saveConfigFile(configPath, {
          ...config,
          banners: [
            ...config['banners'],
            banner,
          ],
        });

        for (const warning of collectBannerWarnings(banner)) {
          Logger.warn(warning);
        }

        Logger.info(`Created banner "${banner['id']}".`);
      } catch (error) {
        Logger.error(`Unable to create banner: ${formatError(error)}`);
      }

      continue;
    }

    if (action === 'modify') {
      const pick: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'select',
        name: 'id',
        message: 'Select banner to edit:',
        choices: [
          ...config['banners'].map((banner) => ({
            title: `${banner['id']} (${banner['name']})`,
            value: banner['id'],
          })),
          {
            title: chalk.dim('Go back'),
            value: '__back__',
          },
        ],
      });

      if (pick === undefined) {
        continue;
      }

      const targetId: Cli_Menu_Interactive_OptionalString = (typeof pick['id'] === 'string') ? pick['id'] : undefined;

      if (targetId === undefined || targetId === '__back__') {
        continue;
      }

      const current: Cli_Menu_Interactive_OptionalBanner = findBannerById(config, targetId);

      if (current === undefined) {
        continue;
      }

      const themeValues: Cli_Menu_Interactive_StringList = [
        'auto',
        'light',
        'dark',
      ];
      const presetValues: Cli_Menu_Interactive_StringList = bannerPresetChoices.map((choice) => choice['value']);
      const designValues: Cli_Menu_Interactive_StringList = [
        'minimal-bar',
        'floating-card',
        'frosted-glass',
        'docs-native',
      ];
      const positionValues: Cli_Menu_Interactive_StringList = [
        'bottom-right',
        'bottom-left',
        'bottom-bar',
        'center',
      ];
      const modeValues: Cli_Menu_Interactive_StringList = [
        'opt-in',
        'opt-out',
      ];
      const currentRejectAll: Cli_Menu_Interactive_RejectAllConfig = resolveRejectAll(current['reject_all'], current['preset']);
      const currentUpdated: Cli_Menu_Interactive_String = (current['embedded_privacy_policy'] === undefined) ? '' : (current['embedded_privacy_policy']['last_updated'] ?? '');
      const currentEmbeddedTitle: Cli_Menu_Interactive_String = (current['embedded_privacy_policy'] !== undefined) ? current['embedded_privacy_policy']['title'] : '';
      const currentEmbeddedBody: Cli_Menu_Interactive_String = (current['embedded_privacy_policy'] !== undefined) ? current['embedded_privacy_policy']['body'] : '';
      const currentHonorGpcRegions: Cli_Menu_Interactive_String = (current['honor_gpc_regions'] ?? []).join(', ');
      const edited: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts([
        {
          type: 'text',
          name: 'name',
          message: 'Name:',
          initial: current['name'],
        },
        {
          type: 'text',
          name: 'entity_name',
          message: 'Entity name:',
          initial: current['entity_name'],
        },
        {
          type: 'select',
          name: 'theme',
          message: 'Theme:',
          initial: findChoiceIndex(themeValues, current['theme']),
          choices: [
            {
              title: 'Auto',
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
          message: 'Design:',
          initial: findChoiceIndex(designValues, current['design']),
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
          message: 'Position:',
          initial: findChoiceIndex(positionValues, current['position']),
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
        {
          type: 'text',
          name: 'privacy_policy_url',
          message: 'Privacy policy URL (blank to clear):',
          initial: current['privacy_policy_url'] ?? '',
        },
        {
          type: 'text',
          name: 'embedded_title',
          message: 'Embedded policy title (blank to clear):',
          initial: currentEmbeddedTitle,
        },
        {
          type: 'text',
          name: 'embedded_body',
          message: 'Embedded policy body (blank to clear):',
          initial: currentEmbeddedBody,
        },
        {
          type: (prev: Cli_Menu_Interactive_Unknown): Cli_Menu_Interactive_OptionalPromptType => ((typeof prev === 'string' && prev.trim() !== '') ? 'text' : null),
          name: 'last_updated',
          message: 'Embedded policy last updated (YYYY-MM-DD):',
          initial: (currentUpdated !== '') ? currentUpdated : new Date().toISOString().slice(0, 10),
          validate: validateLastUpdatedDate,
        },
        {
          type: 'text',
          name: 'policy_version',
          message: 'Policy version:',
          initial: current['policy_version'],
        },
        {
          type: 'text',
          name: 'allowed_origins',
          message: 'Allowed origins (comma-separated):',
          initial: current['allowed_origins'].join(', '),
        },
        {
          type: 'select',
          name: 'preset',
          message: 'Privacy preset:',
          initial: findChoiceIndex(presetValues, current['preset']),
          choices: bannerPresetChoices,
        },
        {
          type: 'select',
          name: 'default_mode',
          message: 'Default mode:',
          initial: findChoiceIndex(modeValues, current['default_mode']),
          choices: [
            {
              title: 'Opt-in',
              value: 'opt-in',
            },
            {
              title: 'Opt-out',
              value: 'opt-out',
            },
          ],
        },
        {
          type: 'select',
          name: 'unknown_region_mode',
          message: 'When visitor location is unknown:',
          initial: findChoiceIndex(modeValues, current['unknown_region_mode']),
          choices: [
            {
              title: 'Opt-in',
              value: 'opt-in',
            },
            {
              title: 'Opt-out',
              value: 'opt-out',
            },
          ],
        },
        {
          type: 'confirm',
          name: 'dismissible',
          message: 'Allow dismissal without a choice? (No dims and blocks the page)',
          initial: current['dismissible'],
        },
        {
          type: 'confirm',
          name: 'show_location',
          message: 'Show country and region codes?',
          initial: current['show_location'],
        },
        {
          type: 'number',
          name: 'consent_max_age_days',
          message: `Days a saved choice stays valid before the banner asks again (default ${defaultConsentMaxAgeDays}):`,
          initial: current['consent_max_age_days'],
          min: 1,
        },
        {
          type: 'select',
          name: 'reject_all_first_screen',
          message: 'Show Reject all on the first screen:',
          initial: rejectAllPlacements.indexOf(currentRejectAll['first_screen']),
          choices: [
            {
              title: 'Always',
              value: 'always',
            },
            {
              title: 'As required',
              value: 'as-required',
            },
            {
              title: 'Never',
              value: 'never',
            },
          ],
        },
        {
          type: 'select',
          name: 'reject_all_preferences',
          message: 'Show Reject all inside Preferences:',
          initial: rejectAllPlacements.indexOf(currentRejectAll['preferences']),
          choices: [
            {
              title: 'Always',
              value: 'always',
            },
            {
              title: 'As required',
              value: 'as-required',
            },
            {
              title: 'Never',
              value: 'never',
            },
          ],
        },
        {
          type: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_OptionalPromptType => ((values['reject_all_first_screen'] === 'as-required' || values['reject_all_preferences'] === 'as-required') ? 'text' : null),
          name: 'reject_all_regions',
          message: 'Opt-in regions that need Reject all (comma-separated, blank for all):',
          initial: (current['reject_all_regions'] ?? []).join(', '),
        },
        {
          type: 'confirm',
          name: 'opt_out_default_on',
          message: 'Start optional tags on for eligible opt-out visits?',
          initial: current['opt_out_default_on'],
        },
        {
          type: 'confirm',
          name: 'honor_gpc',
          message: 'Honor GPC?',
          initial: current['honor_gpc'],
        },
        {
          type: (_prev: Cli_Menu_Interactive_Unknown, values: Cli_Menu_Interactive_PromptResult): Cli_Menu_Interactive_OptionalPromptType => ((values['honor_gpc'] === false) ? 'text' : null),
          name: 'honor_gpc_regions',
          message: 'Honor GPC only in these regions (comma-separated, blank for none):',
          initial: '',
          onRender(this: Cli_Menu_Interactive_TextPromptState): Cli_Menu_Interactive_Void {
            // prompts submits `initial` for an empty answer, so the saved list is prefilled as editable text to let a blank answer clear it.
            if (this['firstRender'] === true) {
              Reflect.set(this, 'value', currentHonorGpcRegions);
              Reflect.set(this, 'cursor', currentHonorGpcRegions.length);
            }

            return;
          },
        },
        {
          type: 'text',
          name: 'tags',
          message: 'Tag keys (comma-separated):',
          initial: current['tags'].map((tag) => tag['key']).join(', '),
        },
      ]);

      if (edited === undefined) {
        continue;
      }

      const privacyUrl: Cli_Menu_Interactive_String = (typeof edited['privacy_policy_url'] === 'string') ? edited['privacy_policy_url'].trim() : '';
      const embeddedTitle: Cli_Menu_Interactive_String = (typeof edited['embedded_title'] === 'string') ? edited['embedded_title'].trim() : '';
      const embeddedBody: Cli_Menu_Interactive_String = (typeof edited['embedded_body'] === 'string') ? edited['embedded_body'].trim() : '';

      const lastUpdated: Cli_Menu_Interactive_String = (typeof edited['last_updated'] === 'string') ? edited['last_updated'].trim() : '';

      if (
        embeddedBody !== ''
        && lastUpdated === ''
        && (
          embeddedBody !== currentEmbeddedBody
          || embeddedTitle !== currentEmbeddedTitle
          || currentUpdated !== ''
        )
      ) {
        Logger.error('Provide the embedded policy update date.');
        continue;
      }

      if ((embeddedTitle !== '') !== (embeddedBody !== '')) {
        Logger.error('Both embedded privacy policy title and body must be provided together.');
        continue;
      }
      const tagKeys: Cli_Menu_Interactive_StringList = parseCommaList((typeof edited['tags'] === 'string') ? edited['tags'] : '');
      const updatedTags: Cli_Menu_Interactive_Tags = tagKeys.map((key) => {
        const existingTag: Cli_Menu_Interactive_OptionalTag = current['tags'].find((tag) => tag['key'] === key)
          ?? defaultTags.find((tag) => tag['key'] === key);

        return (existingTag !== undefined) ? { ...existingTag } : {
          key,
          label: key,
          description: `Optional ${key} tag.`,
        };
      });
      const updatedBanner: Cli_Menu_Interactive_Banner = {
        ...current,
        name: (typeof edited['name'] === 'string') ? edited['name'].trim() : current['name'],
        entity_name: (typeof edited['entity_name'] === 'string') ? edited['entity_name'].trim() : current['entity_name'],
        theme: (edited['theme'] as Cli_Menu_Interactive_Theme) ?? current['theme'],
        design: (edited['design'] as Cli_Menu_Interactive_Design) ?? current['design'],
        position: (edited['position'] as Cli_Menu_Interactive_Position) ?? current['position'],
        privacy_policy_url: (privacyUrl !== '') ? privacyUrl : undefined,
        preset: (edited['preset'] as Cli_Menu_Interactive_Preset) ?? current['preset'],
        dismissible: edited['dismissible'] !== false,
        show_location: edited['show_location'] === true,
        consent_max_age_days: (typeof edited['consent_max_age_days'] === 'number') ? edited['consent_max_age_days'] : current['consent_max_age_days'],
        reject_all: {
          first_screen: (typeof edited['reject_all_first_screen'] === 'string') ? edited['reject_all_first_screen'] as Cli_Menu_Interactive_RejectAllPlacement : currentRejectAll['first_screen'],
          preferences: (typeof edited['reject_all_preferences'] === 'string') ? edited['reject_all_preferences'] as Cli_Menu_Interactive_RejectAllPlacement : currentRejectAll['preferences'],
        },
        embedded_privacy_policy: (embeddedTitle !== '' && embeddedBody !== '') ? {
          title: embeddedTitle,
          body: embeddedBody,
          last_updated: (lastUpdated === '') ? undefined : lastUpdated,
        } : undefined,
        policy_version: (typeof edited['policy_version'] === 'string') ? edited['policy_version'].trim() : current['policy_version'],
        allowed_origins: parseCommaList((typeof edited['allowed_origins'] === 'string') ? edited['allowed_origins'] : current['allowed_origins'].join(', ')),
        default_mode: (edited['default_mode'] as Cli_Menu_Interactive_Mode) ?? current['default_mode'],
        unknown_region_mode: (edited['unknown_region_mode'] as Cli_Menu_Interactive_UnknownRegionMode) ?? current['unknown_region_mode'],
        opt_out_default_on: (typeof edited['opt_out_default_on'] === 'boolean') ? edited['opt_out_default_on'] : current['opt_out_default_on'],
        honor_gpc: (typeof edited['honor_gpc'] === 'boolean') ? edited['honor_gpc'] : current['honor_gpc'],
        tags: (updatedTags.length > 0) ? updatedTags : current['tags'],
      };

      if (typeof edited['reject_all_regions'] === 'string') {
        const editedRejectAllRegions: Cli_Menu_Interactive_StringList = parseCommaList(edited['reject_all_regions']);

        if (editedRejectAllRegions.length > 0) {
          Reflect.set(updatedBanner, 'reject_all_regions', editedRejectAllRegions);
        } else {
          Reflect.deleteProperty(updatedBanner, 'reject_all_regions');
        }
      }

      if (typeof edited['honor_gpc_regions'] === 'string') {
        const editedHonorGpcRegions: Cli_Menu_Interactive_StringList = parseCommaList(edited['honor_gpc_regions']);

        if (editedHonorGpcRegions.length > 0) {
          Reflect.set(updatedBanner, 'honor_gpc_regions', editedHonorGpcRegions);
        } else {
          Reflect.deleteProperty(updatedBanner, 'honor_gpc_regions');
        }
      }

      try {
        await saveConfigFile(configPath, {
          ...config,
          banners: config['banners'].map((banner) => ((banner['id'] === targetId) ? updatedBanner : banner)),
        });

        for (const warning of collectBannerWarnings(updatedBanner)) {
          Logger.warn(warning);
        }

        Logger.info(`Updated banner "${targetId}".`);
      } catch (error) {
        Logger.error(`Unable to update banner: ${formatError(error)}`);
      }

      continue;
    }

    if (action === 'remove') {
      const pick: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'select',
        name: 'id',
        message: 'Select banner to remove:',
        choices: [
          ...config['banners'].map((banner) => ({
            title: `${banner['id']} (${banner['name']})`,
            value: banner['id'],
          })),
          {
            title: chalk.dim('Go back'),
            value: '__back__',
          },
        ],
      });

      if (pick === undefined) {
        continue;
      }

      const targetId: Cli_Menu_Interactive_OptionalString = (typeof pick['id'] === 'string') ? pick['id'] : undefined;

      if (targetId === undefined || targetId === '__back__') {
        continue;
      }

      const confirmRemove: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'confirm',
        name: 'confirmed',
        message: `Remove banner "${targetId}"?`,
        initial: false,
      });

      if (confirmRemove === undefined || confirmRemove['confirmed'] !== true) {
        continue;
      }

      try {
        await saveConfigFile(configPath, {
          ...config,
          banners: config['banners'].filter((banner) => banner['id'] !== targetId),
        });

        Logger.info(`Removed banner "${targetId}".`);
      } catch (error) {
        Logger.error(`Unable to remove banner: ${formatError(error)}`);
      }

      continue;
    }

    if (action === 'snippet') {
      const defaultEndpoint: Cli_Menu_Interactive_String = resolveDefaultEndpoint(config, configPath) ?? 'https://consent.example.com';
      const bannerPick: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'select',
        name: 'id',
        message: 'Select banner:',
        choices: [
          ...config['banners'].map((banner) => ({
            title: `${banner['id']} (${banner['name']})`,
            value: banner['id'],
          })),
          {
            title: chalk.dim('Go back'),
            value: '__back__',
          },
        ],
      });

      if (
        bannerPick === undefined
        || typeof bannerPick['id'] !== 'string'
        || bannerPick['id'] === '__back__'
      ) {
        continue;
      }

      const endpointAnswer: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'text',
        name: 'endpoint',
        message: 'Hosted Worker HTTPS URL:',
        initial: defaultEndpoint,
      });
      const pick: Cli_Menu_Interactive_OptionalPromptResult = (endpointAnswer === undefined) ? undefined : {
        id: bannerPick['id'],
        endpoint: endpointAnswer['endpoint'],
      };

      if (
        pick !== undefined
        && typeof pick['id'] === 'string'
        && typeof pick['endpoint'] === 'string'
      ) {
        if (isValidHttpsUrl(pick['endpoint'].trim()) === false) {
          Logger.error('Endpoint must be a valid https:// URL (for example, https://consent.example.com).');
          continue;
        }

        const matchedBanner: Cli_Menu_Interactive_OptionalBanner = findBannerById(config, pick['id']);

        let tagIds: Cli_Menu_Interactive_StringList = defaultTags.map((tag) => tag['key']);

        if (matchedBanner !== undefined && matchedBanner['tags'].length > 0) {
          tagIds = matchedBanner['tags'].map((tag) => tag['key']);
        }

        process.stdout.write(`\n${buildSnippetText(pick['id'], pick['endpoint'].trim(), tagIds)}\n`);
      }
    }
  }

  return;
}

/**
 * Interactive - Run Consent Log Viewer.
 *
 * Interactive Back Office-grade consent log viewer with 30-day summary,
 * scannable table, interactive filters, browser history drill-down, and CSV export.
 *
 * @param {Cli_Menu_Interactive_Options} options - Options.
 *
 * @returns {Cli_Menu_Interactive_VoidPromise}
 *
 * @since 1.0.0
 */
async function runConsentLogViewer(options: Cli_Menu_Interactive_Options): Cli_Menu_Interactive_VoidPromise {
  let file: Cli_Menu_Interactive_OptionalString = options['file'];
  let endpoint: Cli_Menu_Interactive_OptionalString = options['endpoint'];
  const configDir: Cli_Menu_Interactive_OptionalString = (options['config'] !== undefined) ? dirname(resolve(options['config'])) : undefined;
  let token: Cli_Menu_Interactive_OptionalString = options['token'] ?? readEnvValue('COOKIEGATE_ADMIN_TOKEN', configDir);

  if (endpoint !== undefined) {
    if (token === undefined || token.trim() === '') {
      const tokenPrompt: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'password',
        name: 'token',
        message: 'ADMIN_TOKEN (masked):',
      });

      if (tokenPrompt === undefined) {
        return;
      }

      token = (typeof tokenPrompt['token'] === 'string' && tokenPrompt['token'].trim() !== '') ? tokenPrompt['token'].trim() : token;
    }
  }

  if (file === undefined && endpoint === undefined) {
    const sourceAnswer: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'select',
      name: 'source',
      message: chalk.cyan('Consent Logs'),
      choices: [
        {
          title: 'Local JSON File',
          value: 'file',
        },
        {
          title: 'Live Worker (/v1/admin/consents)',
          value: 'endpoint',
        },
        {
          title: chalk.dim('Go back'),
          value: 'back',
        },
      ],
    });

    if (sourceAnswer === undefined) {
      return;
    }

    const source: Cli_Menu_Interactive_OptionalString = (typeof sourceAnswer['source'] === 'string') ? sourceAnswer['source'] : undefined;

    if (source === undefined || source === 'back') {
      return;
    }

    if (source === 'file') {
      const filePrompt: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'text',
        name: 'file',
        message: 'Path to consent log JSON file:',
      });

      if (filePrompt === undefined) {
        return;
      }

      file = (typeof filePrompt['file'] === 'string') ? filePrompt['file'].trim() : undefined;
    } else {
      let defaultEndpoint: Cli_Menu_Interactive_OptionalString = undefined;

      if (options['config'] !== undefined) {
        try {
          const loadedConfig: Cli_Menu_Interactive_Config = await loadConfigFile(options['config']);

          defaultEndpoint = resolveDefaultEndpoint(loadedConfig, options['config']);
        } catch {
          // Leave initial endpoint empty when config cannot be read.
        }
      }

      const hasSavedToken: Cli_Menu_Interactive_Boolean = token !== undefined && token.trim() !== '';
      const remotePrompt: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts([
        {
          type: 'text',
          name: 'endpoint',
          message: 'Worker HTTPS URL:',
          ...((defaultEndpoint !== undefined) ? { initial: defaultEndpoint } : {}),
        },
        {
          type: (hasSavedToken === true) ? null : 'password',
          name: 'token',
          message: 'ADMIN_TOKEN (masked):',
        },
      ]);

      if (remotePrompt === undefined) {
        return;
      }

      endpoint = (typeof remotePrompt['endpoint'] === 'string') ? remotePrompt['endpoint'].trim() : undefined;
      token = (typeof remotePrompt['token'] === 'string' && remotePrompt['token'].trim() !== '') ? remotePrompt['token'].trim() : token;
    }
  }

  let allRecords: Cli_Menu_Interactive_Records = [];

  try {
    allRecords = await loadConsentRecords({
      config: options['config'],
      file,
      endpoint,
      token,
    });
  } catch (error) {
    Logger.error(`Unable to load consent logs: ${formatError(error)}`);

    return;
  }

  let filters: Cli_Menu_Interactive_Filters = {};
  let viewing: Cli_Menu_Interactive_Boolean = true;

  while (viewing === true) {
    const filtered: Cli_Menu_Interactive_Records = filterConsentRecords(allRecords, filters);
    const summary: Cli_Menu_Interactive_Summary = computeConsentSummary(filtered, new Date(), 30);
    const activeFilters: Cli_Menu_Interactive_StringList = [];

    if (filters['bannerId'] !== undefined) {
      activeFilters.push(`banner=${filters['bannerId']}`);
    }

    if (filters['from'] !== undefined) {
      activeFilters.push(`from=${filters['from']}`);
    }

    if (filters['to'] !== undefined) {
      activeFilters.push(`to=${filters['to']}`);
    }

    if (filters['method'] !== undefined) {
      activeFilters.push(`method=${filters['method']}`);
    }

    if (filters['reason'] !== undefined) {
      activeFilters.push(`reason=${filters['reason']}`);
    }

    if (filters['tag'] !== undefined && filters['state'] !== undefined) {
      activeFilters.push(`${filters['tag']}=${filters['state']}`);
    }

    if (filters['country'] !== undefined) {
      activeFilters.push(`country=${filters['country']}`);
    }

    if (filters['consentIdPrefix'] !== undefined) {
      activeFilters.push(`id=${filters['consentIdPrefix']}`);
    }

    process.stdout.write(`\n${formatSummaryText(summary)}`);

    if (activeFilters.length > 0) {
      process.stdout.write(`Active filters: ${activeFilters.join(', ')}\n`);
    }

    process.stdout.write(formatConsentTable(filtered));

    const nav: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'select',
      name: 'action',
      message: chalk.cyan(`Consent Logs (${filtered.length} matching)`),
      choices: [
        {
          title: 'Filter by Banner ID',
          value: 'banner',
        },
        {
          title: 'Filter by Date Range',
          value: 'date',
        },
        {
          title: 'Filter by Method / Reason',
          value: 'method',
        },
        {
          title: 'Filter by Tag (On/Off)',
          value: 'tag',
        },
        {
          title: 'Filter by Country',
          value: 'country',
        },
        {
          title: 'Drill Down by Consent ID Prefix',
          value: 'consent_id',
        },
        {
          title: 'Reset All Filters',
          value: 'reset',
        },
        {
          title: 'Export CSV',
          value: 'export',
        },
        {
          title: 'Banner Views by Week',
          value: 'shown',
        },
        {
          title: chalk.dim('Go back'),
          value: 'back',
        },
      ],
    });

    if (nav === undefined) {
      viewing = false;
      continue;
    }

    const action: Cli_Menu_Interactive_OptionalString = (typeof nav['action'] === 'string') ? nav['action'] : undefined;

    if (action === undefined || action === 'back') {
      viewing = false;
      continue;
    }

    if (action === 'reset') {
      filters = {};
      continue;
    }

    if (action === 'banner') {
      const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'text',
        name: 'bannerId',
        message: 'Banner ID (blank to clear):',
      });

      if (res === undefined) {
        continue;
      }

      filters = {
        ...filters,
        bannerId: (typeof res['bannerId'] === 'string' && res['bannerId'].trim() !== '') ? res['bannerId'].trim() : undefined,
      };
      continue;
    }

    if (action === 'date') {
      const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts([
        {
          type: 'text',
          name: 'from',
          message: 'From date (YYYY-MM-DD, blank to clear):',
        },
        {
          type: 'text',
          name: 'to',
          message: 'To date (YYYY-MM-DD, blank to clear):',
        },
      ]);

      if (res === undefined) {
        continue;
      }

      filters = {
        ...filters,
        from: (typeof res['from'] === 'string' && res['from'].trim() !== '') ? res['from'].trim() : undefined,
        to: (typeof res['to'] === 'string' && res['to'].trim() !== '') ? res['to'].trim() : undefined,
      };
      continue;
    }

    if (action === 'method') {
      const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts([
        {
          type: 'select',
          name: 'method',
          message: 'Select method:',
          choices: [
            {
              title: 'Any',
              value: '',
            },
            {
              title: 'Accept all',
              value: 'accept-all',
            },
            {
              title: 'Reject all',
              value: 'reject-all',
            },
            {
              title: 'Own choices (custom)',
              value: 'custom',
            },
            {
              title: 'Default',
              value: 'default',
            },
          ],
        },
        {
          type: 'select',
          name: 'reason',
          message: 'Select reason:',
          choices: [
            {
              title: 'Any',
              value: '__any__',
            },
            {
              title: 'Region default',
              value: 'region',
            },
            {
              title: 'GPC default',
              value: 'gpc',
            },
            {
              title: 'New choice added',
              value: 'new-choice-added',
            },
            {
              title: 'Asked again',
              value: 'asked-again',
            },
            {
              title: 'Not all accepted',
              value: 'not-all-accepted',
            },
          ],
        },
      ]);

      if (res === undefined) {
        continue;
      }

      const isValidMethod: Cli_Menu_Interactive_Boolean = res['method'] === 'accept-all'
        || res['method'] === 'reject-all'
        || res['method'] === 'custom'
        || res['method'] === 'default';
      const isValidReason: Cli_Menu_Interactive_Boolean = res['reason'] === 'region'
        || res['reason'] === 'gpc'
        || res['reason'] === 'new-choice-added'
        || res['reason'] === 'asked-again'
        || res['reason'] === 'not-all-accepted';

      filters = {
        ...filters,
        method: (isValidMethod === true) ? res['method'] as Cli_Menu_Interactive_Method : undefined,
        reason: (isValidReason === true) ? res['reason'] as Cli_Menu_Interactive_Reason : undefined,
      };
      continue;
    }

    if (action === 'tag') {
      const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts([
        {
          type: 'text',
          name: 'tag',
          message: 'Tag key (e.g. google_analytics):',
        },
        {
          type: 'select',
          name: 'state',
          message: 'State:',
          choices: [
            {
              title: 'On',
              value: 'on',
            },
            {
              title: 'Off',
              value: 'off',
            },
          ],
        },
      ]);

      if (res === undefined) {
        continue;
      }

      filters = {
        ...filters,
        tag: (typeof res['tag'] === 'string' && res['tag'].trim() !== '') ? res['tag'].trim() : undefined,
        state: (res['state'] === 'on' || res['state'] === 'off') ? res['state'] : undefined,
      };
      continue;
    }

    if (action === 'country') {
      const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'text',
        name: 'country',
        message: 'Country or Country-Region (e.g. US or US-CA):',
      });

      if (res === undefined) {
        continue;
      }

      filters = {
        ...filters,
        country: (typeof res['country'] === 'string' && res['country'].trim() !== '') ? res['country'].trim() : undefined,
      };
      continue;
    }

    if (action === 'consent_id') {
      const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'text',
        name: 'prefix',
        message: 'Consent ID prefix (8-char or full UUID):',
      });

      if (res === undefined) {
        continue;
      }

      filters = {
        ...filters,
        consentIdPrefix: (typeof res['prefix'] === 'string' && res['prefix'].trim() !== '') ? res['prefix'].trim() : undefined,
      };
      continue;
    }

    if (action === 'export') {
      const defaultName: Cli_Menu_Interactive_String = `consent-log-${new Date().toISOString().slice(0, 10)}.csv`;
      const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
        type: 'text',
        name: 'output',
        message: 'CSV output file path:',
        initial: defaultName,
      });

      if (
        res !== undefined
        && typeof res['output'] === 'string'
        && res['output'].trim() !== ''
      ) {
        const csv: Cli_Menu_Interactive_String = exportConsentRecordsCsv(filtered, collectTagKeys(filtered));
        const target: Cli_Menu_Interactive_String = resolve(res['output'].trim());

        await writeFile(target, csv, 'utf8');

        Logger.info(`Exported ${filtered.length} record(s) to ${target}.`);
      }
    }

    if (action === 'shown') {
      if (file !== undefined) {
        Logger.warn('Banner Views by Week needs a live Worker. For a local file, run "npx cookiegate logs shown --file <path>". The file must contain { events: [...], records: [...] }.');
        continue;
      }

      if (
        filters['method'] !== undefined
        || filters['reason'] !== undefined
        || filters['tag'] !== undefined
        || filters['country'] !== undefined
        || filters['consentIdPrefix'] !== undefined
      ) {
        Logger.warn('This report uses only the banner ID and date filters.');
      }

      try {
        const weeks: Cli_Menu_Interactive_ShownWeeks = await loadBannerShownWeeks({
          config: options['config'],
          endpoint,
          token,
          bannerId: filters['bannerId'],
          from: filters['from'],
          to: filters['to'],
        });

        process.stdout.write(`\n${formatBannerShownTable(weeks)}`);
      } catch (error) {
        Logger.error(`Unable to load banner views: ${formatError(error)}`);
      }
    }
  }

  return;
}

/**
 * Interactive - Run Settings Menu.
 *
 * Updates worker_name, base_domain, both retention settings, and max_records.
 * Validates all global settings before persisting config.json.
 *
 * @param {Cli_Menu_Interactive_String} configPath - Config path.
 *
 * @returns {Cli_Menu_Interactive_VoidPromise}
 *
 * @since 1.0.0
 */
async function runSettingsMenu(configPath: Cli_Menu_Interactive_String): Cli_Menu_Interactive_VoidPromise {
  const config: Cli_Menu_Interactive_Config = await loadOrCreateConfig(configPath);
  const res: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts([
    {
      type: 'text',
      name: 'worker_name',
      message: 'Worker name:',
      initial: config['settings']['worker_name'],
    },
    {
      type: 'text',
      name: 'base_domain',
      message: 'Custom domain (e.g. consent.example.com), or leave empty to use your free workers.dev address:',
      initial: config['settings']['base_domain'] ?? '',
    },
    {
      type: 'number',
      name: 'log_retention_days',
      message: 'Log retention days (default 365):',
      initial: config['settings']['log_retention_days'],
    },
    {
      type: 'number',
      name: 'banner_shown_retention_days',
      message: 'Banner view retention days (default 90, max 395):',
      initial: config['settings']['banner_shown_retention_days'],
    },
    {
      type: 'number',
      name: 'max_records',
      message: 'Max retained records (default 20000):',
      initial: config['settings']['max_records'],
    },
  ]);

  if (res === undefined) {
    return;
  }

  const retention: Cli_Menu_Interactive_Number = (typeof res['log_retention_days'] === 'number') ? res['log_retention_days'] : config['settings']['log_retention_days'];
  const bannerShownRetention: Cli_Menu_Interactive_Number = (typeof res['banner_shown_retention_days'] === 'number') ? res['banner_shown_retention_days'] : config['settings']['banner_shown_retention_days'];
  const maxRecords: Cli_Menu_Interactive_Number = (typeof res['max_records'] === 'number') ? res['max_records'] : config['settings']['max_records'];
  const baseDomainRaw: Cli_Menu_Interactive_String = (typeof res['base_domain'] === 'string') ? res['base_domain'].trim() : (config['settings']['base_domain'] ?? '');

  try {
    await saveConfigFile(configPath, {
      ...config,
      settings: {
        worker_name: (typeof res['worker_name'] === 'string') ? res['worker_name'].trim() : config['settings']['worker_name'],
        base_domain: (baseDomainRaw !== '') ? baseDomainRaw : undefined,
        log_retention_days: retention,
        banner_shown_retention_days: bannerShownRetention,
        max_records: maxRecords,
      },
    });

    Logger.info('Updated CookieGate settings.');
  } catch (error) {
    Logger.error(`Unable to save settings: ${formatError(error)}`);
  }

  return;
}

/**
 * Interactive - Pick Or Create Worker Config.
 *
 * Lists discovered worker folders by name (marking the current one), an option
 * to create a new named XDG worker folder, and Exit at startup or Go back when
 * switching away from the current worker folder.
 *
 * @param {Cli_Menu_Interactive_StringList} configDirs          - Config dirs.
 * @param {Cli_Menu_Interactive_String}     [currentConfigPath] - Current config path.
 *
 * @returns {Promise<Cli_Menu_Interactive_OptionalString>}
 *
 * @since 1.0.0
 */
async function pickOrCreateWorkerConfig(configDirs: Cli_Menu_Interactive_StringList, currentConfigPath?: Cli_Menu_Interactive_String): Cli_Menu_Interactive_OptionalStringPromise {
  const pick: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
    type: 'select',
    name: 'target',
    message: chalk.cyan('Select a worker folder'),
    choices: [
      ...configDirs.map((dir) => {
        const configPath: Cli_Menu_Interactive_String = join(dir, CONFIG_FILE_NAME);
        const folderName: Cli_Menu_Interactive_OptionalString = getWorkerFolderName(configPath);
        const label: Cli_Menu_Interactive_String = (folderName === undefined) ? configPath : `${folderName} (${dir})`;
        const current: Cli_Menu_Interactive_Boolean = currentConfigPath !== undefined && resolve(currentConfigPath) === resolve(configPath);

        return {
          title: (current === true) ? `${label} (current)` : label,
          value: configPath,
        };
      }),
      {
        title: '+ Create new worker folder',
        value: '__create__',
      },
      {
        title: chalk.dim((currentConfigPath === undefined) ? 'Exit' : 'Go back'),
        value: '__back__',
      },
    ],
  });

  if (
    pick === undefined
    || typeof pick['target'] !== 'string'
    || pick['target'] === '__back__'
  ) {
    return undefined;
  }

  if (pick['target'] !== '__create__') {
    return pick['target'];
  }

  const folderAnswer: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
    type: 'text',
    name: 'folderName',
    message: 'New worker folder name (for example, client-a):',
    validate: (value) => {
      if (typeof value !== 'string' || Bootstrap.isValidConfigSubdirName(value.trim()) === false) {
        return workerFolderNameRule;
      }

      try {
        const candidateConfig: Cli_Menu_Interactive_String = join(Bootstrap.getConfigSubdirPath(APP_NAME, value.trim()), CONFIG_FILE_NAME);

        if (existsSync(candidateConfig) === true) {
          return `Worker folder "${value.trim()}" already exists.`;
        }
      } catch (error) {
        return formatError(error);
      }

      return true;
    },
  });

  if (folderAnswer === undefined || typeof folderAnswer['folderName'] !== 'string') {
    return undefined;
  }

  try {
    const createdPath: Cli_Menu_Interactive_String = createWorkerFolder(folderAnswer['folderName'].trim());

    Logger.info(`Created worker folder config at "${createdPath}".`);

    return createdPath;
  } catch (error) {
    Logger.error(`Unable to create worker folder: ${formatError(error)}`);

    return undefined;
  }
}

/**
 * Interactive - Manage Worker Folders.
 *
 * Opens the worker folder management submenu for moving old root config
 * files, renaming a worker folder, or deleting a folder with confirmation.
 *
 * @param {Cli_Menu_Interactive_String} activeConfigPath - Active config path.
 *
 * @returns {Cli_Menu_Interactive_OptionalStringPromise}
 *
 * @since 1.1.0
 */
async function manageWorkerFolders(activeConfigPath: Cli_Menu_Interactive_String): Cli_Menu_Interactive_OptionalStringPromise {
  const legacyPresent: Cli_Menu_Interactive_Boolean = hasLegacyRootConfig();
  const actionChoice: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
    type: 'select',
    name: 'action',
    message: chalk.cyan('Manage Worker Folders'),
    choices: [
      {
        title: (legacyPresent === true) ? 'Move Old Config Files into a Worker Folder (old files found)' : 'Move Old Config Files into a Worker Folder',
        value: 'migrate',
      },
      {
        title: 'Rename Worker Folder',
        value: 'rename',
      },
      {
        title: 'Delete Worker Folder',
        value: 'delete',
      },
      {
        title: chalk.dim('Go back'),
        value: 'back',
      },
    ],
  });

  if (
    actionChoice === undefined
    || typeof actionChoice['action'] !== 'string'
    || actionChoice['action'] === 'back'
  ) {
    return undefined;
  }

  const action: Cli_Menu_Interactive_String = actionChoice['action'];

  if (action === 'migrate') {
    if (legacyPresent === false) {
      Logger.info('No old config files found to move.');

      return undefined;
    }

    const targetAnswer: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'text',
      name: 'targetFolder',
      message: 'Worker folder to move the old files into:',
      initial: DEFAULT_WORKER_FOLDER,
      validate: (value) => {
        if (typeof value !== 'string' || Bootstrap.isValidConfigSubdirName(value.trim()) === false) {
          return workerFolderNameRule;
        }

        try {
          Bootstrap.getConfigSubdirPath(APP_NAME, value.trim());
        } catch (error) {
          return formatError(error);
        }

        return true;
      },
    });

    if (targetAnswer === undefined || typeof targetAnswer['targetFolder'] !== 'string') {
      return undefined;
    }

    try {
      const result: Cli_Menu_Interactive_MigrateResult = migrateLegacyRootConfig(targetAnswer['targetFolder'].trim());

      if (result['moved'].length > 0) {
        Logger.info(`Moved ${result['moved'].join(', ')} into "${result['targetPath']}".`);
      }

      if (result['skipped'].length > 0) {
        Logger.warn(getMigrateSkippedMessage(result));
      }

      if (result['moved'].length === 0 && result['skipped'].length === 0) {
        Logger.info('No old config files found to move.');

        return undefined;
      }

      const migratedConfig: Cli_Menu_Interactive_String = join(result['targetPath'], CONFIG_FILE_NAME);

      if (existsSync(migratedConfig) === true) {
        if (resolve(migratedConfig) !== resolve(activeConfigPath)) {
          Logger.info(`Switched active worker config to "${migratedConfig}".`);
        }

        return migratedConfig;
      }

      return undefined;
    } catch (error) {
      Logger.error(`Unable to move old config files: ${formatError(error)}`);

      return undefined;
    }
  }

  const folders: Cli_Menu_Interactive_StringList = listWorkerFolders();

  if (folders.length === 0) {
    Logger.info('No named worker folders found.');

    return undefined;
  }

  if (action === 'rename') {
    const pickFolder: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'select',
      name: 'folderDir',
      message: chalk.cyan('Select a worker folder to rename'),
      choices: folders.map((folderDir) => ({
        title: `${basename(folderDir)} (${folderDir})`,
        value: folderDir,
      })),
    });

    if (pickFolder === undefined || typeof pickFolder['folderDir'] !== 'string') {
      return undefined;
    }

    const oldFolderDir: Cli_Menu_Interactive_String = pickFolder['folderDir'];
    const oldName: Cli_Menu_Interactive_String = basename(oldFolderDir);
    const newNameAnswer: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'text',
      name: 'newName',
      message: `New name for "${oldName}":`,
      validate: (value) => {
        if (typeof value !== 'string' || Bootstrap.isValidConfigSubdirName(value.trim()) === false) {
          return workerFolderNameRule;
        }

        if (value.trim() === oldName) {
          return `Folder is already named "${oldName}".`;
        }

        try {
          const candidateDir: Cli_Menu_Interactive_String = Bootstrap.getConfigSubdirPath(APP_NAME, value.trim());

          if (existsSync(candidateDir) === true) {
            return `Worker folder "${value.trim()}" already exists.`;
          }
        } catch (error) {
          return formatError(error);
        }

        return true;
      },
    });

    if (newNameAnswer === undefined || typeof newNameAnswer['newName'] !== 'string') {
      return undefined;
    }

    const newName: Cli_Menu_Interactive_String = newNameAnswer['newName'].trim();

    try {
      const newDir: Cli_Menu_Interactive_String = renameWorkerFolder(oldName, newName);

      Logger.info(`Renamed worker folder "${oldName}" to "${newName}" at "${newDir}".`);

      if (dirname(resolve(activeConfigPath)) === resolve(oldFolderDir)) {
        const renamedConfig: Cli_Menu_Interactive_String = join(newDir, CONFIG_FILE_NAME);

        if (resolve(renamedConfig) !== resolve(activeConfigPath)) {
          Logger.info(`Switched active worker config to "${renamedConfig}".`);
        }

        return renamedConfig;
      }

      return undefined;
    } catch (error) {
      Logger.error(`Unable to rename worker folder: ${formatError(error)}`);

      return undefined;
    }
  }

  if (action === 'delete') {
    const pickFolder: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'select',
      name: 'folderDir',
      message: chalk.cyan('Select a worker folder to delete'),
      choices: folders.map((folderDir) => ({
        title: (dirname(resolve(activeConfigPath)) === resolve(folderDir)) ? `${basename(folderDir)} (${folderDir}) (current)` : `${basename(folderDir)} (${folderDir})`,
        value: folderDir,
      })),
    });

    if (pickFolder === undefined || typeof pickFolder['folderDir'] !== 'string') {
      return undefined;
    }

    const targetFolderDir: Cli_Menu_Interactive_String = pickFolder['folderDir'];
    const targetName: Cli_Menu_Interactive_String = basename(targetFolderDir);
    const confirmAnswer: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'confirm',
      name: 'confirmed',
      message: getDeleteWorkerFolderPrompt(targetName, dirname(resolve(activeConfigPath)) === resolve(targetFolderDir)),
      initial: false,
    });

    if (confirmAnswer === undefined || confirmAnswer['confirmed'] !== true) {
      Logger.warn('Deletion cancelled.');

      return undefined;
    }

    try {
      deleteWorkerFolder(targetName);

      Logger.info(`Deleted worker folder "${targetName}".`);

      if (dirname(resolve(activeConfigPath)) === resolve(targetFolderDir)) {
        const remainingConfigs: Cli_Menu_Interactive_StringList = discoverConfigDirs();
        const nextConfigPath: Cli_Menu_Interactive_String = resolveActiveConfigPath();

        if (remainingConfigs.length === 0) {
          Logger.info(`No configs remaining. Created a fresh "${DEFAULT_WORKER_FOLDER}" config at "${nextConfigPath}".`);
        } else {
          Logger.info(`Switched active worker config to "${nextConfigPath}".`);
        }

        return nextConfigPath;
      }

      return undefined;
    } catch (error) {
      Logger.error(`Unable to delete worker folder: ${formatError(error)}`);

      return undefined;
    }
  }

  return undefined;
}

/**
 * Interactive - Menu.
 *
 * Launches the interactive CookieGate menu with worker folder selection,
 * Banner CRUD, Consent Logs, Settings, and Deploy (which validates config.json
 * and generates wrangler.toml before uploading).
 *
 * @param {Cli_Menu_Interactive_Options} [options] - Options.
 *
 * @returns {Cli_Menu_Interactive_VoidPromise}
 *
 * @since 1.0.0
 */
export async function interactiveMenu(options: Cli_Menu_Interactive_Options = {}): Cli_Menu_Interactive_VoidPromise {
  const version: Cli_Menu_Interactive_String = getPackageVersion();
  const header: Cli_Menu_Interactive_String = CLIHeader.render([
    chalk.yellowBright.bold(`CookieGate v${version}`),
    chalk.dim('A CBN Ventures Creation'),
  ], {
    align: 'center',
    marginBottom: 1,
    marginTop: 0,
    paddingX: 1,
    paddingY: 0,
    style: 'round',
    width: 50,
  });

  process.stdout.write(`${header}\n`);

  let configPath: Cli_Menu_Interactive_OptionalString = options['config'];

  if (configPath === undefined) {
    const discovered: Cli_Menu_Interactive_StringList = options['configDirs'] ?? discoverConfigDirs();

    if (discovered.length > 1) {
      configPath = await pickOrCreateWorkerConfig(discovered);
    } else if (discovered.length === 1 && discovered[0] !== undefined) {
      configPath = join(discovered[0], CONFIG_FILE_NAME);
    } else {
      configPath = resolveActiveConfigPath();
    }
  }

  if (configPath === undefined) {
    return;
  }

  loadEnvForConfig(dirname(resolve(configPath)));

  let running: Cli_Menu_Interactive_Boolean = true;

  while (running === true) {
    const choice: Cli_Menu_Interactive_OptionalPromptResult = await askPrompts({
      type: 'select',
      name: 'section',
      message: chalk.cyan(`What would you like to do? (${configPath})`),
      choices: [
        {
          title: 'Manage Banners',
          value: 'banners',
        },
        {
          title: 'Consent Logs',
          value: 'logs',
        },
        {
          title: 'Settings',
          value: 'settings',
        },
        {
          title: 'Deploy',
          value: 'deploy',
        },
        {
          title: 'Switch Worker Folder',
          value: 'switch-worker',
        },
        {
          title: 'Manage Worker Folders',
          value: 'manage-workers',
        },
        {
          title: 'Exit',
          value: 'exit',
        },
      ],
    });

    if (choice === undefined) {
      running = false;
      continue;
    }

    const section: Cli_Menu_Interactive_OptionalString = (typeof choice['section'] === 'string') ? choice['section'] : undefined;

    if (section === undefined || section === 'exit') {
      running = false;
      continue;
    }

    if (section === 'banners') {
      await runManageBannersMenu(configPath);
    } else if (section === 'logs') {
      await runConsentLogViewer({
        ...options,
        config: configPath,
      });
    } else if (section === 'settings') {
      await runSettingsMenu(configPath);
    } else if (section === 'deploy') {
      try {
        await deploy(configPath, true);
      } catch (error) {
        Logger.error(`Deploy failed: ${formatError(error)}`);
      }
    } else if (section === 'switch-worker') {
      const nextPath: Cli_Menu_Interactive_OptionalString = await pickOrCreateWorkerConfig(discoverConfigDirs(), configPath);

      if (nextPath !== undefined) {
        configPath = nextPath;
        loadEnvForConfig(dirname(resolve(configPath)));
      }
    } else if (section === 'manage-workers') {
      const nextPath: Cli_Menu_Interactive_OptionalString = await manageWorkerFolders(configPath);

      if (nextPath !== undefined) {
        configPath = nextPath;
        loadEnvForConfig(dirname(resolve(configPath)));
      }
    }
  }

  return;
}

/**
 * Interactive - Run Tui.
 *
 * Convenience alias for interactiveMenu preserved for direct callers and tests.
 * Delegates straight to the multi-worker interactive menu entry point.
 *
 * @param {Cli_Menu_Interactive_Options} [options] - Options.
 *
 * @returns {Cli_Menu_Interactive_VoidPromise}
 *
 * @since 1.0.0
 */
export async function runTui(options: Cli_Menu_Interactive_Options = {}): Cli_Menu_Interactive_VoidPromise {
  await interactiveMenu(options);

  return;
}
