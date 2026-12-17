import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PERSON_STATUS, ROLES } from '$lib/constants.js';
import { resetPasswordAction, toggleSleepAction } from './account-actions.js';
import { closeDb, getDb } from './db.js';
import { hashPassword } from './passwords.js';
import { insertPerson } from './repos/people.js';
import { insertUser } from './repos/users.js';
import { createSession, getSessionUser } from './sessions.js';

const KEYS = {
	notFound: 'brothers.notFound',
	invalidRole: 'brothers.invalidRole',
	emailRequired: 'brothers.emailRequired',
	cannotRemoveOwnAdmin: 'brothers.cannotRemoveOwnAdmin',
	emailInUse: 'brothers.emailInUse',
	cannotSleepOwn: 'brothers.cannotSleepOwn'
};

async function account(db, email, role) {
	const personId = insertPerson(db, {
		fullName: email,
		gender: 'MALE',
		birthDate: '1980-01-01',
		email,
		phone: null,
		status: PERSON_STATUS.ACTIVE
	});
	const userId = insertUser(db, {
		personId,
		passwordHash: await hashPassword('temporary-password-ok'),
		role,
		mustChangePassword: false
	});
	return { personId, userId };
}

function event(db, admin, userId) {
	const form = new FormData();
	form.set('csrf', 'tok');
	form.set('userId', String(userId));
	return {
		locals: {
			db,
			csrf: 'tok',
			locale: 'en',
			user: { id: admin.userId, role: ROLES.ADMIN, mustChangePassword: false },
			person: { email: 'admin@x.test' }
		},
		request: { formData: async () => form }
	};
}

describe('shared account actions', () => {
	afterEach(() => closeDb());

	const open = () => getDb({ path: join(mkdtempSync(join(tmpdir(), 'lodgecal-')), 't.sqlite') });

	it('refuses to put the acting admin to sleep', async () => {
		const db = open();
		const admin = await account(db, 'admin@x.test', ROLES.ADMIN);
		const res = await toggleSleepAction(KEYS)(event(db, admin, admin.userId));
		expect(res.status).toBe(400);
		expect(res.data.errorKey).toBe('brothers.cannotSleepOwn');
	});

	it('evicts the target sessions when a password is reset', async () => {
		const db = open();
		const admin = await account(db, 'admin@x.test', ROLES.ADMIN);
		const target = await account(db, 'bro@x.test', ROLES.USER);
		const session = createSession(db, target.userId);
		const res = await resetPasswordAction(KEYS)(event(db, admin, target.userId));
		expect(res.generatedPassword).toBeTruthy();
		expect(getSessionUser(db, session.id)).toBeNull();
	});

	it('returns 404 for an unknown account', async () => {
		const db = open();
		const admin = await account(db, 'admin@x.test', ROLES.ADMIN);
		const res = await toggleSleepAction(KEYS)(event(db, admin, 9999));
		expect(res.status).toBe(404);
	});
});
