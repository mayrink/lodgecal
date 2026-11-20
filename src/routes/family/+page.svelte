<script>
	import { enhance } from '$app/forms';
	import { Temporal } from '$lib/dates.js';
	import Icon from '$lib/components/Icon.svelte';
	import Toast from '$lib/components/Toast.svelte';
	import { createTranslator } from '$lib/i18n.js';

	let { data, form } = $props();
	const terms = $derived(data.lodge?.terminology ?? {});
	const t = $derived(createTranslator(data.locale));

	let editingPersonId = $state(null);
	let editingNoteId = $state(null);
	let addingMember = $state(false);
	let toastKey = $state(0);

	function enhanceSave() {
		return () =>
			async ({ result, update }) => {
				await update();
				if (result.type === 'success') {
					editingPersonId = null;
					editingNoteId = null;
					addingMember = false;
					toastKey = Temporal.Now.instant().epochMilliseconds;
				}
			};
	}

	function firstName(fullName) {
		return (fullName || '').trim().split(/\s+/)[0] || 'them';
	}

	function placeholderFor(member) {
		if (member.isSelf) return t('family.placeholderSelf');
		if (member.relationship === 'SPOUSE') return t('family.placeholderSpouse');
		return t('family.placeholderChild');
	}
</script>

<div class="family-page">
	<h1>{t('family.title')}</h1>
	<p class="page-lead">
		{t('family.lead')}
	</p>

	{#if form?.error}
		<p class="error" role="alert">{form.errorKey ? t(form.errorKey) : form.error}</p>
	{/if}
	{#if form?.saved}
		{#key toastKey}
			<Toast message={t('family.savedToast')} duration={4000} />
		{/key}
	{/if}

	<div class="family-cards">
		{#each data.members as member (member.id)}
			<section id="person-{member.id}" class="surface-card gold-top member-card">
				<div class="member-head">
					<div class="member-identity">
						<h2>{member.full_name}</h2>
						<div class="member-rel">
							{member.relLabel}{#if member.isSelf && data.isAdmin && member.age != null}, {t(
									'relations.ageSuffix',
									{ age: member.age }
								)}{/if}
						</div>
					</div>

					<div class="member-meta">
						<div>
							<span class="muted">{t('family.birthdayLabel')}</span>
							<strong>{member.birthdayFormatted}</strong>
						</div>
						{#if member.phone}
							<div><span class="muted">{t('family.phoneLabel')}</span> {member.phone}</div>
						{/if}
						{#if member.email}
							<div><span class="muted">{t('family.emailLabel')}</span> {member.email}</div>
						{/if}
					</div>
					{#if member.isSelf || !member.hasAccount}
						<button
							type="button"
							class="secondary edit-person-btn"
							onclick={() => (editingPersonId = editingPersonId === member.id ? null : member.id)}
						>
							{editingPersonId === member.id ? t('family.close') : t('family.editDetails')}
						</button>
					{/if}
				</div>

				{#if editingPersonId === member.id}
					<form
						method="POST"
						action={member.isSelf ? '?/saveSelf' : '?/saveMember'}
						class="inline-edit-panel"
						use:enhance={enhanceSave()}
					>
						<input type="hidden" name="csrf" value={data.csrf} />
						{#if !member.isSelf}
							<input type="hidden" name="personId" value={member.id} />
						{/if}
						<div class="field-grid">
							<div class="field">
								<label for="fn-{member.id}">{t('family.fullName')}</label>
								<input
									id="fn-{member.id}"
									name="fullName"
									value={member.full_name}
									required
									autocomplete="name"
								/>
							</div>
							<div class="field">
								<label for="bd-{member.id}">{t('family.birthDate')}</label>
								<input
									id="bd-{member.id}"
									name="birthDate"
									type="date"
									value={member.birth_date}
									max={data.today}
									required
								/>
							</div>
							<div class="field">
								<label for="gn-{member.id}">{t('family.gender')}</label>
								<select id="gn-{member.id}" name="gender" value={member.gender} required>
									<option value="MALE">{t('auth.male')}</option>
									<option value="FEMALE">{t('auth.female')}</option>
									<option value="OTHER">{t('auth.other')}</option>
								</select>
							</div>
							<div class="field">
								<label for="ph-{member.id}">{t('family.phone')}</label>
								<input
									id="ph-{member.id}"
									name="phone"
									type="tel"
									value={member.phone ?? ''}
									autocomplete="tel"
								/>
							</div>
							<div class="field field-full">
								<label for="em-{member.id}"
									>{member.isSelf ? t('family.emailSignIn') : t('family.emailOptional')}</label
								>
								<input
									id="em-{member.id}"
									name="email"
									type="email"
									value={member.email ?? ''}
									required={member.isSelf}
									autocomplete="email"
								/>
							</div>
						</div>
						<div class="inline-edit-actions">
							<button type="submit">{t('family.saveDetails')}</button>
							<button type="button" class="secondary" onclick={() => (editingPersonId = null)}>
								{t('family.cancel')}
							</button>
						</div>
					</form>
				{/if}

				<div class="notes-block">
					<h3>{t('family.notesTitle')}</h3>
					<p class="notes-hint">
						{t('family.notesHint', { name: firstName(member.full_name) })}
					</p>

					{#if member.notes?.length}
						<ul class="notes-list">
							{#each member.notes as note (note.id)}
								<li class="note-item">
									{#if editingNoteId === note.id}
										<form
											method="POST"
											action="?/editNote"
											class="note-edit-form"
											use:enhance={enhanceSave()}
										>
											<input type="hidden" name="csrf" value={data.csrf} />
											<input type="hidden" name="knowledgeId" value={note.id} />
											<input
												type="text"
												name="body"
												value={note.body}
												required
												aria-label="Note text"
											/>
											<input
												type="date"
												name="effectiveDate"
												value={note.effectiveDate}
												required
												aria-label="Note date"
												class="note-date-input"
											/>
											<button type="submit">{t('family.save')}</button>
											<button
												type="button"
												class="secondary"
												onclick={() => (editingNoteId = null)}
											>
												{t('family.cancel')}
											</button>
										</form>
									{:else}
										<div class="note-content">
											<span class="note-text">{note.body}</span>
											<time class="note-date-badge" datetime={note.effectiveDate}
												>{note.dateFormatted}</time
											>
										</div>
										<div class="note-actions">
											<button
												type="button"
												class="note-icon-btn"
												onclick={() => (editingNoteId = note.id)}
												aria-label="{t('family.editNote')}: {note.body}"
												title={t('family.editNote')}
											>
												<Icon name="edit" />
											</button>
											<form method="POST" action="?/removeNote" use:enhance>
												<input type="hidden" name="csrf" value={data.csrf} />
												<input type="hidden" name="knowledgeId" value={note.id} />
												<button
													type="submit"
													class="note-icon-btn"
													aria-label="{t('family.removeNote')}: {note.body}"
													title={t('family.removeNote')}
												>
													<Icon name="close" />
												</button>
											</form>
										</div>
									{/if}
								</li>
							{/each}
						</ul>
					{:else}
						<div class="empty-notes-box">{t('family.noNotesBox')}</div>
					{/if}

					<form
						method="POST"
						action="?/addNote"
						class="add-note-form"
						use:enhance={() => {
							return async ({ result, update }) => {
								await update({ reset: result.type === 'success' });
							};
						}}
					>
						<input type="hidden" name="csrf" value={data.csrf} />
						<input type="hidden" name="personId" value={member.id} />
						<div class="add-note-input-wrap">
							<label class="sr-only" for="new-note-{member.id}"
								>{t('family.newNoteLabel', { name: member.full_name })}</label
							>
							<input
								id="new-note-{member.id}"
								name="body"
								type="text"
								placeholder={placeholderFor(member)}
								required
							/>
						</div>
						<div class="add-note-date-wrap">
							<label class="sr-only" for="new-note-date-{member.id}">Date</label>
							<input
								id="new-note-date-{member.id}"
								name="effectiveDate"
								type="date"
								value={data.today}
								title={t('family.noteDateTitle')}
								required
							/>
						</div>
						<button type="submit" class="accent">{t('family.addNote')}</button>
					</form>
				</div>
			</section>
		{/each}
	</div>

	<div class="gold-callout family-bottom-bar">
		<div class="bottom-bar-text">
			<div class="bottom-bar-title">{t('family.bottomTitle')}</div>
			<div>
				{t('family.bottomBody')}
			</div>
		</div>
		<button
			type="button"
			class="secondary bottom-bar-btn"
			onclick={() => (addingMember = !addingMember)}
		>
			{addingMember ? t('family.close') : t('family.addFamilyMember')}
		</button>
	</div>

	{#if addingMember}
		<form
			method="POST"
			action="?/addMember"
			class="surface-card gold-top add-member-card"
			use:enhance={enhanceSave()}
		>
			<h2>{t('family.addFamilyMember')}</h2>
			<input type="hidden" name="csrf" value={data.csrf} />
			<div class="field-grid">
				<div class="field">
					<label for="add-rel">{t('family.relationship')}</label>
					<select id="add-rel" name="relationship" required>
						{#if !data.hasSpouse}
							<option value="SPOUSE">{terms.spouse || t('terms.spouse')}</option>
						{/if}
						<option value="CHILD">{terms.child || t('terms.child')}</option>
					</select>
				</div>
				<div class="field">
					<label for="add-gender">{t('family.gender')}</label>
					<select id="add-gender" name="gender" required>
						<option value="">{t('auth.select')}</option>
						<option value="FEMALE">{t('auth.female')}</option>
						<option value="MALE">{t('auth.male')}</option>
						<option value="OTHER">{t('auth.other')}</option>
					</select>
				</div>
				<div class="field">
					<label for="add-name">{t('family.fullName')}</label>
					<input id="add-name" name="fullName" required />
				</div>
				<div class="field">
					<label for="add-birth">{t('family.birthDate')}</label>
					<input id="add-birth" name="birthDate" type="date" max={data.today} required />
				</div>
				<div class="field">
					<label for="add-phone">{t('family.phoneOptional')}</label>
					<input id="add-phone" name="phone" type="tel" />
				</div>
				<div class="field">
					<label for="add-email">{t('family.emailOptional')}</label>
					<input id="add-email" name="email" type="email" />
				</div>
			</div>
			<div class="inline-edit-actions">
				<button type="submit">{t('family.addFamilyMember')}</button>
				<button type="button" class="secondary" onclick={() => (addingMember = false)}
					>{t('family.cancel')}</button
				>
			</div>
		</form>
	{/if}
</div>

<style>
	.family-cards {
		margin-top: 2.25rem;
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
	}

	.member-card {
		padding: 1.75rem 2rem;
	}

	.member-head {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.75rem 1rem;
		align-items: start;
	}

	.member-identity {
		grid-column: 1;
		grid-row: 1;
		min-width: 0;
	}

	.member-meta {
		grid-column: 1;
		grid-row: 2;
	}

	.edit-person-btn {
		grid-column: 2;
		grid-row: 1;
		justify-self: end;
	}

	.member-identity h2 {
		font-size: 1.5rem;
		margin: 0;
	}

	.member-rel {
		font-size: 0.875rem;
		color: var(--text2);
		margin-top: 0.125rem;
	}

	.member-meta {
		font-size: 0.875rem;
		line-height: 1.7;
	}

	.edit-person-btn {
		min-height: 2.5rem;
		padding: 0 0.95rem;
		font-size: 0.875rem;
	}

	.inline-edit-panel {
		margin-top: 1.25rem;
		padding: 1.25rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 10px;
	}

	.inline-edit-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1rem;
	}

	.notes-block {
		margin-top: 1.5rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
	}

	.notes-block h3 {
		margin: 0 0 0.25rem;
		font-size: 1rem;
	}

	.notes-hint {
		margin: 0 0 0.875rem;
		font-size: 0.875rem;
		color: var(--text2);
	}

	.notes-list {
		list-style: none;
		margin: 0 0 1rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.note-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		background: var(--tint);
		border-radius: 10px;
		padding: 0.375rem 0.5rem 0.375rem 1rem;
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	.note-content {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem 0.75rem;
		min-width: 0;
		flex: 1;
	}

	.note-date-badge {
		font-size: 0.78rem;
		color: var(--text2);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.note-actions {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		flex: none;
	}

	.note-icon-btn {
		width: 2.5rem;
		min-width: 2.5rem;
		height: 2.5rem;
		min-height: 2.5rem;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--text2);
		border-radius: var(--radius);
	}

	.note-icon-btn:hover {
		background: rgba(0, 0, 0, 0.06);
		color: var(--text);
	}

	.note-edit-form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		width: 100%;
		padding: 0.35rem 0;
	}

	.note-edit-form input[type='text'] {
		flex: 1 1 14rem;
	}

	.note-edit-form .note-date-input {
		flex: 0 1 10rem;
	}

	.empty-notes-box {
		margin: 0 0 1rem;
		font-size: 0.875rem;
		color: var(--text2);
		border: 1px dashed var(--border);
		border-radius: 10px;
		padding: 0.875rem 1rem;
	}

	.add-note-form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.add-note-input-wrap {
		flex: 1 1 16rem;
	}

	.add-note-input-wrap input,
	.add-note-date-wrap input {
		background: var(--bg);
	}

	.add-note-date-wrap {
		flex: 0 1 10.5rem;
	}

	.add-note-form > button[type='submit'] {
		margin-left: auto;
	}

	.family-bottom-bar {
		margin-top: 2.25rem;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
	}

	.bottom-bar-text {
		flex: 1 1 22rem;
	}

	.bottom-bar-title {
		font-weight: 600;
		margin-bottom: 0.125rem;
	}

	.bottom-bar-btn {
		border-color: var(--text);
	}

	.add-member-card {
		margin-top: 1.25rem;
	}

	.add-member-card h2 {
		margin: 0 0 1rem;
	}

	@media (max-width: 640px) {
		.member-card {
			padding: 1.25rem;
		}
	}
</style>
