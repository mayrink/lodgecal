import { redirect } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth.js';

/** Old address, kept for bookmarks. @type {import('./$types').RequestHandler} */
export function GET({ locals }) {
	const user = requireUser(locals);
	redirect(303, `/family#person-${user.personId}`);
}
