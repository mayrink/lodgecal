import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';

/**
 * App version shown in the footer: "<major>.<minor>" from package.json plus the
 * number of git commits as the patch number, so every commit bumps it automatically.
 */
function appVersion() {
	const { version } = JSON.parse(readFileSync('./package.json', 'utf8'));
	try {
		const count = execSync('git rev-list --count HEAD', {
			stdio: ['ignore', 'pipe', 'ignore']
		})
			.toString()
			.trim();
		const [major, minor] = version.split('.');
		return `${major}.${minor}.${count}`;
	} catch {
		return version;
	}
}

export default defineConfig({
	define: {
		'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion())
	},
	plugins: [sveltekit()],
	server: {
		port: 5155,
		strictPort: true,
		allowedHosts: ['.monkeycode-ai.live']
	},
	ssr: {
		external: ['better-sqlite3', 'argon2']
	},
	test: {
		expect: { requireAssertions: true },
		environment: 'node',
		include: ['src/**/*.{test,spec}.js']
	}
});
