import { formatDayMonthLong } from '$lib/dates.js';
import { honorificName } from '$lib/display.js';
import { t } from '$lib/i18n.js';
import { requireUser } from '$lib/server/auth.js';
import { listBrothersDirectory } from '$lib/server/repos/people.js';

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
	const user = requireUser(locals);
	const isAdmin = user.role === 'ADMIN';
	const terminology = locals.lodge?.terminology ?? {};
	const raw = listBrothersDirectory(locals.db, { includeInactive: isAdmin });

	// Read-only directory: management lives in Administration. The birth year never
	// leaves the server.
	const brothers = raw.map((row) => {
		const sleeping = isAdmin && row.status !== 'ACTIVE';
		return {
			id: row.person_id,
			name: honorificName(row, terminology),
			fullName: row.full_name,
			birthMonthDay: (row.birth_date || '').slice(5),
			birthday: formatDayMonthLong(row.birth_date, locals.locale),
			phone: row.phone || '',
			email: row.email || '',
			you: row.person_id === user.personId,
			sleeping,
			statusLabel: sleeping
				? t(locals.locale, row.status === 'DEPARTED' ? 'brothers.departed' : 'brothers.sleeping')
				: null
		};
	});

	return { isAdmin, brothers, locale: locals.locale };
}
