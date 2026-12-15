import type {
  Worker_Landing_Page_EscapeHtml_Returns,
  Worker_Landing_Page_EscapeHtml_Value,
  Worker_Landing_Page_LandingPage_Body,
  Worker_Landing_Page_LandingPage_EscapedProjectName,
  Worker_Landing_Page_LandingPage_EscapedProjectRepository,
  Worker_Landing_Page_LandingPage_Html,
  Worker_Landing_Page_LandingPage_IsHead,
  Worker_Landing_Page_LandingPage_ProjectName,
  Worker_Landing_Page_LandingPage_ProjectRepository,
  Worker_Landing_Page_LandingPage_RepositoryButton,
  Worker_Landing_Page_LandingPage_Returns,
} from '../../types/worker/landing/page.d.ts';

/**
 * Page - Escape HTML.
 *
 * Encodes project-owned text before it enters the Worker landing page markup.
 * Prevents HTML injection when rendering custom deployment titles or links.
 *
 * @param {Worker_Landing_Page_EscapeHtml_Value} value - Value.
 *
 * @returns {Worker_Landing_Page_EscapeHtml_Returns}
 *
 * @since 0.0.0
 */
function escapeHtml(value: Worker_Landing_Page_EscapeHtml_Value): Worker_Landing_Page_EscapeHtml_Returns {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&#39;');
}

/**
 * Page - Landing Page.
 *
 * Renders the self-contained CookieGate service card at GET / with the
 * documentation and repository links, and strict security headers.
 *
 * @param {Worker_Landing_Page_LandingPage_ProjectName}       projectName         - Project name.
 * @param {Worker_Landing_Page_LandingPage_ProjectRepository} [projectRepository] - Project repository.
 * @param {Worker_Landing_Page_LandingPage_IsHead}            [isHead]            - Is head.
 *
 * @returns {Worker_Landing_Page_LandingPage_Returns}
 *
 * @since 0.0.0
 */
function landingPage(
  projectName: Worker_Landing_Page_LandingPage_ProjectName,
  projectRepository: Worker_Landing_Page_LandingPage_ProjectRepository = '',
  isHead: Worker_Landing_Page_LandingPage_IsHead = false,
): Worker_Landing_Page_LandingPage_Returns {
  const escapedProjectName: Worker_Landing_Page_LandingPage_EscapedProjectName = escapeHtml(projectName);
  const escapedProjectRepository: Worker_Landing_Page_LandingPage_EscapedProjectRepository = escapeHtml(projectRepository);
  const repositoryButton: Worker_Landing_Page_LandingPage_RepositoryButton = (projectRepository === '') ? [] : [
    `      <a class="button button-ghost" href="${escapedProjectRepository}" target="_blank" rel="noopener noreferrer">`,
    '        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.19c0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>',
    '        GitHub',
    '      </a>',
  ];
  const html: Worker_Landing_Page_LandingPage_Html = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapedProjectName}</title>`,
    '  <style>',
    '    :root {',
    '      color-scheme: dark;',
    '      --background: #1a0f13;',
    '      --primary: #e11d48;',
    '      --secondary: #d97706;',
    '      --accent: #fb7185;',
    '      --accent-text: #4c0519;',
    '      --text: #fdf2f4;',
    '      --text-muted: #ead3d9;',
    '      --text-subtle: #b3979e;',
    '    }',
    '',
    '    *, *::before, *::after { box-sizing: border-box; }',
    '',
    '    body {',
    '      margin: 0;',
    '      background:',
    '        radial-gradient(circle at 15% 10%, rgba(225, 29, 72, 0.3), transparent 45%),',
    '        radial-gradient(circle at 85% 90%, rgba(217, 119, 6, 0.2), transparent 40%),',
    '        var(--background);',
    '      color: var(--text);',
    '      font-family: system-ui, -apple-system, \'Segoe UI\', sans-serif;',
    '      min-height: 100vh;',
    '      min-height: 100dvh;',
    '      display: grid;',
    '      place-items: center;',
    '      padding: 1rem;',
    '      -webkit-font-smoothing: antialiased;',
    '    }',
    '',
    '    .card {',
    '      width: 100%;',
    '      max-width: 28rem;',
    '      display: flex;',
    '      flex-direction: column;',
    '      align-items: center;',
    '      text-align: center;',
    '      padding: 2.25rem 1.5rem 1.25rem;',
    '      background: rgba(255, 255, 255, 0.05);',
    '      border: 1px solid rgba(255, 255, 255, 0.12);',
    '      border-radius: 24px;',
    '      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);',
    '    }',
    '',
    '    .logo {',
    '      width: 80px;',
    '      height: 80px;',
    '      border-radius: 20px;',
    '      margin-bottom: 1.25rem;',
    '      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);',
    '    }',
    '',
    '    h1 {',
    '      margin: 0;',
    '      font-size: 1.75rem;',
    '      line-height: 1.2;',
    '      letter-spacing: -0.4px;',
    '    }',
    '',
    '    .description {',
    '      margin: 0.6rem 0 0;',
    '      color: var(--text-muted);',
    '      font-size: 1rem;',
    '      line-height: 1.5;',
    '    }',
    '',
    '    .status {',
    '      margin-top: 1.1rem;',
    '      display: inline-flex;',
    '      align-items: center;',
    '      gap: 8px;',
    '      padding: 5px 12px;',
    '      border-radius: 999px;',
    '      font-size: 13px;',
    '      font-weight: 600;',
    '      background: rgba(255, 255, 255, 0.08);',
    '      border: 1px solid rgba(255, 255, 255, 0.14);',
    '    }',
    '',
    '    .status-dot {',
    '      width: 8px;',
    '      height: 8px;',
    '      border-radius: 50%;',
    '      background: #34d399;',
    '      box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.25);',
    '    }',
    '',
    '    .actions {',
    '      display: flex;',
    '      flex-wrap: wrap;',
    '      gap: 10px;',
    '      justify-content: center;',
    '      margin-top: 1.4rem;',
    '    }',
    '',
    '    .button {',
    '      display: inline-flex;',
    '      align-items: center;',
    '      justify-content: center;',
    '      gap: 8px;',
    '      max-width: 100%;',
    '      padding: 0.65rem 1.25rem;',
    '      border-radius: 999px;',
    '      border: 1px solid transparent;',
    '      font: 600 15px system-ui, -apple-system, sans-serif;',
    '      text-decoration: none;',
    '    }',
    '',
    '    .button-primary {',
    '      background: var(--accent);',
    '      color: var(--accent-text);',
    '    }',
    '',
    '    .button-ghost {',
    '      background: transparent;',
    '      color: var(--text);',
    '      border-color: rgba(255, 255, 255, 0.22);',
    '    }',
    '',
    '    .button:hover { filter: brightness(1.08); }',
    '',
    '    .button:focus-visible {',
    '      outline: 3px solid var(--secondary);',
    '      outline-offset: 3px;',
    '    }',
    '',
    '    .button svg {',
    '      width: 16px;',
    '      height: 16px;',
    '    }',
    '',
    '    .footer {',
    '      margin-top: 1.6rem;',
    '      color: var(--text-subtle);',
    '      font-size: 12px;',
    '      letter-spacing: 0.2px;',
    '    }',
    '',
    '    @media (max-width: 360px) {',
    '      .card { padding-inline: 1rem; }',
    '      .actions, .button { width: 100%; }',
    '    }',
    '  </style>',
    '</head>',
    '<body>',
    '  <main class="card">',
    '    <svg class="logo" role="img" aria-labelledby="logo-title" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">',
    `      <title id="logo-title">${escapedProjectName} logo</title>`,
    '      <clipPath id="logo-clip"><rect width="1024" height="1024" rx="228" ry="228"/></clipPath>',
    '      <g clip-path="url(#logo-clip)">',
    '        <path fill="#3b0a18" d="M0 0h1024v1024H0z"/>',
    '        <g transform="translate(144 144) scale(0.71875)">',
    '          <path fill="#e11d48" d="M512 64 L876 204 C896 212 910 232 910 254 L910 516 C910 738 742 894 528 962 C518 965 506 965 496 962 C282 894 114 738 114 516 L114 254 C114 232 128 212 148 204 L512 64 Z"/>',
    '          <path fill="#9f1239" d="M512 132 L826 252 C838 257 846 268 846 281 L846 512 C846 696 705 828 522 889 C515 891 509 891 502 889 C319 828 178 696 178 512 L178 281 C178 268 186 257 198 252 L512 132 Z"/>',
    '          <path fill="#fff" d="M512 288 C536 288 559 292 581 300 C577 328 594 355 622 363 C634 366 647 366 658 362 C674 388 698 402 726 400 C733 422 736 445 736 470 C736 594 636 694 512 694 C388 694 288 594 288 470 C288 369 388 288 512 288 Z"/>',
    '          <circle cx="430" cy="420" r="28" fill="#d97706"/>',
    '          <circle cx="548" cy="456" r="24" fill="#d97706"/>',
    '          <circle cx="468" cy="560" r="30" fill="#d97706"/>',
    '          <circle cx="604" cy="548" r="22" fill="#d97706"/>',
    '          <circle cx="512" cy="756" r="76" fill="#d97706"/>',
    '          <path fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" d="M476 756 L502 782 L552 730"/>',
    '        </g>',
    '      </g>',
    '    </svg>',
    `    <h1>${escapedProjectName}</h1>`,
    '    <p class="description">Self-hosted, privacy-first cookie consent on Cloudflare Workers. This Worker serves the consent banner for your sites.</p>',
    '    <span class="status"><span class="status-dot" aria-hidden="true"></span>Serving banners</span>',
    '    <div class="actions">',
    '      <a class="button button-primary" href="https://cookiegate.cbnventures.io/" target="_blank" rel="noopener noreferrer">Documentation</a>',
    ...repositoryButton,
    '    </div>',
    '    <footer class="footer">A CBN Ventures project</footer>',
    '  </main>',
    '</body>',
    '</html>',
  ].join('\n');
  const body: Worker_Landing_Page_LandingPage_Body = (isHead === true) ? null : html;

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
