module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true, jest: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:jsx-a11y/recommended',
    'plugin:react-hooks/recommended',
    'prettier',
  ],
  ignorePatterns: ['dist', 'node_modules', 'playwright-report', 'test-results'],
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  plugins: ['@typescript-eslint', 'jsx-a11y', 'react-hooks'],
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/consistent-type-imports': ['warn', { prefer: 'type-imports' }],
    'jsx-a11y/anchor-is-valid': 'off',
  },
  overrides: [
    {
      files: ['e2e/**/*.{ts,tsx}'],
      rules: {
        'react-hooks/rules-of-hooks': 'off',
        'no-empty-pattern': 'off',
      },
    },
  ],
};
