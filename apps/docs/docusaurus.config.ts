import { NovaIdentity } from '@cbnventures/nova/toolkit';

import type { DocusaurusNovaConfig } from '@cbnventures/docusaurus-preset-nova/types/config';

/**
 * Docusaurus - Identity.
 *
 * Reads the documentation identity from the generated Nova configuration.
 * Fallbacks keep the site runnable while consumers finish project metadata.
 *
 * @since 0.0.0
 */
const identity = new NovaIdentity().forDocs();

// Configure an opt-in Worker banner for this docs origin with the
// google_analytics, meta_pixel, and microsoft_clarity tag keys.
const cookieGateEndpoint = (process.env['COOKIEGATE_DOCS_ENDPOINT'] ?? '').trim();
const cookieGateBannerId = (process.env['COOKIEGATE_DOCS_BANNER_ID'] ?? '').trim();

/**
 * Docusaurus - Config.
 *
 * Configures the CookieGate documentation site with the Nova Envoy preset.
 * Navigation, footer links, brand palette, and metadata stay aligned with nova.config.json.
 *
 * @since 0.0.0
 */
const config: DocusaurusNovaConfig = {
  // Site Metadata.
  title: identity['title'] ?? 'CookieGate',
  titleDelimiter: '-',
  tagline: identity['tagline'] ?? 'Self-hosted Cloudflare Workers cookie and consent banner for any website',
  favicon: './favicon.ico',

  // Deployment.
  url: identity['url'] ?? 'https://cookiegate.cbnventures.io',
  baseUrl: identity['baseUrl'] ?? '/',
  organizationName: identity['organizationName'] ?? 'cbnventures',
  projectName: identity['projectName'] ?? 'cookiegate',
  deploymentBranch: undefined,
  githubHost: undefined,
  githubPort: undefined,
  trailingSlash: true,
  noIndex: false,

  // Error Handling.
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',

  // Static Assets.
  staticDirectories: ['static'],
  baseUrlIssueBanner: true,
  scripts: (
    cookieGateEndpoint.length > 0
    && cookieGateBannerId.length > 0
  ) ? [{
        'id': 'cookiegate-docs-analytics',
        'src': `${identity['baseUrl'] ?? '/'}consent-analytics.js`,
        'type': 'module',
        'data-endpoint': cookieGateEndpoint,
        'data-cookiegate-banner': cookieGateBannerId,
        'data-google-analytics': 'G-R4VTB0TE6E',
        'data-meta-pixel': '1351076585685228',
        'data-clarity': 'zsk5x4xyjr',
      }] : [],
  stylesheets: [],
  clientModules: [],
  themes: [],

  // Custom Fields.
  customFields: {},

  // Head Tags.
  headTags: [
    {
      tagName: 'meta',
      attributes: {
        property: 'og:type',
        content: 'website',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: `${identity['baseUrl'] ?? '/'}apple-touch-icon.png`,
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/png',
        sizes: '96x96',
        href: `${identity['baseUrl'] ?? '/'}favicon-96x96.png`,
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/svg+xml',
        href: `${identity['baseUrl'] ?? '/'}favicon.svg`,
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'manifest',
        href: `${identity['baseUrl'] ?? '/'}site.webmanifest`,
      },
    },
  ],

  // Internationalization.
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
    path: 'i18n',
    localeConfigs: {
      en: {
        label: 'English',
        direction: 'ltr',
        htmlLang: 'en-US',
        calendar: 'gregory',
        path: 'en',
      },
    },
  },

  // Markdown.
  markdown: {
    format: 'mdx',
    mermaid: true,
    emoji: true,
    mdx1Compat: {
      comments: true,
      admonitions: true,
      headingIds: true,
    },
    anchors: {
      maintainCase: false,
    },
    hooks: {
      onBrokenMarkdownLinks: 'warn',
      onBrokenMarkdownImages: 'throw',
    },
  },

  // Presets (Nova).
  presets: [[
    '@cbnventures/docusaurus-preset-nova',
    {
      // Preset Identity.
      preset: 'envoy',

      // Preset Overrides (undefined = use preset default).
      overrides: {
        colors: {
          primary: {
            light: '#E11D48',
            dark: '#E11D48',
          },
          secondary: {
            light: '#D97706',
            dark: '#D97706',
          },
          text: {
            light: '#2F1D22',
            dark: '#E9DDE0',
          },
          border: {
            light: '#DAC8CD',
            dark: '#4D383E',
          },
          warning: {
            light: '#B06111',
            dark: '#F19941',
          },
          danger: {
            light: '#B8233C',
            dark: '#EF5D75',
          },
          success: {
            light: '#1F8455',
            dark: '#4ED093',
          },
        },
        fonts: {
          display: 'Plus Jakarta Sans',
          body: 'Inter',
          code: 'JetBrains Mono',
        },
        navbar: undefined,
        footer: undefined,
      },

      // Plugins.
      plugins: {
        docs: {
          routeBasePath: 'docs',
          sidebarPath: './sidebars.ts',
          editUrl: 'https://github.com/cbnventures/cookiegate/tree/main/apps/docs/',
          showLastUpdateTime: true,
          showLastUpdateAuthor: true,
          lastVersion: 'current',
          versions: {
            current: {
              label: 'Current',
              badge: false,
              banner: 'none',
            },
          },
        },
        blog: {
          showReadingTime: true,
          blogTitle: 'Blog',
          blogDescription: 'Release notes, deployment guides, and notes on self-hosted cookie consent.',
          postsPerPage: 10,
          blogSidebarTitle: 'Recent Posts',
          blogSidebarCount: 15,
          feedOptions: {
            type: [
              'rss',
              'atom',
            ],
            copyright: identity['copyright'],
            limit: 20,
            title: 'CookieGate Blog',
            description: 'Release notes, deployment guides, and notes on self-hosted cookie consent.',
          },
        },
        pages: {
          editUrl: 'https://github.com/cbnventures/cookiegate/tree/main/apps/docs/',
          showLastUpdateTime: true,
          showLastUpdateAuthor: true,
        },
        sitemap: {
          lastmod: 'date',
          changefreq: 'weekly',
          priority: 0.5,
          ignorePatterns: ['/docs/tags/**'],
          filename: 'sitemap.xml',
        },
      },

      // Analytics.
      analytics: undefined,

      // Search.
      search: {
        indexDocs: true,
        indexBlog: true,
        indexPages: true,
        docsRouteBasePath: 'docs',
        hashed: true,
        language: ['en'],
        highlightSearchTermsOnTargetPage: true,
        searchBarShortcutKeymap: 'mod+k',
        searchResultLimits: 8,
        fuzzyMatchingDistance: 1,
        ignorePatterns: [],
      },

      // Progress Bar.
      progressBar: true,
    },
  ]],

  // Plugins.
  plugins: [],

  // Theme Config.
  themeConfig: {
    // Site.
    site: {
      logo: {
        alt: 'CookieGate',
        src: {
          light: '/images/navbar.svg',
          dark: undefined,
        },
        href: '/',
        target: undefined,
        rel: undefined,
        ariaLabel: undefined,
        wordmark: {
          light: undefined,
          dark: undefined,
        },
      },
      image: '/thumbnails/brand.png',
      metadata: [
        {
          name: 'description',
          content: identity['metaDescription'] ?? 'Self-hosted Cloudflare Workers cookie and consent banner for any website.',
        },
        {
          name: 'twitter:card',
          content: 'summary_large_image',
        },
      ],
    },

    // Color Mode.
    colorMode: {
      defaultMode: 'system',
      disableSwitch: false,
    },

    // Navbar.
    navbar: {
      hideOnScroll: false,
      items: [
        {
          label: 'Docs',
          position: 'left',
          type: 'dropdown',
          icon: 'lucide:book-open',
          items: [
            {
              label: 'Overview',
              to: '/docs/overview/',
              icon: 'lucide:rocket',
              activeBaseRegex: '^/docs/(overview/|getting-started/|category/getting-started/|tags/)',
            },
            {
              label: 'Features',
              to: '/docs/features/banners-and-designs/',
              icon: 'lucide:shield-check',
              activeBaseRegex: '^/docs/(features/|category/features/)',
            },
            {
              label: 'Reference',
              to: '/docs/reference/cli/',
              icon: 'lucide:library',
              activeBaseRegex: '^/docs/(reference/|category/reference/)',
            },
          ],
        },
        {
          label: 'Quick Start',
          position: 'left',
          type: undefined,
          to: '/docs/getting-started/quick-start/',
          icon: 'lucide:play',
        },
        {
          label: 'Blog',
          position: 'left',
          type: undefined,
          to: '/blog/',
          icon: 'lucide:pen-line',
        },
        {
          label: 'Resources',
          position: 'left',
          type: 'dropdown',
          icon: 'lucide:life-buoy',
          items: [
            {
              label: 'Troubleshooting',
              to: '/docs/reference/troubleshooting/',
              icon: 'lucide:wrench',
            },
            {
              label: 'Changelog',
              href: 'https://github.com/cbnventures/cookiegate/releases',
              icon: 'lucide:history',
            },
            {
              label: 'Report an Issue',
              href: 'https://github.com/cbnventures/cookiegate/issues',
              icon: 'lucide:bug',
            },
          ],
        },
      ],
    },

    // Docs.
    docs: {
      versionPersistence: 'localStorage',
      sidebar: {
        hideable: false,
        autoCollapseCategories: false,
      },
    },

    // Blog.
    blog: {
      sidebar: {
        groupByYear: true,
      },
      layout: {
        heading: 'Blog',
        description: 'Release notes and self-hosted consent guides',
      },
      share: {
        platforms: [
          'linkedin',
          'reddit',
          'facebook',
          'x',
          'copy',
        ],
      },
    },

    // Table of Contents.
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 3,
    },

    // Announcement Bar.
    announcementBar: undefined,

    // Back to Top Button.
    backToTopButton: true,

    // Error Pages.
    errorPages: {
      notFound: {
        title: 'No banner at this route.',
        description: 'This page does not exist in the CookieGate handbook. Head back to the docs overview to continue.',
        backHomeLabel: 'Back to the docs',
        backHomeHref: '/docs/overview/',
      },
      errorPageContent: {
        title: 'This consent check hit a snag.',
        retryLabel: 'Try again',
      },
      error: {
        retryLabel: 'Reload page',
      },
    },

    // Footer.
    footer: {
      sections: {
        docs: [
          {
            label: 'Overview',
            href: '/docs/overview/',
          },
          {
            label: 'Features',
            href: '/docs/features/banners-and-designs/',
          },
          {
            label: 'Reference',
            href: '/docs/reference/cli/',
          },
        ],
        resources: [
          {
            label: 'Blog',
            href: '/blog/',
          },
          {
            label: 'Troubleshooting',
            href: '/docs/reference/troubleshooting/',
          },
          {
            label: 'Changelog',
            href: 'https://github.com/cbnventures/cookiegate/releases',
          },
          {
            label: 'Report an Issue',
            href: 'https://github.com/cbnventures/cookiegate/issues',
          },
          {
            label: 'Source Code',
            href: 'https://github.com/cbnventures/cookiegate',
          },
        ],
        company: [
          {
            label: 'About',
            href: 'https://www.cbnventures.io/',
          },
          {
            label: 'Other Apps',
            href: 'https://www.cbnventures.io/apps/',
          },
          {
            label: 'Open Source',
            href: 'https://www.cbnventures.io/open-source/',
          },
          {
            label: 'Sponsor',
            href: 'https://github.com/sponsors/cbnventures',
          },
          {
            label: 'Get in Touch',
            href: 'https://www.cbnventures.io/get-in-touch/',
          },
        ],
        legal: [
          {
            label: 'Terms of Use',
            href: 'https://www.cbnventures.io/terms/',
          },
          {
            label: 'Privacy Policy',
            href: 'https://www.cbnventures.io/privacy/',
          },
        ],
      },
      layout: {
        docs: {
          title: 'Docs',
          section: 'docs',
        },
        resources: {
          title: 'Resources',
          section: 'resources',
        },
        company: {
          title: 'Company',
          section: 'company',
        },
        legal: {
          title: 'Legal',
          section: 'legal',
        },
      },
      socialLinks: [
        {
          icon: 'ri:facebook-fill',
          href: 'https://www.facebook.com/cbnventures',
          label: 'Facebook',
        },
        {
          icon: 'ri:twitter-x-fill',
          href: 'https://x.com/cbnventures',
          label: 'X',
        },
        {
          icon: 'ri:youtube-fill',
          href: 'https://www.youtube.com/@cbnventures',
          label: 'YouTube',
        },
        {
          icon: 'ri:instagram-fill',
          href: 'https://www.instagram.com/cbnventures/',
          label: 'Instagram',
        },
        {
          icon: 'ri:github-fill',
          href: 'https://github.com/cbnventures',
          label: 'GitHub',
        },
        {
          icon: 'ri:google-play-fill',
          href: 'https://play.google.com/store/apps/dev?id=6419450160526226105',
          label: 'Google Play',
        },
        {
          icon: 'ri:linkedin-fill',
          href: 'https://www.linkedin.com/company/cbnventures/',
          label: 'LinkedIn',
        },
      ],
      copyright: identity['copyright'],
      credit: true,
      cta: {
        label: 'Ready to own your consent banner?',
        href: '/docs/getting-started/quick-start/',
      },
    },
  },
};

export default config;
