import { createHash, randomBytes } from 'node:crypto';
import { SESSION_COOKIE } from '../constants.js';
import { Temporal, nowInstant, nowIso } from '../dates.js';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * @returns {string}
 */
export function createSessionId() {
	return randomBytes(32).toString('hex');
}

/**
 * Only a SHA-256 digest of the session id is stored, so a leaked database copy
 * cannot be replayed as live session cookies.
 * @param {string} sessionId
 * @returns {string}
 */
export function hashSessionId(sessionId) {
	return createHash('sha256').update(sessionId).digest('hex');
}

/**
 * @param {import('better-sqlite3').Database} db
 * @param {number} userId
 * @returns {{ id: string, expiresAt: string }} the raw id (for the cookie) and its expiry
 */
export function createSession(db, userId) {
	const id = createSessionId();
	const expiresAt = nowInstant().add({ milliseconds: SESSION_TTL_MS }).toString();
	db.prepare('INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
		hashSessionId(id),
		userId,
		expiresAt,
		nowIso()
	);
	return { id, expiresAt };
}

/**
 * @param {import('better-sqlite3').Database} db
 * @param {string | undefined} sessionId
 * @returns {{ user: object, person: object, sessionId: string } | null}
 */
export function getSessionUser(db, sessionId) {
	if (!sessionId) return null;
	const sessionHash = hashSessionId(sessionId);
	const row = db
		.prepare(
			`SELECT
				s.id AS session_id,
				s.expires_at,
				u.id AS user_id,
				u.person_id,
				u.role,
				u.must_change_password,
				p.full_name,
				p.email,
				p.gender,
				p.birth_date,
				p.phone,
				p.status AS person_status
			 FROM sessions s
			 JOIN users u ON u.id = s.user_id
			 JOIN people p ON p.id = u.person_id
			 WHERE s.id = ? AND u.deleted_at IS NULL`
		)
		.get(sessionHash);

	if (!row) return null;
	if (row.person_status !== 'ACTIVE') {
		db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionHash);
		return null;
	}
	if (Temporal.Instant.compare(Temporal.Instant.from(row.expires_at), nowInstant()) <= 0) {
		db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionHash);
		return null;
	}

	return {
		sessionId,
		user: {
			id: row.user_id,
			personId: row.person_id,
			role: row.role,
			mustChangePassword: Boolean(row.must_change_password)
		},
		person: {
			id: row.person_id,
			fullName: row.full_name,
			email: row.email,
			gender: row.gender,
			birthDate: row.birth_date,
			phone: row.phone,
			status: row.person_status
		}
	};
}

/**
 * @param {import('better-sqlite3').Database} db
 * @param {string} sessionId
 */
export function deleteSession(db, sessionId) {
	db.prepare('DELETE FROM sessions WHERE id = ?').run(hashSessionId(sessionId));
}

/**
 * @param {import('better-sqlite3').Database} db
 * @param {number} userId
 */
export function deleteUserSessions(db, userId) {
	db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

/**
 * @param {import('better-sqlite3').Database} db
 */
export function purgeExpiredSessions(db) {
	db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso());
}

/**
 * @param {import('@sveltejs/kit').Cookies} cookies
 * @param {string} sessionId
 * @param {string} expiresAt
 */
export function setSessionCookie(cookies, sessionId, expiresAt) {
	const remainingSeconds = Math.max(
		0,
		Math.floor(
			(Temporal.Instant.from(expiresAt).epochMilliseconds - nowInstant().epochMilliseconds) / 1000
		)
	);
	cookies.set(SESSION_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		maxAge: remainingSeconds
	});
}

/**
 * @param {import('@sveltejs/kit').Cookies} cookies
 */
export function clearSessionCookie(cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
