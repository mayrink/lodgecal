import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default [
	{
		ignores: [
			'.agent/',
			'.agents/',
			'.claude/',
			'.codex/',
			'.cursor/',
			'.gemini/',
			'.hermes/',
			'.impeccable/',
			'build/',
			'.svelte-kit/',
			'node_modules/',
			'data/',
			'test-results/',
			'playwright-report/'
		]
	},
	js.configs.recommended,
	...svelte.configs.recommended,
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
			eqeqeq: ['error', 'always', { null: 'ignore' }],
			'no-var': 'error',
			'prefer-const': ['warn', { destructuring: 'all' }]
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.js'],
		rules: {
			// Plain links and hrefs are used throughout; resolve() adds no value without a base path.
			'svelte/no-navigation-without-resolve': 'off',
			// `let { data, form } = $props()` is the standard Svelte 5 idiom.
			'prefer-const': 'off',
			// Keys need a per-list judgement call; surfaced as warnings until each loop is reviewed.
			'svelte/require-each-key': 'warn'
		}
	}
];
