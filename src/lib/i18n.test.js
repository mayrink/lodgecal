import { describe, expect, it } from 'vitest';
import { LOCALES, createTranslator, resolveLocale, t, translateEventTypeLabel } from './i18n.js';
import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';
import es from './locales/es.json';

/**
 * Recursively collect all leaf key paths in a JSON dictionary.
 * @param {Record<string, any>} obj
 * @param {string} [prefix]
 * @returns {Record<string, string>}
 */
function getLeafEntries(obj, prefix = '') {
	/** @type {Record<string, string>} */
	const entries = {};
	for (const [k, v] of Object.entries(obj)) {
		const full = prefix ? `${prefix}.${k}` : k;
		if (v && typeof v === 'object' && !Array.isArray(v)) {
			Object.assign(entries, getLeafEntries(v, full));
		} else {
			entries[full] = String(v);
		}
	}
	return entries;
}

/**
 * Extract sorted placeholder tokens (e.g. ['{name}', '{weeks}']) from a string.
 * @param {string} str
 * @returns {string[]}
 */
function extractPlaceholders(str) {
	const matches = str.match(/\{(\w+)\}/g) || [];
	return matches.sort();
}

describe('i18n runtime', () => {
	it('discovers all supported locales with correct metadata', () => {
		const codes = LOCALES.map((l) => l.code);
		expect(codes).toContain('pt-BR');
		expect(codes).toContain('en');
		expect(codes).toContain('es');
		expect(LOCALES[0].code).toBe('pt-BR');
	});

	it('resolves valid locales and falls back to pt-BR', () => {
		expect(resolveLocale('pt-BR')).toBe('pt-BR');
		expect(resolveLocale('en')).toBe('en');
		expect(resolveLocale('es')).toBe('es');
		expect(resolveLocale('fr')).toBe('pt-BR');
		expect(resolveLocale(null)).toBe('pt-BR');
		expect(resolveLocale(undefined)).toBe('pt-BR');
	});

	it('translates keys and interpolates variables correctly', () => {
		expect(t('en', 'admin.title')).toBe('Lodge administration');
		expect(t('pt-BR', 'admin.title')).toBe('Administração da Loja');
		expect(t('es', 'admin.title')).toBe('Administración de la Logia');

		expect(t('en', 'admin.counts', { active: 10, sleeping: 2 })).toBe('10 active, 2 sleeping.');
		expect(t('pt-BR', 'admin.counts', { active: 10, sleeping: 2 })).toBe(
			'10 ativos, 2 adormecidos.'
		);
		expect(t('es', 'admin.counts', { active: 10, sleeping: 2 })).toBe('10 activos, 2 en sueño.');
	});

	it('createTranslator creates a bound translator', () => {
		const trans = createTranslator('pt-BR');
		expect(trans('nav.birthdays')).toBe('Aniversários');
		expect(trans('nav.admin')).toBe('Administração');
	});

	it('translates built-in event types while preserving custom ones', () => {
		expect(translateEventTypeLabel('pt-BR', 'initiation', 'Initiation')).toBe('Iniciação');
		expect(translateEventTypeLabel('es', 'initiation', 'Initiation')).toBe('Iniciación');
		expect(translateEventTypeLabel('en', 'initiation', 'Initiation')).toBe('Initiation');

		// Custom category preserves custom fallback label
		expect(translateEventTypeLabel('pt-BR', 'custom_gala', 'Banquete de Gala')).toBe(
			'Banquete de Gala'
		);
	});
});

describe('Dictionary key parity across locales', () => {
	const enEntries = getLeafEntries(en);
	const ptEntries = getLeafEntries(ptBR);
	const esEntries = getLeafEntries(es);

	const enKeys = Object.keys(enEntries).sort();
	const ptKeys = Object.keys(ptEntries).sort();
	const esKeys = Object.keys(esEntries).sort();

	it('has 100% key parity between English (en) and Portuguese (pt-BR)', () => {
		const missingInPt = enKeys.filter((k) => !ptKeys.includes(k));
		const missingInEn = ptKeys.filter((k) => !enKeys.includes(k));

		expect(
			missingInPt,
			`Keys present in en but missing in pt-BR: ${missingInPt.join(', ')}`
		).toEqual([]);
		expect(
			missingInEn,
			`Keys present in pt-BR but missing in en: ${missingInEn.join(', ')}`
		).toEqual([]);
		expect(enKeys.length).toBe(ptKeys.length);
	});

	it('has 100% key parity between Spanish (es) and Portuguese (pt-BR)', () => {
		const missingInPt = esKeys.filter((k) => !ptKeys.includes(k));
		const missingInEs = ptKeys.filter((k) => !esKeys.includes(k));

		expect(
			missingInPt,
			`Keys present in es but missing in pt-BR: ${missingInPt.join(', ')}`
		).toEqual([]);
		expect(
			missingInEs,
			`Keys present in pt-BR but missing in es: ${missingInEs.join(', ')}`
		).toEqual([]);
		expect(esKeys.length).toBe(ptKeys.length);
	});

	it('has matching interpolation placeholders across all locales', () => {
		const mismatches = [];

		for (const key of enKeys) {
			const enPlaceholders = extractPlaceholders(enEntries[key]);
			const ptPlaceholders = extractPlaceholders(ptEntries[key] || '');
			const esPlaceholders = extractPlaceholders(esEntries[key] || '');

			if (JSON.stringify(enPlaceholders) !== JSON.stringify(ptPlaceholders)) {
				mismatches.push({
					key,
					locale: 'pt-BR',
					expected: enPlaceholders,
					actual: ptPlaceholders
				});
			}

			if (JSON.stringify(enPlaceholders) !== JSON.stringify(esPlaceholders)) {
				mismatches.push({
					key,
					locale: 'es',
					expected: enPlaceholders,
					actual: esPlaceholders
				});
			}
		}

		expect(
			mismatches,
			`Placeholder mismatches found:\n${JSON.stringify(mismatches, null, 2)}`
		).toEqual([]);
	});
});
