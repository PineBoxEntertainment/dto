import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';
import react from '@eslint-react/eslint-plugin';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
    { ignores: ['server-source/**', 'node_modules/**', 'dist/**', 'out/**', 'coverage/**', 'playwright-report/**', 'test-results/**'] },
    {
        files: ['**/*.{js,jsx,cjs,mjs,ts,tsx,mts,cts}'],
        languageOptions: {
            parser: tseslint.parser,
            ecmaVersion: 2022,
            sourceType: 'module',
            parserOptions: { ecmaFeatures: { jsx: true } },
            globals: globals.browser
        },
        plugins: { '@stylistic': stylistic, '@eslint-react': react, 'react-hooks': hooks },
        settings: { 'react-x': { version: '19.3.1' } },
        rules: {
            ...js.configs.recommended.rules,
            eqeqeq: ['error', 'always'],
            curly: ['error', 'all'],
            'no-else-return': 'error',
            'no-extra-bind': 'error',
            'no-useless-concat': 'error',
            'no-useless-constructor': 'error',
            'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none' }],
            '@stylistic/indent': ['error', 4, { SwitchCase: 1 }],
            '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
            '@stylistic/brace-style': ['error', '1tbs'],
            '@stylistic/no-multi-spaces': 'error',
            '@stylistic/array-bracket-spacing': ['error', 'never'],
            '@stylistic/block-spacing': ['error', 'always'],
            '@stylistic/comma-dangle': ['error', 'never'],
            '@stylistic/space-before-blocks': 'error',
            '@stylistic/space-in-parens': ['error', 'never'],
            '@stylistic/space-infix-ops': 'error',
            '@stylistic/no-multiple-empty-lines': ['error', { max: 1 }],
            '@stylistic/eol-last': 'error',
            '@stylistic/semi': ['error', 'always'],
            '@stylistic/keyword-spacing': ['error', {
                overrides: { if: { after: false }, for: { after: false }, while: { after: false },
                    switch: { after: false }, catch: { after: false } }
            }],
            '@stylistic/jsx-quotes': ['error', 'prefer-single'],
            '@stylistic/jsx-curly-spacing': ['error', { when: 'always', children: true }],
            '@eslint-react/no-direct-mutation-state': 'error',
            '@eslint-react/no-duplicate-key': 'error',
            '@eslint-react/dom-no-unknown-property': 'error',
            '@eslint-react/dom-no-dangerously-set-innerhtml-with-children': 'error',
            'react-hooks/rules-of-hooks': 'error'
        }
    },
    {
        files: ['*.config.{js,cjs,mjs}', 'webpack.*.js', 'OctoWebpackPlugin.js', 'tools/**/*.{js,cjs,mjs,mts,cts}', 'features/**/*.js', 'e2e/**/*.cjs'],
        languageOptions: { sourceType: 'commonjs', globals: globals.node }
    },
    { files: ['**/*.{mjs,mts}'], languageOptions: { sourceType: 'module' } },
    ...tseslint.configs.recommended.map(config => ({ ...config, files: ['**/*.{ts,tsx,mts,cts}'] })),
    { files: ['**/*.{ts,tsx,mts,cts}'], rules: { 'no-undef': 'off', 'no-unused-vars': 'off',
        '@typescript-eslint/no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none' }] } },
    {
        files: ['**/*.{ts,tsx,mts,cts}'],
        languageOptions: { parserOptions: {
            project: ['tsconfig.json', 'tsconfig.test.json', 'tsconfig.tools.json'],
            tsconfigRootDir: import.meta.dirname
        } },
        rules: {
            '@typescript-eslint/no-unsafe-assignment': 'error',
            '@typescript-eslint/no-unsafe-call': 'error',
            '@typescript-eslint/no-unsafe-member-access': 'error',
            '@typescript-eslint/no-unsafe-return': 'error',
            '@typescript-eslint/no-unsafe-argument': 'error',
            '@typescript-eslint/await-thenable': 'error'
        }
    },
    { files: ['**/*.test.{js,jsx,ts,tsx}', 'setupTests.ts'], languageOptions: { globals: globals.jest } }
];
