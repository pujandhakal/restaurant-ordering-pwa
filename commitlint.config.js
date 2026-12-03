/** Conventional Commits, see docs/engineering_requirement.md §16. */
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      1,
      'always',
      [
        'core',
        'domain',
        'shared',
        'home',
        'menu',
        'cart',
        'checkout',
        'order',
        'pwa',
        'styles',
        'deps',
        'ci',
        'docs',
        'config',
        'e2e',
      ],
    ],
    'body-max-line-length': [1, 'always', 100],
  },
};
