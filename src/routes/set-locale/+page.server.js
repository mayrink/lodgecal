import { fail, redirect } from '@sveltejs/kit';
import { LOCALE_COOKIE } from '$lib/constants.js';
import { resolveLocale } from '$lib/i18n.js';
import { asString } from '$lib/server/validation.js';
import { timingSafeEqual } from '$lib/server/csrf.js';

/**
 * Only same-site paths are allowed. A Referer is accepted only when it points at this origin.
 * @param {string} requested
 * @param {Request} request
 * @returns {string}
 */
function safeRedirectPath(requested, request) {
	const isLocalPath = (v) => /^\/(?![/\\])/.test(v);
	if (isLocalPath(requested)) return requested;
	const referer = request.headers.get('referer');
	if (referer) {
		try {
			const ref = new URL(referer);
			if (ref.origin === new URL(request.url).origin) return `${ref.pathname}${ref.search}`;
		} catch {
			// fall through
		}
	}
	return '/';
}

/** @type {import('./$types').PageServerLoad} */
export function load() {
	redirect(303, '/');
}

/** @type {import('./$types').Actions} */
export const actions = {
	default: async ({ request, locals, cookies }) => {
		const form = await request.formData();
		if (!timingSafeEqual(asString(form.get('csrf')), locals.csrf)) {
			return fail(403, { error: 'Invalid CSRF token.' });
		}
		const requestedLocale = asString(form.get('locale'));
		const locale = resolveLocale(requestedLocale);
		cookies.set(LOCALE_COOKIE, locale, {
			path: '/',
			httpOnly: false,
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 365
		});
		redirect(303, safeRedirectPath(asString(form.get('redirectTo')), request));
	}
};
