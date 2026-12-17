import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PERSON_STATUS, ROLES } from '$lib/constants.js';
import { personAuditShape, summarizeChange } from './audit.js';
import { closeDb, getDb } from './db.js';
import { hashPassword } from './passwords.js';
import { correctKnowledge, insertKnowledge, listKnowledge } from './repos/knowledge.js';
import {
	getPersonById,
	insertHouseholdPerson,
	insertPerson,
	isEmailTaken
} from './repos/people.js';
import { insertUser } from './repos/users.js';
import { createSession, deleteUserSessions, getSessionUser } from './sessions.js';
import { isValidLogoUrl } from './validation.js';

function tempDb() {
	const dir = mkdtempSync(join(tmpdir(), 'lodgecal-'));
	return getDb({ path: join(dir, 't.sqlite') });
}

const person = (over = {}) => ({
	fullName: 'Test Person',
	gender: 'MALE',
	birthDate: '1980-01-01',
	email: null,
	phone: null,
	status: PERSON_STATUS.ACTIVE,
	...over
});

async function makeUser(db, email = 'u@example.com') {
	const personId = insertPerson(db, person({ email }));
	const userId = insertUser(db, {
		personId,
		passwordHash: await hashPassword('temporary-password-ok'),
		role: ROLES.USER,
		mustChangePassword: false
	});
	return { personId, userId };
}

describe('audit summaries', () => {
	it('reports no change when a person is saved unchanged', () => {
		const row = {
			full_name: 'A B',
			gender: 'MALE',
			birth_date: '1980-01-01',
			email: 'a@b.c',
			phone: null,
			status: 'ACTIVE'
		};
		const value = {
			fullName: 'A B',
			gender: 'MALE',
			birthDate: '1980-01-01',
			email: 'a@b.c',
			phone: null,
			status: 'ACTIVE'
		};
		expect(summarizeChange(personAuditShape(row), value)).toBe('no field changes');
		expect(summarizeChange(personAuditShape(row), { ...value, phone: '123' })).toBe(
			'phone: null -> 123'
		);
	});
});

describe('sessions', () => {
	afterEach(() => closeDb());

	it('stores only a digest of the session id and still resolves the cookie value', async () => {
		const db = tempDb();
		const { userId } = await makeUser(db);
		const session = createSession(db, userId);
		const stored = db.prepare('SELECT id FROM sessions').all();
		expect(stored).toHaveLength(1);
		expect(stored[0].id).not.toBe(session.id);
		expect(getSessionUser(db, session.id)?.user.id).toBe(userId);
		expect(getSessionUser(db, stored[0].id)).toBeNull();
		deleteUserSessions(db, userId);
		expect(getSessionUser(db, session.id)).toBeNull();
	});
});

describe('household and email integrity', () => {
	afterEach(() => closeDb());

	it('rolls back the new person when the spouse slot is taken', async () => {
		const db = tempDb();
		const { userId } = await makeUser(db);
		expect(insertHouseholdPerson(db, userId, person({ fullName: 'Wife' }), 'SPOUSE').ok).toBe(true);
		const before = db.prepare('SELECT COUNT(*) AS n FROM people').get().n;
		const second = insertHouseholdPerson(db, userId, person({ fullName: 'Wife 2' }), 'SPOUSE');
		expect(second.ok).toBe(false);
		expect(db.prepare('SELECT COUNT(*) AS n FROM people').get().n).toBe(before);
	});

	it('rejects an unknown household user without leaving a person behind', () => {
		const db = tempDb();
		const res = insertHouseholdPerson(db, 9999, person(), 'CHILD');
		expect(res.ok).toBe(false);
		expect(db.prepare('SELECT COUNT(*) AS n FROM people').get().n).toBe(0);
	});

	it('detects an email held by someone else', async () => {
		const db = tempDb();
		const { personId } = await makeUser(db, 'taken@example.com');
		expect(isEmailTaken(db, 'taken@example.com')).toBe(true);
		expect(isEmailTaken(db, 'taken@example.com', personId)).toBe(false);
		expect(isEmailTaken(db, null)).toBe(false);
	});
});

describe('knowledge corrections keep history', () => {
	afterEach(() => closeDb());

	it('retires the old entry and inserts the corrected one', async () => {
		const db = tempDb();
		const { personId, userId } = await makeUser(db);
		const id = insertKnowledge(db, {
			personId,
			body: 'original',
			effectiveDate: '2026-01-01',
			authorUserId: userId
		});
		const newId = correctKnowledge(db, id, 'corrected', '2026-02-02', userId);
		expect(newId).not.toBe(id);
		expect(listKnowledge(db, personId).map((k) => k.body)).toEqual(['corrected']);
		expect(
			listKnowledge(db, personId, { includeRetired: true })
				.map((k) => k.body)
				.sort()
		).toEqual(['corrected', 'original']);
		expect(correctKnowledge(db, 99999, 'x', '2026-02-02', userId)).toBeNull();
		expect(getPersonById(db, personId)).toBeTruthy();
	});
});

describe('logo url validation', () => {
	it('accepts empty, relative and http(s) values only', () => {
		for (const ok of ['', '/images/logo.png', 'https://example.com/a.png', 'http://x.test/a'])
			expect(isValidLogoUrl(ok)).toBe(true);
		for (const bad of [
			'javascript:alert(1)',
			'data:image/png;base64,AA',
			'//evil.test/a.png',
			'logo.png'
		])
			expect(isValidLogoUrl(bad)).toBe(false);
	});
});

describe('password policy', () => {
	it('reports the rule that failed as an i18n key', async () => {
		const { checkPasswordPolicy, validatePasswordStrength } = await import('./passwords.js');
		expect(checkPasswordPolicy('short')?.key).toBe('auth.passwordMinLength');
		expect(checkPasswordPolicy('long-enough-password')).toBeNull();
		expect(validatePasswordStrength('short')).toMatch(/at least 10/);
		expect(validatePasswordStrength('long-enough-password')).toBeNull();
	});
});

describe('dashboard data', () => {
	afterEach(() => closeDb());

	it('gives identical results with a shared context as with per-call loading', async () => {
		const { collectUpcoming, loadUpcomingContext } = await import('./upcoming.js');
		const { today, addWeeks } = await import('$lib/dates.js');
		const db = tempDb();
		await makeUser(db, 'a@example.com');
		const from = today();
		const opts = {
			from,
			to: addWeeks(from, 60),
			includeInactive: true,
			terminology: {},
			isAdmin: true
		};
		const shared = collectUpcoming(db, opts, loadUpcomingContext(db));
		expect(shared.length).toBeGreaterThan(0);
		expect(shared).toEqual(collectUpcoming(db, opts));
	});
});
