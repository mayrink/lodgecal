<script>
	import { enhance } from '$app/forms';
	import { Temporal } from '$lib/dates.js';
	import Icon from '$lib/components/Icon.svelte';
	import Toast from '$lib/components/Toast.svelte';
	import { createTranslator } from '$lib/i18n.js';

	let { data, form } = $props();
	let editingSelf = $state(false);
	let addingFamily = $state(false);
	let toastKey = $state(0);
	const t = $derived(createTranslator(data.locale));

	function enhanceDone() {
		return () =>
			async ({ result, update }) => {
				await update({ reset: result.type === 'success' });
				if (result.type === 'success') {
					editingSelf = false;
					addingFamily = false;
					toastKey = Temporal.Now.instant().epochMilliseconds;
				}
			};
	}
</script>

<div class="person-view-page">
	<div class="back-row">
		<a href="/brothers">{t('personView.backToBrothers')}</a>
	</div>

	<div class="person-title-bar">
		<div>
			<h1>{data.person.displayName}</h1>
			<p class="page-lead">
				{data.userRow ? t('personView.brotherOfLodge') : t('personView.householdMember')}
				&middot; {t('personView.age', { age: data.age })}
				{#if data.person.status !== 'ACTIVE'}
					&middot; <span class="pill"
						>{data.person.status === 'DEPARTED'
							? t('personView.departed')
							: t('personView.sleeping')}</span
					>
				{/if}
			</p>
		</div>
		<button type="button" class="secondary" onclick={() => (editingSelf = !editingSelf)}>
			{editingSelf ? t('family.close') : t('family.editDetails')}
		</button>
	</div>

	{#if form?.error}
		<p class="error" role="alert">{form.error}</p>
	{/if}
	{#if form?.saved}
		{#key toastKey}
			<Toast message={t('family.savedToast')} duration={3500} />
		{/key}
	{/if}

	<div class="person-cards-stack">
		<section class="surface-card gold-top">
			<dl class="facts">
				<div>
					<dt>{t('personView.born')}</dt>
					<dd>{data.person.bornFormatted}</dd>
				</div>
				<div>
					<dt>{t('family.phoneLabel')}</dt>
					<dd>
						{#if data.person.phone}<a href="tel:{data.person.phone}">{data.person.phone}</a>
						{:else}{t('family.notProvided')}{/if}
					</dd>
				</div>
				<div>
					<dt>{t('family.emailLabel')}</dt>
					<dd>
						{#if data.person.email}<a href="mailto:{data.person.email}">{data.person.email}</a>
						{:else}{t('family.notProvided')}{/if}
					</dd>
				</div>
			</dl>

			{#if editingSelf}
				<form method="POST" action="?/save" class="inline-edit-box" use:enhance={enhanceDone()}>
					<input type="hidden" name="csrf" value={data.csrf} />
					<div class="field-grid">
						<div class="field">
							<label for="p-fn">{t('family.fullName')}</label>
							<input id="p-fn" name="fullName" value={data.person.full_name} required />
						</div>
						<div class="field">
							<label for="p-bd">{t('family.birthDate')}</label>
							<input
								id="p-bd"
								name="birthDate"
								type="date"
								value={data.person.birth_date}
								max={data.today}
								required
							/>
						</div>
						<div class="field">
							<label for="p-gn">{t('family.gender')}</label>
							<select id="p-gn" name="gender" value={data.person.gender}>
								<option value="MALE">{t('auth.male')}</option>
								<option value="FEMALE">{t('auth.female')}</option>
								<option value="OTHER">{t('auth.other')}</option>
							</select>
						</div>
						<div class="field">
							<label for="p-st">{t('family.status')}</label>
							<select id="p-st" name="status" value={data.person.status}>
								<option value="ACTIVE">{t('personView.active')}</option>
								<option value="INACTIVE">{t('personView.sleeping')}</option>
								<option value="DEPARTED">{t('personView.departed')}</option>
							</select>
						</div>
						<div class="field">
							<label for="p-ph">{t('family.phoneLabel')}</label>
							<input id="p-ph" name="phone" value={data.person.phone ?? ''} />
						</div>
						<div class="field">
							<label for="p-em">{t('family.emailLabel')}</label>
							<input id="p-em" name="email" type="email" value={data.person.email ?? ''} />
						</div>
					</div>
					<div style="margin-top:1rem;display:flex;gap:0.75rem">
						<button type="submit">{t('family.saveDetails')}</button>
						<button type="button" class="secondary" onclick={() => (editingSelf = false)}
							>{t('family.cancel')}</button
						>
					</div>
				</form>
			{/if}

			<div class="notes-area">
				<h3>{t('family.notesTitle')}</h3>
				{#if data.knowledge.length}
					<ul class="notes-list">
						{#each data.knowledge as entry (entry.id)}
							<li class="note-row">
								<div>
									<span>{entry.body}</span>
									<small class="muted"> &middot; {entry.dateFormatted}</small>
								</div>
								<form method="POST" action="?/retireKnowledge" use:enhance={enhanceDone()}>
									<input type="hidden" name="csrf" value={data.csrf} />
									<input type="hidden" name="knowledgeId" value={entry.id} />
									<button
										type="submit"
										class="icon-button"
										aria-label={t('family.removeNote')}
										title={t('family.removeNote')}
									>
										<Icon name="close" />
									</button>
								</form>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="muted" style="font-size:0.875rem">{t('personView.noNotes')}</p>
				{/if}

				<form
					method="POST"
					action="?/addKnowledge"
					class="add-note-bar"
					use:enhance={enhanceDone()}
				>
					<input type="hidden" name="csrf" value={data.csrf} />
					<input type="hidden" name="personId" value={data.person.id} />
					<input
						name="body"
						type="text"
						placeholder={t('personView.notePlaceholder', { name: data.person.full_name })}
						required
					/>
					<input name="effectiveDate" type="date" value={data.today} class="date-input" required />
					<button type="submit" class="accent">{t('family.addNote')}</button>
				</form>
			</div>
		</section>

		{#if data.userRow || data.householdMembers.length}
			<div class="family-section-header">
				<h2>{t('personView.familyHeading', { count: data.householdMembers.length })}</h2>
				{#if data.userRow}
					<button type="button" class="secondary" onclick={() => (addingFamily = !addingFamily)}>
						{addingFamily ? t('family.close') : t('family.addFamilyMember')}
					</button>
				{/if}
			</div>
		{/if}

		{#if addingFamily}
			<form
				method="POST"
				action="?/addFamilyMember"
				class="surface-card gold-top"
				use:enhance={enhanceDone()}
			>
				<h3>{t('personView.newFamilyMember')}</h3>
				<input type="hidden" name="csrf" value={data.csrf} />
				<div class="field-grid" style="margin-top:0.75rem">
					<div class="field">
						<label for="nf-name">{t('family.fullName')}</label>
						<input id="nf-name" name="fullName" required />
					</div>
					<div class="field">
						<label for="nf-rel">{t('personView.relation')}</label>
						<select id="nf-rel" name="relationChoice">
							<option value="Wife">{t('relations.wife')}</option>
							<option value="Son">{t('relations.son')}</option>
							<option value="Daughter">{t('relations.daughter')}</option>
							<option value="Spouse">{t('relations.spouse')}</option>
							<option value="Child">{t('relations.child')}</option>
						</select>
					</div>
					<div class="field">
						<label for="nf-birth">{t('family.birthDate')}</label>
						<input id="nf-birth" name="birthDate" type="date" max={data.today} required />
					</div>
					<div class="field">
						<label for="nf-phone">{t('family.phoneOptional')}</label>
						<input id="nf-phone" name="phone" />
					</div>
				</div>
				<div style="margin-top:1rem">
					<button type="submit">{t('personView.addToHousehold')}</button>
				</div>
			</form>
		{/if}

		{#each data.householdMembers as member (member.id)}
			<section class="surface-card gold-top">
				<div class="card-split-head">
					<div>
						<h2>{member.full_name}</h2>
						<div class="muted" style="font-size:0.875rem">
							{member.relLabel} &middot; {t('personView.age', { age: member.age })}
						</div>
					</div>
					<div class="card-meta-list">
						<div>
							<span class="muted">{t('personView.born')}</span>
							{member.bornFormatted}
						</div>
						{#if member.phone}
							<div>
								<span class="muted">{t('family.phoneLabel')}</span>
								<a href="tel:{member.phone}">{member.phone}</a>
							</div>
						{/if}
						{#if member.email}
							<div>
								<span class="muted">{t('family.emailLabel')}</span>
								<a href="mailto:{member.email}">{member.email}</a>
							</div>
						{/if}
						{#if member.membership_id}
							<form
								method="POST"
								action="?/endRelationship"
								style="margin-top:0.5rem"
								use:enhance={enhanceDone()}
							>
								<input type="hidden" name="csrf" value={data.csrf} />
								<input type="hidden" name="membershipId" value={member.membership_id} />
								<button
									type="submit"
									class="danger-outline"
									style="min-height:2.25rem;padding:0 0.75rem;font-size:0.8125rem"
								>
									{t('personView.removeFromHousehold')}
								</button>
							</form>
						{/if}
					</div>
				</div>

				<div class="notes-area">
					<h3>{t('family.notesTitle')}</h3>
					{#if member.notes?.length}
						<ul class="notes-list">
							{#each member.notes as entry (entry.id)}
								<li class="note-row">
									<div>
										<span>{entry.body}</span>
										<small class="muted"> &middot; {entry.dateFormatted}</small>
									</div>
									<form method="POST" action="?/retireKnowledge" use:enhance={enhanceDone()}>
										<input type="hidden" name="csrf" value={data.csrf} />
										<input type="hidden" name="knowledgeId" value={entry.id} />
										<button type="submit" class="icon-button" aria-label={t('family.removeNote')}>
											<Icon name="close" />
										</button>
									</form>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="muted" style="font-size:0.875rem">{t('personView.noNotes')}</p>
					{/if}

					<form
						method="POST"
						action="?/addKnowledge"
						class="add-note-bar"
						use:enhance={enhanceDone()}
					>
						<input type="hidden" name="csrf" value={data.csrf} />
						<input type="hidden" name="personId" value={member.id} />
						<input
							name="body"
							type="text"
							placeholder={t('personView.notePlaceholder', { name: member.full_name })}
							required
						/>
						<input
							name="effectiveDate"
							type="date"
							value={data.today}
							class="date-input"
							required
						/>
						<button type="submit" class="accent">{t('family.addNote')}</button>
					</form>
				</div>
			</section>
		{:else}
			{#if data.userRow}
				<p class="muted">{t('personView.noFamilyMembers')}</p>
			{/if}
		{/each}
	</div>
</div>

<style>
	.back-row {
		margin-bottom: 1rem;
		font-size: 0.9375rem;
	}

	.person-title-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		justify-content: space-between;
		align-items: flex-start;
		margin-bottom: 1.75rem;
	}

	.person-cards-stack {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.card-split-head {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		justify-content: space-between;
		align-items: flex-start;
	}

	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 3rem;
		margin: 0;
		overflow-wrap: anywhere;
	}

	.facts dt {
		font-size: 0.875rem;
		color: var(--text2);
	}

	.facts dd {
		margin: 0.125rem 0 0;
	}

	.card-meta-list {
		font-size: 0.875rem;
		line-height: 1.65;
	}

	.inline-edit-box {
		margin-top: 1.25rem;
		padding: 1.25rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 10px;
	}

	.notes-area {
		margin-top: 1.25rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
	}

	.notes-list {
		list-style: none;
		margin: 0.5rem 0 1rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.note-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		background: var(--tint);
		border-radius: 10px;
		padding: 0.35rem 0.5rem 0.35rem 1rem;
		font-size: 0.9375rem;
	}

	.add-note-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 0.75rem;
	}

	.add-note-bar input[type='text'] {
		flex: 1 1 16rem;
		background: var(--bg);
	}

	.add-note-bar .date-input {
		flex: 0 1 10.5rem;
		background: var(--bg);
	}

	.family-section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 0.75rem;
	}
</style>
