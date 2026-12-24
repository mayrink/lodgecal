export const ACCESS_LOG_PAGE_SIZE = 100;

const SIGN_IN_ACTIONS = `('login_success', 'login_failed', 'login_throttled')`;

// The affected record's name, resolved at read time so older entries get one too.
const TARGET_NAME = `CASE a.entity_type
	WHEN 'person' THEN (SELECT full_name FROM people WHERE id = a.entity_id)
	WHEN 'user' THEN (SELECT p.full_name FROM users u JOIN people p ON p.id = u.person_id WHERE u.id = a.entity_id)
	WHEN 'knowledge' THEN (SELECT p.full_name FROM knowledge_entries k JOIN people p ON p.id = k.person_id WHERE k.id = a.entity_id)
	WHEN 'household_membership' THEN (SELECT p.full_name FROM household_memberships h JOIN people p ON p.id = h.person_id WHERE h.id = a.entity_id)
	WHEN 'event' THEN (SELECT title FROM events WHERE id = a.entity_id)
	WHEN 'event_type' THEN (SELECT label FROM event_types WHERE id = a.entity_id)
END`;

/**
 * Audit entries, newest first. Failed sign-ins carry only an email, so actors are
 * matched by user id and, failing that, by email.
 * @param {import('better-sqlite3').Database} db
 * @param {{ userId?: number | null, kind?: 'all' | 'signin' | 'change', limit?: number }} [opts]
 */
export function listAccessLog(
	db,
	{ userId = null, kind = 'all', limit = ACCESS_LOG_PAGE_SIZE } = {}
) {
	const where = [];
	const params = [];
	if (userId) {
		where.push(`(a.actor_user_id = ? OR lower(a.actor_email) =
			(SELECT lower(p.email) FROM users u JOIN people p ON p.id = u.person_id WHERE u.id = ?))`);
		params.push(userId, userId);
	}
	if (kind === 'signin') where.push(`a.action IN ${SIGN_IN_ACTIONS}`);
	if (kind === 'change') where.push(`a.action NOT IN ${SIGN_IN_ACTIONS}`);

	// One extra row tells us whether there is more to load.
	const rows = db
		.prepare(
			`SELECT a.id, a.action, a.entity_type, a.summary, a.created_at, a.actor_email,
				COALESCE(
					(SELECT p.full_name FROM users u JOIN people p ON p.id = u.person_id WHERE u.id = a.actor_user_id),
					(SELECT full_name FROM people WHERE lower(email) = lower(a.actor_email) LIMIT 1)
				) AS actor_name,
				${TARGET_NAME} AS target_name
			 FROM audit_log a
			 ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
			 ORDER BY a.id DESC
			 LIMIT ?`
		)
		.all(...params, limit + 1);

	return { entries: rows.slice(0, limit), hasMore: rows.length > limit };
}

/**
 * Accounts that can be picked in the "who" filter.
 * @param {import('better-sqlite3').Database} db
 */
export function listAccessLogActors(db) {
	return db
		.prepare(
			`SELECT u.id, p.full_name FROM users u JOIN people p ON p.id = u.person_id
			 ORDER BY p.full_name COLLATE NOCASE`
		)
		.all();
}
