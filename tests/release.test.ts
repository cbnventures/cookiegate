import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import config from '../nova.config.json' with { type: 'json' };

/**
 * Release - CookieGate Release.
 *
 * Check the files assembled for npm and prevent credential fallbacks
 * or additional deployment targets from entering the release workflow.
 *
 * @since 1.0.0
 */
describe('CookieGate release', () => {
  it('includes the project readme and license in the package', () => {
    for (const file of [
      'README.md',
      'LICENSE',
    ]) {
      expect(config['artifacts']['cookiegate']['sources']).toContainEqual({
        from: `./${file}`,
        to: `./${file}`,
      });
    }

    return;
  });

  it('keeps publishing exclusive to npm trusted publishing', () => {
    expect(readFileSync('.github/workflows/nova-publish-project.yml', 'utf8')).toContain('id-token: write');

    expect(readFileSync('.github/workflows/nova-publish-project.yml', 'utf8')).toContain('npm publish --provenance --access public');

    for (const forbidden of [
      'NPM_TOKEN',
      'NODE_AUTH_TOKEN',
      'packages: write',
      'wrangler',
      'secrets.',
    ]) {
      expect(readFileSync('.github/workflows/nova-publish-project.yml', 'utf8')).not.toContain(forbidden);
    }

    return;
  });

  return;
});
