import { GENDERS, PERSON_STATUS, ROLES } from '../constants.js';
import { Temporal, isValidIsoDate, plainDate, today } from '../dates.js';

/**
 * @param {unknown} value
 * @returns {string}
 */
export function asString(value) {
	return typeof value === 'string' ? value.trim() : '';
}

/**
 * @param {string} email
 * @returns {string}
 */
export function normalizeEmail(email) {
	return asString(email).toLowerCase();
}

/**
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
	if (!email) return false;
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * @param {string} gender
 * @returns {boolean}
 */
export function isValidGender(gender) {
	return Object.values(GENDERS).includes(gender);
}

/**
 * @param {string} status
 * @returns {boolean}
 */
export function isValidPersonStatus(status) {
	return Object.values(PERSON_STATUS).includes(status);
}

/**
 * @param {string} role
 * @returns {boolean}
 */
export function isValidRole(role) {
	return Object.values(ROLES).includes(role);
}

/**
 * @param {Record<string, unknown>} input
 * @returns {{ ok: true, value: object } | { ok: false, error: string }}
 */
export function validatePersonInput(input) {
	const fullName = asString(input.fullName ?? input.full_name);
	const gender = asString(input.gender).toUpperCase();
	let birthDate = asString(input.birthDate ?? input.birth_date);
	const emailRaw = asString(input.email);
	const email = emailRaw ? normalizeEmail(emailRaw) : '';
	const phone = asString(input.phone);
	const status = asString(input.status || PERSON_STATUS.ACTIVE).toUpperCase();

	// Normalise flexible date formats (e.g. DD/MM/YYYY or DD-MM-YYYY) into ISO YYYY-MM-DD using Temporal.PlainDate
	const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(birthDate);
	if (dmyMatch) {
		try {
			const day = Number(dmyMatch[1]);
			const month = Number(dmyMatch[2]);
			const year = Number(dmyMatch[3]);
			birthDate = Temporal.PlainDate.from({ year, month, day }).toString();
		} catch {
			// fallback to standard validation below
		}
	}

	if (!fullName)
		return { ok: false, error: 'Full name is required.', key: 'errors.fullNameRequired' };
	if (!isValidGender(gender))
		return { ok: false, error: 'Gender is required.', key: 'auth.genderRequired' };
	if (!birthDate || !isValidIsoDate(birthDate)) {
		return {
			ok: false,
			error: 'A valid date of birth (YYYY-MM-DD) is required.',
			key: 'errors.birthDateInvalid'
		};
	}
	if (Temporal.PlainDate.compare(plainDate(birthDate), today()) > 0) {
		return {
			ok: false,
			error: 'Date of birth cannot be in the future.',
			key: 'errors.birthDateFuture'
		};
	}
	if (email && !isValidEmail(email))
		return { ok: false, error: 'Email is invalid.', key: 'errors.emailInvalid' };
	if (!isValidPersonStatus(status))
		return { ok: false, error: 'Invalid status.', key: 'errors.statusInvalid' };

	return {
		ok: true,
		value: {
			fullName,
			gender,
			birthDate,
			email: email || null,
			phone: phone || null,
			status
		}
	};
}

/**
 * Logo URLs may be empty, a site-relative path, or an http(s) URL. Anything else
 * (javascript:, data:, protocol-relative //host) is rejected.
 * @param {string} value
 * @returns {boolean}
 */
export function isValidLogoUrl(value) {
	if (!value) return true;
	if (/^\/(?![/\\])/.test(value)) return true;
	try {
		const url = new URL(value);
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

/**
 * @param {number} weeks
 * @returns {boolean}
 */
export function isValidUpcomingWeeks(weeks) {
	return Number.isInteger(weeks) && weeks >= 1 && weeks <= 52;
}
