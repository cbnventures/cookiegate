import {
  BlogPreview,
  Canvas,
  Features,
  InstallStrip,
  Showcase,
  Spotlight,
  TerminalFrame,
} from '@cbnventures/docusaurus-preset-nova/blocks';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import Translate, { translate } from '@docusaurus/Translate';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';

import styles from './index.module.css';

import type {
  Pages_Index_FrameMarkers,
  Pages_Index_Home_Returns,
  Pages_Index_Home_Shots,
  Pages_Index_PromptMarkers,
  Pages_Index_TerminalLineTone_FirstCharacter,
  Pages_Index_TerminalLineTone_Line,
  Pages_Index_TerminalLineTone_Returns,
} from '../types/pages/index.d.ts';

/**
 * Pages - Prompt Markers.
 *
 * First characters printed by interactive prompts before a question or choice.
 * Keeps simulated CLI output aligned with real terminal styling.
 *
 * @since 0.0.0
 */
const promptMarkers: Pages_Index_PromptMarkers = [
  '❯',
  '?',
  '✔',
];

/**
 * Pages - Frame Markers.
 *
 * Box-drawing characters used by the CookieGate CLI header and dividers.
 * Renders chrome lines in the muted terminal tone.
 *
 * @since 0.0.0
 */
const frameMarkers: Pages_Index_FrameMarkers = [
  '╭',
  '│',
  '╰',
  '─',
];

/**
 * Pages - Terminal Line Tone.
 *
 * Selects the theme CSS class for a single line of CLI output.
 * Avoids runtime ANSI parsing while preserving readable terminal hierarchy.
 *
 * @param {Pages_Index_TerminalLineTone_Line} line - Line.
 *
 * @returns {Pages_Index_TerminalLineTone_Returns}
 *
 * @since 0.0.0
 */
function terminalLineTone(line: Pages_Index_TerminalLineTone_Line): Pages_Index_TerminalLineTone_Returns {
  if (line.startsWith('INFO') === true) {
    return 'nova-terminal-frame-line-info';
  }

  const firstCharacter: Pages_Index_TerminalLineTone_FirstCharacter = line.slice(0, 1);

  if (promptMarkers.includes(firstCharacter) === true) {
    return 'nova-terminal-frame-line-prompt';
  }

  if (frameMarkers.includes(firstCharacter) === true) {
    return 'nova-terminal-frame-line-muted';
  }

  if (line.startsWith(' ⛅️') === true) {
    return 'nova-terminal-frame-line-muted';
  }

  if (line.endsWith(':') === true) {
    return 'nova-terminal-frame-line-heading';
  }

  return 'nova-terminal-frame-line-body';
}

/**
 * Pages - Home.
 *
 * Composes the CookieGate landing page using the hero canvas, install strip,
 * feature grid, interactive CLI showcase, and recent blog posts.
 *
 * @returns {Pages_Index_Home_Returns}
 *
 * @since 0.0.0
 */
function Home(): Pages_Index_Home_Returns {
  const shots: Pages_Index_Home_Shots = [
    {
      key: 'banners',
      label: translate({
        id: 'homepage.showcase.banners.label',
        message: 'Banners',
        description: 'Tab label for the Banners showcase workflow.',
      }),
      heading: translate({
        id: 'homepage.showcase.banners.heading',
        message: 'Add a banner and print its embed tag',
        description: 'Heading for the Banners showcase workflow.',
      }),
      description: (
        <Translate
          id="homepage.showcase.banners.description"
          description="Description of adding a banner and printing its embed snippet."
          values={{
            configFile: <code>config.json</code>,
            snippetCmd: <code>npx cookiegate snippet</code>,
          }}
        >
          {'Configure per-banner origins, designs, and privacy policies in {configFile}, then print a ready-to-paste host listener and deferred script tag with {snippetCmd}.'}
        </Translate>
      ),
      linkTo: '/docs/features/connecting-sites/',
      linkLabel: translate({
        id: 'homepage.showcase.banners.linkLabel',
        message: 'Connect a Site',
        description: 'Link label for the Connecting Sites documentation page.',
      }),
      alt: translate({
        id: 'homepage.showcase.banners.alt',
        message: 'Adding a CookieGate banner and printing its embed snippet',
        description: 'Accessible label for the Banners CLI terminal frame.',
      }),
      terminalTitle: 'cookiegate — npx cookiegate snippet — 80×24',
      output: [
        '$ npx cookiegate banner add --id docs-site --name "Docs" \\',
        '    --entity-name "Example Org" \\',
        '    --origin https://docs.example.com \\',
        '    --privacy-url https://example.com/privacy',
        'INFO Added banner "docs-site".',
        '',
        '$ npx cookiegate snippet --banner-id docs-site',
        '<script>',
        '  window.CookieGateOptions = {',
        '    onChange: function (state) {',
        '      window.setTagEnabled("google_analytics", state.choices["google_analytics"] === true);',
        '      window.setTagEnabled("microsoft_clarity", state.choices["microsoft_clarity"] === true);',
        '    }',
        '  };',
        '</script>',
        '<script src="https://consent.example.com/v1/banner.js"',
        '  data-banner-id="docs-site" referrerpolicy="no-referrer" defer></script>',
      ].join('\n'),
    },
    {
      key: 'cli',
      label: translate({
        id: 'homepage.showcase.cli.label',
        message: 'CLI',
        description: 'Tab label for the CLI showcase workflow.',
      }),
      heading: translate({
        id: 'homepage.showcase.cli.heading',
        message: 'One menu for every worker and banner',
        description: 'Heading for the interactive CLI showcase workflow.',
      }),
      description: (
        <Translate
          id="homepage.showcase.cli.description"
          description="Description of the interactive CookieGate CLI menu."
          values={{
            cliCmd: <code>npx cookiegate</code>,
          }}
        >
          {'Run {cliCmd} with no arguments to pick a worker folder, edit banners, inspect 30-day consent summaries, or deploy straight to Cloudflare.'}
        </Translate>
      ),
      linkTo: '/docs/reference/cli/',
      linkLabel: translate({
        id: 'homepage.showcase.cli.linkLabel',
        message: 'Read the CLI Reference',
        description: 'Link label for the CLI Reference documentation page.',
      }),
      alt: translate({
        id: 'homepage.showcase.cli.alt',
        message: 'CookieGate interactive terminal menu',
        description: 'Accessible label for the interactive CLI terminal frame.',
      }),
      terminalTitle: 'cookiegate — npx cookiegate — 80×24',
      output: [
        '╭────────────────────────────────────────────────╮',
        '│                   CookieGate                   │',
        '│            A CBN Ventures Creation             │',
        '╰────────────────────────────────────────────────╯',
        '',
        '? What would you like to do? › - Use arrow-keys. Return to submit.',
        '❯   Manage Banners',
        '    Consent Logs',
        '    Settings',
        '    Deploy',
        '    Switch Worker Folder',
        '    Manage Worker Folders',
        '    Exit',
      ].join('\n'),
    },
    {
      key: 'deploy',
      label: translate({
        id: 'homepage.showcase.deploy.label',
        message: 'Deploy',
        description: 'Tab label for the Deploy showcase workflow.',
      }),
      heading: translate({
        id: 'homepage.showcase.deploy.heading',
        message: 'One command to provision and deploy',
        description: 'Heading for the Deploy showcase workflow.',
      }),
      description: (
        <Translate
          id="homepage.showcase.deploy.description"
          description="Description of provisioning and deploying CookieGate to Cloudflare Workers."
          values={{
            kvNamespace: <code>CONSENT_LOGS</code>,
            adminToken: <code>ADMIN_TOKEN</code>,
          }}
        >
          {'Deploy verifies your Cloudflare token and zone, creates the {kvNamespace} KV namespace, bundles your config into the Worker, attaches your custom domain, and syncs {adminToken}.'}
        </Translate>
      ),
      linkTo: '/docs/getting-started/deployment/',
      linkLabel: translate({
        id: 'homepage.showcase.deploy.linkLabel',
        message: 'Deploy to Cloudflare',
        description: 'Link label for the Deployment documentation page.',
      }),
      alt: translate({
        id: 'homepage.showcase.deploy.alt',
        message: 'Deploying a CookieGate Worker to Cloudflare from the CLI',
        description: 'Accessible label for the Deploy CLI terminal frame.',
      }),
      terminalTitle: 'cookiegate — npx cookiegate deploy — 80×26',
      output: [
        '$ npx cookiegate deploy',
        'INFO Validating config.json...',
        'INFO Checking Cloudflare authentication...',
        'INFO Authenticated with Cloudflare.',
        'INFO Verifying Cloudflare zone and API token permissions...',
        'INFO Ensuring CONSENT_LOGS KV namespace...',
        'INFO Generating wrangler.toml and bundled Worker config...',
        'INFO Deploying CookieGate Worker via Wrangler...',
        ' ⛅️ wrangler',
        '────────────',
        'Uploaded cookiegate',
        'INFO ADMIN_TOKEN secret synced to Worker.',
        'INFO Deploy complete: https://consent.example.com (2 banner(s)).',
      ].join('\n'),
    },
  ];

  return (
    <Layout
      description={translate({
        id: 'homepage.meta.description',
        message: 'Self-hosted Cloudflare Workers cookie and consent banner for any website with CIPA script gating, GPC handling, and privacy-safe KV logs',
        description: 'Homepage meta description for search engines and social previews.',
      })}
    >
      <Head>
        <title>
          {translate({
            id: 'homepage.meta.title',
            message: 'CookieGate - One Worker for Every Consent Banner',
            description: 'Homepage browser title.',
          })}
        </title>
      </Head>
      <Canvas container="full" className={styles['hero']}>
        <div className={styles['heroInner']}>
          <div className={styles['heroContent']}>
            <p className="nova-hero-eyebrow">
              <Translate id="homepage.hero.eyebrow" description="Short eyebrow label above the homepage headline.">
                Self-Hosted Cookie Consent
              </Translate>
            </p>
            <Heading as="h1" className={`nova-hero-heading ${styles['heroHeading']}`}>
              <Translate id="homepage.hero.title" description="Primary homepage headline.">
                One Worker for every consent banner.
              </Translate>
            </Heading>
            <p className="nova-hero-tagline">
              <Translate id="homepage.hero.tagline" description="Homepage summary explaining self-hosted CookieGate banners and privacy defaults.">
                Host lightweight consent banners for all your websites on your own Cloudflare account. Optional scripts start off by default, Global Privacy Control works automatically, and privacy-safe consent logs live in your own KV namespace with zero third-party SaaS scripts.
              </Translate>
            </p>
            <div className={`nova-hero-actions ${styles['heroActions']}`}>
              <Link className="nova-cta-primary" to="/docs/getting-started/quick-start/">
                <Translate id="homepage.hero.getStarted" description="Primary call to action linking to the Quick Start guide.">
                  Get Started
                </Translate>
              </Link>
              <Link className="nova-cta-secondary" to="/docs/overview/">
                <Translate id="homepage.hero.learnMore" description="Secondary call to action linking to the Overview page.">
                  Learn More
                </Translate>
              </Link>
            </div>
          </div>
          <div className={styles['termWrap']} aria-hidden="true">
            <div className={styles['term']}>
              <div className={styles['termBar']}>
                <span className={`${styles['termDot']} ${styles['termDotRed']}`} />
                <span className={`${styles['termDot']} ${styles['termDotYellow']}`} />
                <span className={`${styles['termDot']} ${styles['termDotGreen']}`} />
                <span className={styles['termTitle']}>terminal</span>
              </div>
              <div className={styles['termBody']}>
                <span className={styles['termLine']}><span className={styles['termDim']}># Before — rented SaaS consent script</span></span>
                <span className={styles['termLine']}>
                  Script:
                  {' '}
                  <span className={styles['termExposed']}>cdn.third-party-cmp.com/banner.js (180 KB + per-domain fee)</span>
                </span>
                <span className={styles['termLine']}>&nbsp;</span>
                <span className={styles['termLine']}><span className={styles['termDim']}># After — one Worker you own on Cloudflare</span></span>
                <span className={styles['termLine']}>$ npx cookiegate worker create main</span>
                <span className={styles['termLine']}>
                  <span className={styles['termDim']}>INFO</span>
                  {' '}
                  Created worker folder &quot;main&quot;.
                </span>
                <span className={styles['termLine']}>&nbsp;</span>
                <span className={styles['termLine']}>$ npx cookiegate deploy --worker main</span>
                <span className={styles['termLine']}><span className={styles['termDim']}>&hellip;</span></span>
                <span className={styles['termLine']}>
                  <span className={styles['termDim']}>INFO</span>
                  {' '}
                  Deploy complete:
                  {' '}
                  <span className={styles['termSafe']}>https://consent.example.com</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </Canvas>
      <main>
        <InstallStrip command="npx cookiegate" copyTarget="block" />
        <Features
          items={[
            {
              icon: 'lucide:layers',
              title: translate({
                id: 'homepage.features.multiBanner.title',
                message: 'Multi-Banner Hosting',
                description: 'Feature title for hosting multiple website banners from one Worker.',
              }),
              description: translate({
                id: 'homepage.features.multiBanner.description',
                message: 'Serve separate cookie banners for multiple websites from one Worker deployment, each with its own allowed origins, copy, design, and policy version.',
                description: 'Feature description for multi-banner hosting.',
              }),
            },
            {
              icon: 'lucide:shield-check',
              title: translate({
                id: 'homepage.features.zeroTracking.title',
                message: 'Zero-Tracking Start & GPC',
                description: 'Feature title for default-off tracking and Global Privacy Control.',
              }),
              description: translate({
                id: 'homepage.features.zeroTracking.description',
                message: 'Optional tags start off by default. Eligible opt-out banners can start them earlier while honoring Global Privacy Control.',
                description: 'Feature description for default-off tracking and GPC.',
              }),
            },
            {
              icon: 'lucide:palette',
              title: translate({
                id: 'homepage.features.isolatedDesigns.title',
                message: 'Four Isolated Designs',
                description: 'Feature title for the four Shadow DOM banner designs.',
              }),
              description: translate({
                id: 'homepage.features.isolatedDesigns.description',
                message: 'Pick minimal-bar, floating-card, frosted-glass, or docs-native inside a Shadow DOM container so your site CSS never breaks the prompt.',
                description: 'Feature description for the four Shadow DOM banner designs.',
              }),
            },
            {
              icon: 'lucide:file-text',
              title: translate({
                id: 'homepage.features.embeddedPolicies.title',
                message: 'Embedded Markdown Policies',
                description: 'Feature title for embedded Markdown privacy policies.',
              }),
              description: translate({
                id: 'homepage.features.embeddedPolicies.description',
                message: 'Link an external HTTPS policy or embed Markdown with a last_updated date, rendered inside the Preferences modal and at /v1/banners/:id/privacy-policy.',
                description: 'Feature description for embedded Markdown privacy policies.',
              }),
            },
            {
              icon: 'lucide:folder-git-2',
              title: translate({
                id: 'homepage.features.multiWorker.title',
                message: 'Multi-Worker XDG Folders',
                description: 'Feature title for multi-worker XDG configuration folders.',
              }),
              description: translate({
                id: 'homepage.features.multiWorker.description',
                message: 'Manage separate staging, production, or client Workers under ~/.config/cookiegate/<folder>/ with per-folder .env overrides and shared fallback credentials.',
                description: 'Feature description for multi-worker XDG configuration folders.',
              }),
            },
            {
              icon: 'lucide:database',
              title: translate({
                id: 'homepage.features.oneCommandDeploy.title',
                message: 'One-Command Deploy & KV Logs',
                description: 'Feature title for one-command deployment and KV consent logs.',
              }),
              description: translate({
                id: 'homepage.features.oneCommandDeploy.description',
                message: 'Run npx cookiegate deploy to provision CONSENT_LOGS KV, attach your custom domain, and sync ADMIN_TOKEN without hand-editing wrangler.toml, then export formula-safe CSV logs.',
                description: 'Feature description for one-command deployment and KV consent logs.',
              }),
            },
          ]}
        />
        <Spotlight
          heading={translate({
            id: 'homepage.showcase.heading',
            message: 'A Closer Look',
            description: 'Heading for the interactive CLI workflow showcase section.',
          })}
          surface="alt"
        >
          <Showcase
            tabsLabel={translate({
              id: 'homepage.showcase.tabsLabel',
              message: 'CookieGate workflows',
              description: 'Accessible label for the showcase workflow tabs.',
            })}
            items={shots.map((shot) => ({
              label: shot['label'],
              heading: shot['heading'],
              description: shot['description'],
              link: {
                label: shot['linkLabel'],
                to: shot['linkTo'],
              },
              content: (
                <TerminalFrame title={shot['terminalTitle']} label={shot['alt']}>
                  {shot['output'].split('\n').map((line, index) => (
                    <span key={`${shot['key']}-${String(index)}`} className={terminalLineTone(line)}>
                      {(line === '') ? ' ' : line}
                    </span>
                  ))}
                </TerminalFrame>
              ),
            }))}
          />
        </Spotlight>
        <BlogPreview
          heading={translate({
            id: 'homepage.blog.heading',
            message: 'From the Blog',
            description: 'Heading for the recent blog posts section on the homepage.',
          })}
          description={translate({
            id: 'homepage.blog.description',
            message: 'Release notes, deployment guides, and notes on self-hosted cookie consent.',
            description: 'Subtitle for the recent blog posts section on the homepage.',
          })}
          auto={true}
          limit={3}
          sort="newest"
        />
      </main>
    </Layout>
  );
}

export default Home;
