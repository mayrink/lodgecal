import { describe, expect, it } from 'vitest';
import { LOCALES } from '$lib/i18n.js';
import { checkPasswordPolicy, generateTemporaryPassword, PASSWORD_WORDS } from './passwords.js';

describe('temporary passwords', () => {
	it('has a word list for every interface language', () => {
		expect(Object.keys(PASSWORD_WORDS).sort()).toEqual(LOCALES.map((l) => l.code).sort());
	});

	it.each(Object.entries(PASSWORD_WORDS))('%s words are plain and unique', (_, words) => {
		expect(words.length).toBeGreaterThanOrEqual(500);
		expect(new Set(words).size).toBe(words.length);
		expect(words.filter((w) => !/^[a-z]{5,8}$/.test(w))).toEqual([]);
	});

	it.each(Object.keys(PASSWORD_WORDS))('%s gives two different words', (locale) => {
		for (let i = 0; i < 200; i++) {
			const password = generateTemporaryPassword(locale);
			const [first, second] = password.split('-');
			expect(PASSWORD_WORDS[locale]).toContain(first);
			expect(PASSWORD_WORDS[locale]).toContain(second);
			expect(first).not.toBe(second);
			expect(checkPasswordPolicy(password)).toBeNull();
		}
	});
});
