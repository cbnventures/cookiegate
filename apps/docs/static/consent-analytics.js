/**
 * Consent Analytics - Settings.
 *
 * Reads the public configuration values emitted by Docusaurus.
 * The loader is included only when a Worker and banner are configured.
 *
 * @since 0.0.0
 */
const settings = document.getElementById('cookiegate-docs-analytics').dataset;

/**
 * Consent Analytics - Endpoint.
 *
 * Parses the configured Worker URL before requesting the consent script.
 * Loopback HTTP is permitted for local verification.
 *
 * @since 0.0.0
 */
const endpoint = parseEndpoint(settings['endpoint']);

/**
 * Consent Analytics - Controls.
 *
 * Places the preferences control outside the hydrated Docusaurus tree.
 * CookieGate owns the preferences panel opened by this control.
 *
 * @since 0.0.0
 */
const controls = {
  container: document.createElement('aside'),
  button: document.createElement('button'),
};

/**
 * Consent Analytics - Providers.
 *
 * Tracks requested providers for this page and avoids duplicate loads.
 * Meta and Clarity recheck consent when their script finishes loading.
 *
 * @since 0.0.0
 */
const providers = {
  googleStarted: false,
  metaStarted: false,
  metaAllowed: false,
  metaReady: false,
  metaInitialized: false,
  clarityAllowed: false,
  clarityScript: null,
};

/**
 * Consent Analytics - Parse Endpoint.
 *
 * Parses the Worker URL using the browser's URL constructor.
 * The caller checks the transport and credentials before loading any script.
 *
 * @param {string} value - Value.
 *
 * @returns {URL|null}
 *
 * @since 0.0.0
 */
function parseEndpoint(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/**
 * Consent Analytics - Load Script.
 *
 * Registers callbacks and metadata before requesting a script.
 * The banner script reads its ID from the inserted element.
 *
 * @param {HTMLScriptElement} script      - Script.
 * @param {string}            source      - Source.
 * @param {Function}          [configure] - Configure.
 *
 * @returns {HTMLScriptElement}
 *
 * @since 0.0.0
 */
function loadScript(script, source, configure = undefined) {
  script.setAttribute('src', source);
  script.setAttribute('async', '');
  script.setAttribute('referrerpolicy', 'no-referrer');
  if (configure !== undefined) {
    configure(script);
  }

  document.head.appendChild(script);

  return script;
}

/**
 * Consent Analytics - Queue Google Command.
 *
 * Queues initialization for the opted-in Google Analytics tag.
 * The hosted library processes the queue when it loads.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function queueGoogleCommand() {
  window.dataLayer.push(arguments);

  return;
}

/**
 * Consent Analytics - Queue Pixel Command.
 *
 * Provides the command stub used by the hosted Meta Pixel library.
 * The installed library supplies the handler after loading.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function queuePixelCommand() {
  if (typeof queuePixelCommand.callMethod === 'function') {
    queuePixelCommand.callMethod(...arguments);
  } else {
    queuePixelCommand.queue.push(arguments);
  }

  return;
}

/**
 * Consent Analytics - Submit Pixel State.
 *
 * Applies the current choice once the hosted library has loaded.
 * The first page view also requires consent at that point.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function submitPixelState() {
  if (providers.metaReady === false) {
    return;
  }

  window.fbq('consent', (providers.metaAllowed === true) ? 'grant' : 'revoke');
  if (providers.metaAllowed === true && providers.metaInitialized === false) {
    providers.metaInitialized = true;
    window.fbq('init', settings['metaPixel']);
    window.fbq('track', 'PageView');
  }

  return;
}

/**
 * Consent Analytics - Apply Pixel Choice.
 *
 * Loads Meta once, only after a matching choice is granted.
 * Checks the current choice again before sending a page view.
 *
 * @param {boolean} allowed - Allowed.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function applyPixelChoice(allowed) {
  if (allowed === providers.metaAllowed) {
    return;
  }

  providers.metaAllowed = allowed;
  if (allowed === true && providers.metaStarted === false) {
    providers.metaStarted = true;
    Object.assign(queuePixelCommand, {
      queue: [],
      push: queuePixelCommand,
      loaded: true,
      version: '2.0',
    });
    window.fbq = queuePixelCommand;
    window._fbq = queuePixelCommand;

    loadScript(document.createElement('script'), 'https://connect.facebook.net/en_US/fbevents.js', (script) => {
      script.addEventListener('load', () => {
        providers.metaReady = true;
        submitPixelState();

        return;
      }, {
        once: true,
      });

      return;
    });
  }

  submitPixelState();

  return;
}

/**
 * Consent Analytics - Stop Clarity.
 *
 * Stops the hosted replay tag when consent is withdrawn.
 * Also handles a script that completes loading after withdrawal.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function stopClarity() {
  if (typeof window.clarity === 'function') {
    window.clarity('stop');
  }

  return;
}

/**
 * Consent Analytics - Apply Clarity Choice.
 *
 * Starts session capture only after an opt-in and stops it on withdrawal.
 * After withdrawal, the next full page load can honor a new saved grant.
 *
 * @param {boolean} allowed - Allowed.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function applyClarityChoice(allowed) {
  if (allowed === providers.clarityAllowed) {
    return;
  }

  providers.clarityAllowed = allowed;
  if (allowed === false) {
    providers.clarityScript.remove();

    stopClarity();
  } else if (providers.clarityScript === null) {
    providers.clarityScript = loadScript(document.createElement('script'), `https://www.clarity.ms/tag/${encodeURIComponent(settings['clarity'])}`, (script) => {
      script.addEventListener('load', () => {
        if (providers.clarityAllowed === false || script.isConnected === false) {
          stopClarity();
        } else if (typeof window.clarity === 'function') {
          window.clarity('consentv2', {
            ad_Storage: 'denied',
            analytics_Storage: 'granted',
          });
        }

        return;
      }, {
        once: true,
      });

      return;
    });
  }

  return;
}

/**
 * Consent Analytics - Apply Provider Choices.
 *
 * Applies each tag's permission independently.
 * An absent tag is treated as off.
 *
 * @param {object} choices - Choices.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function applyProviderChoices(choices) {
  Reflect.set(window, `ga-disable-${settings['googleAnalytics']}`, choices['google_analytics'] !== true);

  if (choices['google_analytics'] === true && providers.googleStarted === false) {
    providers.googleStarted = true;
    window.dataLayer ??= [];
    window.gtag = queueGoogleCommand;
    window.gtag('js', new Date());
    window.gtag('config', settings['googleAnalytics']);

    loadScript(document.createElement('script'), `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(settings['googleAnalytics'])}`);
  }

  applyPixelChoice(choices['meta_pixel'] === true);

  applyClarityChoice(choices['microsoft_clarity'] === true);

  return;
}

/**
 * Consent Analytics - Apply Choices.
 *
 * Requires a recorded decision and CookieGate's effective consent.
 * An undecided, blocked, or failed banner leaves optional tags off.
 *
 * @param {object} state - State.
 *
 * @returns {void}
 *
 * @since 0.0.0
 */
function applyChoices(state) {
  controls.container.hidden = state.status !== 'ready';
  if (
    state.status === 'ready'
    && state.decided === true
    && state.blocked === false
    && state.gpc === false
  ) {
    applyProviderChoices(state.choices);
  } else {
    applyProviderChoices({});
  }

  return;
}

if (
  endpoint !== null
  && endpoint.username.length === 0
  && endpoint.password.length === 0
  && (
    endpoint.protocol === 'https:'
    || (
      endpoint.protocol === 'http:'
      && endpoint.hostname === '127.0.0.1'
    )
  )
  && settings['cookiegateBanner'].length > 0
) {
  controls.container.setAttribute('aria-label', 'Privacy choices');
  controls.container.style.cssText = 'text-align: center; padding: 1rem';
  controls.container.hidden = true;
  controls.button.type = 'button';
  controls.button.className = 'button button--secondary';
  controls.button.setAttribute('aria-haspopup', 'dialog');
  controls.button.textContent = 'Privacy Choices';
  controls.button.addEventListener('click', () => window.CookieGate.openPreferences());

  controls.container.appendChild(controls.button);

  document.body.appendChild(controls.container);

  window.CookieGateOptions = {
    onChange: applyChoices,
  };
  loadScript(document.createElement('script'), `${endpoint.origin}/v1/banner.js`, (script) => {
    Reflect.set(script.dataset, 'bannerId', settings['cookiegateBanner']);

    return;
  });
}
