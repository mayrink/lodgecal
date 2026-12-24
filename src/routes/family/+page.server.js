import { fail } from '@sveltejs/kit';
import { PERSON_STATUS, RELATIONSHIPS } from '$lib/constants.js';
import { ageOn, formatDateShortYear, formatDayMonthLong, plainDate, today } from '$lib/dates.js';
import { t } from '$lib/i18n.js';
import { personAuditShape, recordAudit, summarizeChange } from '$lib/server/audit.js';
import { requireUser } from '$lib/server/auth.js';
import { csrfError } from '$lib/server/forms.js';
import {
	correctKnowledge,
	getKnowledgeById,
	insertKnowledge,
	listKnowledge,
	retireKnowledge
} from '$lib/server/repos/knowledge.js';
import {
	canAccessPerson,
	getHousehold,
	getPersonById,
	insertHouseholdPerson,
	isEmailTaken,
	personHasUserAccount,
	updatePerson
} from '$lib/server/repos/people.js';
import { asString, validatePersonInput } from '$lib/server/validation.js';

function formatNotes(entries, locale = 'en') {
	return entries.map((e) => ({
		id: e.id,
		body: e.body,
		effectiveDate: e.effective_date,
		dateFormatted: formatDateShortYear(e.effective_date, locale),
		authorName: e.author_name
	}));
}

function relationDescription(member, terminology, isSelf, locale = 'en') {
	if (isSelf) return t(locale, 'relations.youBrother');
	if (member.relationship === 'SPOUSE') {
		if (member.gender === 'FEMALE') return t(locale, 'relations.yourWife');
		if (member.gender === 'MALE') return t(locale, 'relations.yourHusband');
		return t(locale, 'relations.yourSpouse');
	}
	const age = ageOn(member.birth_date);
	if (member.gender === 'FEMALE') return t(locale, 'relations.yourDaughterAge', { age });
	if (member.gender === 'MALE') return t(locale, 'relations.yourSonAge', { age });
	return t(locale, 'relations.yourChildAge', { age });
}

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
	const user = requireUser(locals);
	const terminology = locals.lodge?.terminology ?? {};
	const rawHousehold = getHousehold(locals.db, user.id);
	const selfPerson = getPersonById(locals.db, user.personId);
	const isAdmin = user.role === 'ADMIN';

	const childrenSorted = [...(rawHousehold?.children ?? [])].sort((a, b) =>
		(a.birth_date ?? '').localeCompare(b.birth_date ?? '')
	);

	const allMembers = [
		{
			...selfPerson,
			isSelf: true,
			relationship: 'SELF',
			hasAccount: true,
			age: isAdmin ? ageOn(selfPerson.birth_date) : null,
			relLabel: relationDescription(selfPerson, terminology, true, locals.locale),
			birthdayFormatted: formatDayMonthLong(selfPerson.birth_date, locals.locale),
			notes: formatNotes(listKnowledge(locals.db, selfPerson.id), locals.locale)
		},
		...(rawHousehold?.spouse
			? [
					{
						...rawHousehold.spouse,
						isSelf: false,
						relationship: 'SPOUSE',
						hasAccount: Boolean(rawHousehold.spouse.has_account),
						age: ageOn(rawHousehold.spouse.birth_date),
						relLabel: `${relationDescription(rawHousehold.spouse, terminology, false, locals.locale)}, ${t(locals.locale, 'relations.ageSuffix', { age: ageOn(rawHousehold.spouse.birth_date) })}`,
						birthdayFormatted: formatDayMonthLong(rawHousehold.spouse.birth_date, locals.locale),
						notes: formatNotes(listKnowledge(locals.db, rawHousehold.spouse.id), locals.locale)
					}
				]
			: []),
		...childrenSorted.map((child) => ({
			...child,
			isSelf: false,
			relationship: 'CHILD',
			hasAccount: Boolean(child.has_account),
			age: ageOn(child.birth_date),
			relLabel: relationDescription(
				{ ...child, relationship: 'CHILD' },
				terminology,
				false,
				locals.locale
			),
			birthdayFormatted: formatDayMonthLong(child.birth_date, locals.locale),
			notes: formatNotes(listKnowledge(locals.db, child.id), locals.locale)
		}))
	];

	return {
		csrf: locals.csrf,
		isAdmin,
		locale: locals.locale,
		today: today().toString(),
		hasSpouse: Boolean(rawHousehold?.spouse),
		members: allMembers,
		household: {
			spouse: rawHousehold?.spouse
				? { ...rawHousehold.spouse, hasAccount: Boolean(rawHousehold.spouse.has_account) }
				: null,
			children: childrenSorted.map((c) => ({ ...c, hasAccount: Boolean(c.has_account) }))
		}
	};
}

/** @type {import('./$types').Actions} */
export const actions = {
	saveSelf: async ({ request, locals }) => {
		const user = requireUser(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}
		const before = getPersonById(locals.db, user.personId);
		const parsed = validatePersonInput({
			fullName: form.get('fullName'),
			gender: form.get('gender') || before.gender,
			birthDate: form.get('birthDate'),
			email: form.get('email') || before.email,
			phone: form.get('phone'),
			status: before.status
		});
		if (!parsed.ok) return fail(400, { error: t(locals.locale, parsed.key) });
		if (isEmailTaken(locals.db, parsed.value.email, user.personId)) {
			return fail(400, {
				errorKey: 'family.emailInUse',
				error: t(locals.locale, 'family.emailInUse')
			});
		}
		if (!parsed.value.email) {
			return fail(400, {
				errorKey: 'family.emailRequired',
				error: t(locals.locale, 'family.emailRequired')
			});
		}
		updatePerson(locals.db, user.personId, { ...parsed.value, status: before.status });
		recordAudit(locals.db, {
			actorUserId: user.id,
			actorEmail: parsed.value.email,
			action: 'person_update_self',
			entityType: 'person',
			entityId: user.personId,
			summary: summarizeChange(personAuditShape(before), parsed.value)
		});
		return { saved: true };
	},

	addMember: async ({ request, locals }) => {
		const user = requireUser(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}
		const relationship = asString(form.get('relationship')).toUpperCase();
		if (relationship !== RELATIONSHIPS.SPOUSE && relationship !== RELATIONSHIPS.CHILD) {
			return fail(400, {
				errorKey: 'family.invalidRelationship',
				error: t(locals.locale, 'family.invalidRelationship')
			});
		}
		const parsed = validatePersonInput({
			fullName: form.get('fullName'),
			gender: form.get('gender'),
			birthDate: form.get('birthDate'),
			email: form.get('email'),
			phone: form.get('phone'),
			status: PERSON_STATUS.ACTIVE
		});
		if (!parsed.ok) return fail(400, { error: t(locals.locale, parsed.key) });
		if (isEmailTaken(locals.db, parsed.value.email, null)) {
			return fail(400, {
				errorKey: 'family.emailInUse',
				error: t(locals.locale, 'family.emailInUse')
			});
		}
		const created = insertHouseholdPerson(locals.db, user.id, parsed.value, relationship);
		if (!created.ok) return fail(400, { error: t(locals.locale, created.key) });
		const personId = created.personId;
		recordAudit(locals.db, {
			actorUserId: user.id,
			actorEmail: locals.person?.email,
			action: 'household_member_create',
			entityType: 'person',
			entityId: personId,
			summary: `Added ${relationship.toLowerCase()} ${parsed.value.fullName}`
		});
		return { saved: true };
	},

	saveMember: async ({ request, locals }) => {
		const user = requireUser(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}
		const personId = Number(asString(form.get('personId')));
		const household = getHousehold(locals.db, user.id);
		const belongs =
			household?.spouse?.id === personId ||
			(household?.children ?? []).some((c) => c.id === personId);
		if (!belongs) {
			return fail(403, {
				errorKey: 'family.editOwnHouseholdOnly',
				error: t(locals.locale, 'family.editOwnHouseholdOnly')
			});
		}
		if (personHasUserAccount(locals.db, personId)) {
			return fail(403, {
				errorKey: 'family.personManagesOwn',
				error: t(locals.locale, 'family.personManagesOwn')
			});
		}
		const before = getPersonById(locals.db, personId);
		if (!before) {
			return fail(404, {
				errorKey: 'family.personNotFound',
				error: t(locals.locale, 'family.personNotFound')
			});
		}
		const parsed = validatePersonInput({
			fullName: form.get('fullName'),
			gender: form.get('gender') || before.gender,
			birthDate: form.get('birthDate'),
			email: form.get('email'),
			phone: form.get('phone'),
			status: before.status
		});
		if (!parsed.ok) return fail(400, { error: t(locals.locale, parsed.key) });
		if (isEmailTaken(locals.db, parsed.value.email, personId)) {
			return fail(400, {
				errorKey: 'family.emailInUse',
				error: t(locals.locale, 'family.emailInUse')
			});
		}
		updatePerson(locals.db, personId, { ...parsed.value, status: before.status });
		recordAudit(locals.db, {
			actorUserId: user.id,
			actorEmail: locals.person?.email,
			action: 'person_update_household',
			entityType: 'person',
			entityId: personId,
			summary: `Updated household member ${parsed.value.fullName}`
		});
		return { saved: true };
	},

	addNote: async ({ request, locals }) => {
		const user = requireUser(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}
		const personId = Number(asString(form.get('personId')));
		if (!canAccessPerson(locals.db, user, personId)) {
			return fail(403, {
				errorKey: 'family.notesOwnHouseholdOnly',
				error: t(locals.locale, 'family.notesOwnHouseholdOnly')
			});
		}
		if (personId !== user.personId && personHasUserAccount(locals.db, personId)) {
			return fail(403, {
				errorKey: 'family.personManagesOwnNotes',
				error: t(locals.locale, 'family.personManagesOwnNotes')
			});
		}
		const body = asString(form.get('body'));
		const effectiveDate = asString(form.get('effectiveDate')) || today().toString();
		if (!body) {
			return fail(400, {
				errorKey: 'family.noteTextRequired',
				error: t(locals.locale, 'family.noteTextRequired')
			});
		}
		try {
			plainDate(effectiveDate);
		} catch {
			return fail(400, {
				errorKey: 'family.validDateRequired',
				error: t(locals.locale, 'family.validDateRequired')
			});
		}
		const id = insertKnowledge(locals.db, {
			personId,
			body,
			effectiveDate,
			authorUserId: user.id
		});
		recordAudit(locals.db, {
			actorUserId: user.id,
			actorEmail: locals.person?.email,
			action: 'knowledge_create',
			entityType: 'knowledge',
			entityId: id,
			summary: `Added birthday note for person ${personId}`
		});
		return { saved: true };
	},

	editNote: async ({ request, locals }) => {
		const user = requireUser(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}
		const knowledgeId = Number(asString(form.get('knowledgeId')));
		const entry = getKnowledgeById(locals.db, knowledgeId);
		if (!entry || !canAccessPerson(locals.db, user, entry.person_id)) {
			return fail(404, {
				errorKey: 'family.noteNotFound',
				error: t(locals.locale, 'family.noteNotFound')
			});
		}
		const body = asString(form.get('body'));
		const effectiveDate = asString(form.get('effectiveDate')) || entry.effective_date;
		if (!body) {
			return fail(400, {
				errorKey: 'family.noteTextRequired',
				error: t(locals.locale, 'family.noteTextRequired')
			});
		}
		try {
			plainDate(effectiveDate);
		} catch {
			return fail(400, {
				errorKey: 'family.validDateRequired',
				error: t(locals.locale, 'family.validDateRequired')
			});
		}
		correctKnowledge(locals.db, knowledgeId, body, effectiveDate, user.id);
		recordAudit(locals.db, {
			actorUserId: user.id,
			actorEmail: locals.person?.email,
			action: 'knowledge_update',
			entityType: 'knowledge',
			entityId: knowledgeId,
			summary: `Corrected note ${knowledgeId}`
		});
		return { saved: true };
	},

	removeNote: async ({ request, locals }) => {
		const user = requireUser(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}
		const knowledgeId = Number(asString(form.get('knowledgeId')));
		const entry = getKnowledgeById(locals.db, knowledgeId);
		if (!entry || !canAccessPerson(locals.db, user, entry.person_id)) {
			return fail(404, {
				errorKey: 'family.noteNotFound',
				error: t(locals.locale, 'family.noteNotFound')
			});
		}
		retireKnowledge(locals.db, knowledgeId);
		recordAudit(locals.db, {
			actorUserId: user.id,
			actorEmail: locals.person?.email,
			action: 'knowledge_retire',
			entityType: 'knowledge',
			entityId: knowledgeId,
			summary: `Removed birthday note ${knowledgeId}`
		});
		return { saved: true };
	}
};
