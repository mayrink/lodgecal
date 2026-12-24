import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { recordAudit } from '../audit.js';
import { closeDb, getDb } from '../db.js';
import { listAccessLog } from './access-log.js';
import { insertPerson } from './people.js';
import { insertUser } from './users.js';

function setup() {
	const db = getDb({ path: join(mkdtempSync(join(tmpdir(), 'lodgecal-')), 't.sqlite') });
	const personId = insertPerson(db, {
		fullName: 'John Mason',
		gender: 'MALE',
		birthDate: '1970-01-01',
		email: 'john@example.com',
		phone: null,
		status: 'ACTIVE'
	});
	const userId = insertUser(db, {
		personId,
		passwordHash: 'x',
		role: 'USER',
		mustChangePassword: false
	});
	recordAudit(db, {
		actorEmail: 'john@example.com',
		action: 'login_failed',
		entityType: 'session',
		summary: 'Failed login'
	});
	recordAudit(db, {
		actorUserId: userId,
		action: 'person_update',
		entityType: 'person',
		entityId: personId,
		summary: 'phone: null -> 1'
	});
	recordAudit(db, {
		actorEmail: 'stranger@example.com',
		action: 'login_failed',
		entityType: 'session',
		summary: 'Failed login'
	});
	return { db, userId };
}

describe('access log', () => {
	afterEach(() => closeDb());

	it('lists newest first with actor and target names', () => {
		const { db } = setup();
		const { entries, hasMore } = listAccessLog(db);
		expect(entries.map((e) => e.actor_name)).toEqual([null, 'John Mason', 'John Mason']);
		expect(entries[1].target_name).toBe('John Mason');
		expect(hasMore).toBe(false);
	});

	it('filters by account (including failed sign-ins) and by kind', () => {
		const { db, userId } = setup();
		expect(listAccessLog(db, { userId }).entries).toHaveLength(2);
		expect(listAccessLog(db, { kind: 'signin' }).entries).toHaveLength(2);
		expect(listAccessLog(db, { userId, kind: 'change' }).entries).toHaveLength(1);
	});

	it('reports when there are more entries', () => {
		const { db } = setup();
		const page = listAccessLog(db, { limit: 2 });
		expect(page.entries).toHaveLength(2);
		expect(page.hasMore).toBe(true);
	});
});
