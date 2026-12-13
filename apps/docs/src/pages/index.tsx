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
      label: 'Banners',
      heading: 'Add a banner and print its embed tag',
      description: (
        <>
          Configure per-banner origins, designs, and privacy policies in
          {' '}
          <code>config.json</code>
          , then print a ready-to-paste host listener and deferred script tag
          with
          {' '}
          <code>npx cookiegate snippet</code>
          .
        </>
      ),
      linkTo: '/docs/features/connecting-sites/',
      linkLabel: 'Connect a Site',
      alt: 'Adding a CookieGate banner and printing its embed snippet',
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
      label: 'CLI',
      heading: 'One menu for every worker and banner',
      description: (
        <>
          Run
          {' '}
          <code>npx cookiegate</code>
          {' '}
          with no arguments to pick a worker folder, edit banners, inspect
          30-day consent summaries, or deploy straight to Cloudflare.
        </>
      ),
      linkTo: '/docs/reference/cli/',
      linkLabel: 'Read the CLI Reference',
      alt: 'CookieGate interactive terminal menu',
      terminalTitle: 'cookiegate — npx cookiegate — 80×24',
      output: [
        '╭────────────────────────────────────────────────╮',
        '│                   CookieGate                   │',
        '│            A CBN Ventures Creation             │',
        '╰────────────────────────────────────────────────╯',
        '',
        '? What would you like to do? › - Use arrow-keys. Return to submit.',
        '❯   Manage Banners',
        '    Consent Log Viewer',
        '    Settings',
        '    Validate Config',
        '    Generate wrangler.toml',
        '    Deploy to Cloudflare Workers',
        '    Switch Worker Folder',
        '    Exit',
      ].join('\n'),
    },
    {
      key: 'deploy',
      label: 'Deploy',
      heading: 'One command to provision and deploy',
      description: (
        <>
          Deploy verifies your Cloudflare token and zone, creates the
          {' '}
          <code>CONSENT_LOGS</code>
          {' '}
          KV namespace, bundles your config into the Worker, attaches your
          custom domain, and syncs
          {' '}
          <code>ADMIN_TOKEN</code>
          .
        </>
      ),
      linkTo: '/docs/getting-started/deployment/',
      linkLabel: 'Deploy to Cloudflare',
      alt: 'Deploying a CookieGate Worker to Cloudflare from the CLI',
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
    <Layout description="Self-hosted Cloudflare Workers cookie and consent banner for any website with CIPA script gating, GPC handling, and privacy-safe KV logs">
      <Head>
        <title>CookieGate - One Worker for Every Consent Banner</title>
      </Head>
      <Canvas container="full" className={styles['hero']}>
        <div className={styles['heroInner']}>
          <div className={styles['heroContent']}>
            <p className="nova-hero-eyebrow">Self-Hosted Cookie Consent</p>
            <Heading as="h1" className={`nova-hero-heading ${styles['heroHeading']}`}>
              One Worker for every consent banner.
            </Heading>
            <p className="nova-hero-tagline">
              Host lightweight consent banners for all your websites on your own
              Cloudflare account. Optional scripts start off by default, Global Privacy Control works automatically, and privacy-safe
              consent logs live in your own KV namespace with zero third-party
              SaaS scripts.
            </p>
            <div className={`nova-hero-actions ${styles['heroActions']}`}>
              <Link className="nova-cta-primary" to="/docs/getting-started/quick-start/">Get Started</Link>
              <Link className="nova-cta-secondary" to="/docs/overview/">Learn More</Link>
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
              title: 'Multi-Banner Hosting',
              description: 'Serve separate cookie banners for multiple websites from one Worker deployment, each with its own allowed origins, copy, design, and policy version.',
            },
            {
              icon: 'lucide:shield-check',
              title: 'Zero-Tracking Start & GPC',
              description: 'Optional tags start off by default. Eligible opt-out banners can start them earlier while honoring Global Privacy Control.',
            },
            {
              icon: 'lucide:palette',
              title: 'Four Isolated Designs',
              description: 'Pick minimal-bar, floating-card, frosted-glass, or docs-native inside a Shadow DOM container so your site CSS never breaks the prompt.',
            },
            {
              icon: 'lucide:file-text',
              title: 'Embedded Markdown Policies',
              description: 'Link an external HTTPS policy or embed Markdown with a last_updated date, rendered inside the Preferences modal and at /v1/banners/:id/privacy-policy.',
            },
            {
              icon: 'lucide:folder-git-2',
              title: 'Multi-Worker XDG Folders',
              description: 'Manage separate staging, production, or client Workers under ~/.config/cookiegate/<folder>/ with per-folder .env overrides and shared fallback credentials.',
            },
            {
              icon: 'lucide:database',
              title: 'One-Command Deploy & KV Logs',
              description: 'Run npx cookiegate deploy to provision CONSENT_LOGS KV, attach your custom domain, and sync ADMIN_TOKEN without hand-editing wrangler.toml, then export formula-safe CSV logs.',
            },
          ]}
        />
        <Spotlight heading="A Closer Look" surface="alt">
          <Showcase
            tabsLabel="CookieGate workflows"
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
          heading="From the Blog"
          description="Release notes, deployment guides, and notes on self-hosted cookie consent."
          auto={true}
          limit={3}
          sort="newest"
        />
      </main>
    </Layout>
  );
}

export default Home;
