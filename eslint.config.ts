import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  { ignores: ['dist/**'] },
  { files: ['**/*.{js,mjs,cjs,ts,mts,cts}'],
    plugins: { js, '@stylistic': stylistic }, extends: ['js/recommended'],
    rules: {
      'semi': ['error', 'always'],
      'quotes': ['error', 'single'],
      'indent': 'off',
      '@stylistic/indent': ['error', 2],
      'no-trailing-spaces': 'error',
      'no-multiple-empty-lines': ['error', { max: 1 }],
      'prefer-const': 'error',
    },
    languageOptions: { globals: globals.node } },
  tseslint.configs.recommended,
]);
