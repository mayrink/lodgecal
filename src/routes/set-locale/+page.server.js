import { fail, redirect } from '@sveltejs/kit';
import { LOCALE_COOKIE } from '$lib/constants.js';
import { resolveLocale } from '$lib/i18n.js';
import { asString } from '$lib/server/validation.js';

/** @type {import('./$types').PageServerLoad} */
export function load() {
	redirect(303, '/');
}

/** @type {import('./$types').Actions} */
export const actions = {
	default: async ({ request, locals, cookies }) => {
		const form = await request.formData();
		if (asString(form.get('csrf')) !== locals.csrf) {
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
		const redirectTo = asString(form.get('redirectTo')) || request.headers.get('referer') || '/';
		redirect(303, redirectTo);
	}
};
