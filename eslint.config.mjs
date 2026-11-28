import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';
import globals from 'globals';

const typescriptFiles = ['index.ts', 'version.ts', 'server/**/*.ts', 'test/**/*.ts', 'features/**/*.ts', 'types/**/*.d.ts'];
const toolingFiles = ['tools/**/*.js', '*.config.{cjs,mjs}'];

export default [
    { ignores: ['node_modules/**', 'dist/**', '.test-dist/**', '.release/**', 'testoutput/**',
        'coverage/**', '.nyc_output/**', 'public/**', 'dtdb-data/**'] },
    {
        files: [...typescriptFiles, ...toolingFiles],
        plugins: { '@stylistic': stylistic },
        languageOptions: { ecmaVersion: 2022, globals: globals.node },
        rules: { ...js.configs.recommended.rules,
            '@stylistic/arrow-spacing': [
                'error',
                {
                    'before': true,
                    'after': true
                }
            ],
            '@stylistic/no-trailing-spaces': 'error',
            '@stylistic/comma-spacing': [
                'error',
                {
                    'before': false,
                    'after': true
                }
            ],
            '@stylistic/indent': [
                2,
                4,
                {
                    'SwitchCase': 1
                }
            ],
            '@stylistic/quotes': [
                2,
                'single'
            ],
            '@stylistic/brace-style': [
                2,
                '1tbs'
            ],
            'no-sparse-arrays': [
                1
            ],
            'eqeqeq': [
                2
            ],
            'no-else-return': [
                2
            ],
            'no-extra-bind': [
                2
            ],
            'curly': [
                2,
                'all'
            ],
            '@stylistic/no-multi-spaces': [
                2
            ],
            'no-useless-escape': [
                1
            ],
            'no-useless-concat': [
                1
            ],
            '@stylistic/array-bracket-spacing': [
                1,
                'never'
            ],
            '@stylistic/block-spacing': [
                2,
                'always'
            ],
            'camelcase': [
                1,
                {
                    'properties': 'never'
                }
            ],
            '@stylistic/comma-dangle': [
                1
            ],
            '@stylistic/space-before-blocks': [
                2
            ],
            '@stylistic/space-in-parens': [
                2,
                'never'
            ],
            '@stylistic/space-infix-ops': [
                2
            ],
            '@stylistic/no-multiple-empty-lines': [
                2,
                {
                    'max': 1
                }
            ],
            '@stylistic/eol-last': [
                2
            ],
            '@stylistic/semi': [
                2
            ],
            '@stylistic/keyword-spacing': [
                2,
                {
                    'overrides': {
                        'if': {
                            'after': false
                        },
                        'for': {
                            'after': false
                        },
                        'while': {
                            'after': false
                        },
                        'switch': {
                            'after': false
                        },
                        'catch': {
                            'after': false
                        }
                    }
                }
            ],
            '@stylistic/padded-blocks': [
                'error',
                'never'
            ],
            '@stylistic/padding-line-between-statements': [
                'error',
                {
                    'blankLine': 'always',
                    'prev': '*',
                    'next': 'cjs-export'
                }
            ]
        }
    },
    ...tseslint.configs.recommended.map(config => ({ ...config, files: typescriptFiles })),
    {
        files: typescriptFiles,
        rules: {
            // The compiler checks names and this bindings with the actual TS types.
            'no-undef': 'off',
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            '@typescript-eslint/no-require-imports': ['error', { allowAsImport: true }],
            // A nullish check intentionally covers both null and undefined.
            eqeqeq: ['error', 'always', { null: 'ignore' }],
            '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
            '@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }]
        }
    },
    {
        files: ['index.ts', 'version.ts', 'server/**/*.ts'],
        rules: {
            '@typescript-eslint/ban-ts-comment': ['error', {
                'ts-ignore': true, 'ts-nocheck': true, 'ts-expect-error': true, 'ts-check': false
            }]
        }
    },
    {
        files: ['test/**/*.ts'],
        languageOptions: { globals: { ...globals.jasmine, integration: 'readonly' } }
    },
    {
        files: toolingFiles,
        languageOptions: { sourceType: 'commonjs', parserOptions: { ecmaFeatures: { impliedStrict: true } } }
    },
    { files: ['*.mjs'], languageOptions: { sourceType: 'module' } }
];
