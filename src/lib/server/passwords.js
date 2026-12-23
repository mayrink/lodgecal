import { randomInt } from 'node:crypto';
import argon2 from 'argon2';
import { DEFAULT_LOCALE } from '../constants.js';
import en from './words/en.js';
import es from './words/es.js';
import ptBR from './words/pt-BR.js';

export const PASSWORD_WORDS = { 'pt-BR': ptBR, en, es };

const ARGON2_OPTIONS = {
	type: argon2.argon2id,
	memoryCost: 19456,
	timeCost: 2,
	parallelism: 1
};

/**
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
	return argon2.hash(password, ARGON2_OPTIONS);
}

/**
 * @param {string} hash
 * @param {string} password
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(hash, password) {
	try {
		return await argon2.verify(hash, password);
	} catch {
		return false;
	}
}

/**
 * Temporary password made of two different random words, e.g. `janela-cavalo`, so it is
 * easy to pass on and type. Never derived from personal data. It is far weaker than a
 * random string: login throttling and the forced change at first login compensate.
 * @param {string} [locale] language of the words
 * @returns {string}
 */
export function generateTemporaryPassword(locale = DEFAULT_LOCALE) {
	const words = PASSWORD_WORDS[locale] ?? PASSWORD_WORDS[DEFAULT_LOCALE];
	const first = randomInt(words.length);
	// Draw from one slot fewer and skip over the first pick, so the words never repeat.
	let second = randomInt(words.length - 1);
	if (second >= first) second += 1;
	return `${words[first]}-${words[second]}`;
}

/**
 * Check the password policy. Every rule maps to its own i18n key so callers can show
 * the rule that actually failed. Add new rules here (and their locale strings).
 * @param {string} password
 * @returns {{ key: string, message: string } | null} the first failed rule, or null if ok
 */
export function checkPasswordPolicy(password) {
	if (typeof password !== 'string' || password.length < 10) {
		return { key: 'auth.passwordMinLength', message: 'Password must be at least 10 characters.' };
	}
	return null;
}

/**
 * @param {string} password
 * @returns {string | null} error message or null if ok
 */
export function validatePasswordStrength(password) {
	return checkPasswordPolicy(password)?.message ?? null;
}
