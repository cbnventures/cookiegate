import type {
  Worker_LandingPage_EscapeHtml_Returns,
  Worker_LandingPage_EscapeHtml_Value,
  Worker_LandingPage_LandingPage_Body,
  Worker_LandingPage_LandingPage_EscapedProjectInitial,
  Worker_LandingPage_LandingPage_EscapedProjectName,
  Worker_LandingPage_LandingPage_EscapedProjectRepository,
  Worker_LandingPage_LandingPage_Html,
  Worker_LandingPage_LandingPage_IsHead,
  Worker_LandingPage_LandingPage_ProjectName,
  Worker_LandingPage_LandingPage_ProjectRepository,
  Worker_LandingPage_LandingPage_RepositoryButton,
  Worker_LandingPage_LandingPage_Returns,
} from '../types/worker/landing-page.d.ts';

/**
 * Landing Page - Escape HTML.
 *
 * Encodes project-owned text before it enters the Worker landing page markup.
 * Prevents HTML injection when rendering custom deployment titles or links.
 *
 * @param {Worker_LandingPage_EscapeHtml_Value} value - Value.
 *
 * @returns {Worker_LandingPage_EscapeHtml_Returns}
 *
 * @since 0.0.0
 */
function escapeHtml(value: Worker_LandingPage_EscapeHtml_Value): Worker_LandingPage_EscapeHtml_Returns {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&#39;');
}

/**
 * Landing Page - Landing Page.
 *
 * Renders the self-contained CookieGate service overview page at GET / with
 * light/dark mode support, endpoint summary, and strict security headers.
 *
 * @param {Worker_LandingPage_LandingPage_ProjectName}       projectName         - Project name.
 * @param {Worker_LandingPage_LandingPage_ProjectRepository} [projectRepository] - Project repository.
 * @param {Worker_LandingPage_LandingPage_IsHead}            [isHead]            - Is head.
 *
 * @returns {Worker_LandingPage_LandingPage_Returns}
 *
 * @since 0.0.0
 */
function landingPage(
  projectName: Worker_LandingPage_LandingPage_ProjectName,
  projectRepository: Worker_LandingPage_LandingPage_ProjectRepository = '',
  isHead: Worker_LandingPage_LandingPage_IsHead = false,
): Worker_LandingPage_LandingPage_Returns {
  const escapedProjectName: Worker_LandingPage_LandingPage_EscapedProjectName = escapeHtml(projectName);
  const escapedProjectInitial: Worker_LandingPage_LandingPage_EscapedProjectInitial = escapeHtml(projectName.charAt(0).toUpperCase());
  const escapedProjectRepository: Worker_LandingPage_LandingPage_EscapedProjectRepository = escapeHtml(projectRepository);
  const repositoryButton: Worker_LandingPage_LandingPage_RepositoryButton = (projectRepository === '') ? '' : [
    '    <div class="actions">',
    `      <a class="button" href="${escapedProjectRepository}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.19c0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"></path></svg>View on GitHub</a>`,
    '    </div>',
  ].join('\n');
  const html: Worker_LandingPage_LandingPage_Html = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapedProjectName}</title>`,
    '  <style>',
    '    :root {',
    '      color-scheme: light dark;',
    '      --bg: #f8fafc;',
    '      --card: #ffffff;',
    '      --surface: #f1f5f9;',
    '      --border: #cbd5e1;',
    '      --fg: #0f172a;',
    '      --muted: #475569;',
    '      --accent: #0f766e;',
    '      --accent-fg: #ffffff;',
    '      --focus: #2563eb;',
    '      --shadow: 0 16px 40px rgba(15, 23, 42, 0.08);',
    '    }',
    '    @media (prefers-color-scheme: dark) {',
    '      :root {',
    '        --bg: #0b1120;',
    '        --card: #0f172a;',
    '        --surface: #1e293b;',
    '        --border: #334155;',
    '        --fg: #f8fafc;',
    '        --muted: #94a3b8;',
    '        --accent: #2dd4bf;',
    '        --accent-fg: #042f2e;',
    '        --focus: #60a5fa;',
    '        --shadow: 0 24px 64px rgba(2, 6, 23, 0.55);',
    '      }',
    '    }',
    '    *, *::before, *::after { box-sizing: border-box; }',
    '    body {',
    '      margin: 0;',
    '      min-height: 100vh;',
    '      min-height: 100dvh;',
    '      display: grid;',
    '      place-items: center;',
    '      padding: 1.5rem 1rem;',
    '      background: var(--bg);',
    '      color: var(--fg);',
    '      font-family: system-ui, -apple-system, \'Segoe UI\', sans-serif;',
    '      -webkit-font-smoothing: antialiased;',
    '    }',
    '    .card {',
    '      width: 100%;',
    '      max-width: 38rem;',
    '      padding: 2rem 1.75rem;',
    '      background: var(--card);',
    '      border: 1px solid var(--border);',
    '      border-radius: 18px;',
    '      box-shadow: var(--shadow);',
    '    }',
    '    .header { display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem; }',
    '    .logo {',
    '      display: grid;',
    '      place-items: center;',
    '      flex: none;',
    '      width: 52px;',
    '      height: 52px;',
    '      border-radius: 14px;',
    '      background: var(--accent);',
    '      color: var(--accent-fg);',
    '      font-size: 24px;',
    '      font-weight: 800;',
    '    }',
    '    h1 { margin: 0; font-size: 1.6rem; line-height: 1.2; letter-spacing: -0.02em; }',
    '    .status {',
    '      display: inline-flex;',
    '      align-items: center;',
    '      gap: 6px;',
    '      margin-top: 0.35rem;',
    '      font-size: 13px;',
    '      font-weight: 600;',
    '      color: var(--muted);',
    '    }',
    '    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: #10b981; }',
    '    .subtitle { margin: 0 0 1.25rem; color: var(--muted); font-size: 0.98rem; line-height: 1.55; }',
    '    .endpoints { list-style: none; margin: 0 0 1.5rem; padding: 0; display: grid; gap: 0.6rem; }',
    '    .endpoint {',
    '      display: flex;',
    '      flex-wrap: wrap;',
    '      justify-content: space-between;',
    '      gap: 0.35rem 1rem;',
    '      padding: 0.65rem 0.85rem;',
    '      background: var(--surface);',
    '      border: 1px solid var(--border);',
    '      border-radius: 10px;',
    '      font-size: 13.5px;',
    '    }',
    '    .endpoint code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 600; color: var(--fg); overflow-wrap: anywhere; }',
    '    .endpoint span { color: var(--muted); }',
    '    .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }',
    '    .button {',
    '      display: inline-flex;',
    '      align-items: center;',
    '      justify-content: center;',
    '      gap: 8px;',
    '      padding: 0.65rem 1.15rem;',
    '      border-radius: 10px;',
    '      border: 1px solid var(--border);',
    '      background: var(--surface);',
    '      color: var(--fg);',
    '      font: 600 14px system-ui, -apple-system, sans-serif;',
    '      text-decoration: none;',
    '    }',
    '    .button svg { width: 16px; height: 16px; }',
    '    .button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }',
    '    @media (max-width: 420px) { .card { padding: 1.35rem 1rem; } }',
    '  </style>',
    '</head>',
    '<body>',
    '  <main class="card">',
    '    <div class="header">',
    `      <div class="logo" role="img" aria-label="${escapedProjectName} logo">${escapedProjectInitial}</div>`,
    '      <div>',
    `        <h1>${escapedProjectName}</h1>`,
    '        <div class="status"><span class="status-dot" aria-hidden="true"></span>Self-hosted service active</div>',
    '      </div>',
    '    </div>',
    '    <p class="subtitle">Self-hosted, privacy-first cookie consent banner and consent API running on Cloudflare Workers.</p>',
    '    <ul class="endpoints">',
    '      <li class="endpoint"><code>GET /v1/banner.js</code><span>Shadow DOM banner &amp; consent API</span></li>',
    '      <li class="endpoint"><code>GET /v1/banners/:id/config</code><span>Per-banner config &amp; region check</span></li>',
    '      <li class="endpoint"><code>POST /v1/consent</code><span>Privacy-safe consent logging</span></li>',
    '      <li class="endpoint"><code>GET /health</code><span>Worker health &amp; banner count</span></li>',
    '    </ul>',
    ...((repositoryButton !== '') ? [repositoryButton] : []),
    '  </main>',
    '</body>',
    '</html>',
  ].join('\n');
  const body: Worker_LandingPage_LandingPage_Body = (isHead === true) ? null : html;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Security-Policy': 'default-src \'none\'; base-uri \'none\'; form-action \'none\'; frame-ancestors \'none\'; style-src \'unsafe-inline\'',
      'Content-Type': 'text/html; charset=utf-8',
      'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    },
  });
}

export {
  landingPage,
};
