<script>
	import StatusMark from '$lib/components/StatusMark.svelte';
	import { enhance } from '$app/forms';
	import { afterNavigate, goto } from '$app/navigation';
	import { tick } from 'svelte';
	import { fly } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { sortableTable } from '$lib/sortable-table.js';
	import { Temporal, addWeeks, formatDateLongYear } from '$lib/dates.js';
	import { createTranslator } from '$lib/i18n.js';
	import AccessLog from '$lib/components/AccessLog.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { arrive } from '$lib/motion.js';
	import Toast from '$lib/components/Toast.svelte';

	let { data, form } = $props();
	const t = $derived(createTranslator(data.locale));

	let activeTab = $state('members');
	let newBrotherOpen = $state(false);
	let openNotePersonId = $state(null);
	let editTarget = $state(null);
	let deleteTarget = $state(null);
	let deleteTypedName = $state('');
	let deleteDialog;
	let sleepTarget = $state(null);
	let sleepDialog;
	let showAddFamilyMemberInPanel = $state(false);
	let memberQuery = $state('');
	let brothersOnly = $state(false);

	let newEventOpen = $state(false);
	let editEventId = $state(null);
	let showArchivedEvents = $state(false);
	let showEventCategories = $state(false);
	let selectedEventTypeId = $state(null);
	let editSelectedEventTypeId = $state(null);

	let sliderWeeks = $state(null);
	let toastKey = $state(0);

	// Deep link from the Birthdays page: /admin?tab=members&notes=<personId>.
	// afterNavigate runs after SvelteKit's own scroll reset, so the scroll sticks.
	afterNavigate(() => {
		const id = data.initialNotesPersonId;
		if (!id) return;
		activeTab = 'members';
		openNotePersonId = id;
		tick().then(() =>
			document.getElementById(`admin-person-${id}`)?.scrollIntoView({ block: 'center' })
		);
	});

	// Derived so that reloading data (e.g. after a form action) doesn't switch tabs again.
	const urlTab = $derived(data.initialTab);
	$effect(() => {
		if (['members', 'events', 'settings', 'log'].includes(urlTab)) {
			activeTab = urlTab;
		}
	});

	// The log is only queried when asked for, so opening it goes through the server.
	function openAccessLog() {
		activeTab = 'log';
		goto('/admin?tab=log', { noScroll: true, replaceState: true, invalidateAll: true });
	}

	// Pass { reset: false } for a form that stays on screen showing saved values: a
	// native reset would blank every field Svelte filled in.
	function enhanceAction(onDone = () => {}, options = {}) {
		return () =>
			async ({ result, update }) => {
				await update(options);
				if (result.type === 'success') {
					newBrotherOpen = false;
					newEventOpen = false;
					editEventId = null;
					toastKey = Temporal.Now.instant().epochMilliseconds;
					onDone();
				}
			};
	}

	function openEditPane(person) {
		editTarget = person;
		showAddFamilyMemberInPanel = false;
	}

	function closeEditPane() {
		editTarget = null;
		showAddFamilyMemberInPanel = false;
	}

	/** Opens the edit pane as a modal dialog: focus is kept inside and returned on close. */
	function modalPane(node) {
		const opener = document.activeElement;
		const onCancel = (event) => {
			event.preventDefault();
			closeEditPane();
		};
		// A click on the backdrop lands on the dialog itself, left of its box.
		const onClick = (event) => {
			if (event.target === node && event.clientX < node.getBoundingClientRect().left) {
				closeEditPane();
			}
		};
		node.addEventListener('cancel', onCancel);
		node.addEventListener('click', onClick);
		node.showModal();
		return {
			destroy() {
				node.removeEventListener('cancel', onCancel);
				node.removeEventListener('click', onClick);
				node.close();
				opener?.focus?.();
			}
		};
	}

	function openDeleteModal(person) {
		deleteTarget = person;
		deleteTypedName = '';
		deleteDialog?.showModal();
	}

	function closeDeleteModal() {
		deleteDialog?.close();
		deleteTarget = null;
	}

	function openSleepModal(person) {
		sleepTarget = person;
		sleepDialog?.showModal();
	}

	function closeSleepModal() {
		sleepDialog?.close();
		sleepTarget = null;
	}

	function toggleNoteDrawer(personId) {
		openNotePersonId = openNotePersonId === personId ? null : personId;
	}

	// Row menus live in the top layer, so the scrolling table can't clip them.
	function positionMenu(menu) {
		const button = document.querySelector(`[popovertarget="${menu.id}"]`);
		const box = button.getBoundingClientRect();
		const below = box.bottom + 4;
		const fits = below + menu.offsetHeight <= window.innerHeight;
		menu.style.top = `${fits ? below : box.top - 4 - menu.offsetHeight}px`;
		menu.style.left = `${Math.max(8, box.right - menu.offsetWidth)}px`;
	}

	function placeMenu(event) {
		if (event.newState === 'open') positionMenu(event.currentTarget);
	}

	function followMenu() {
		const menu = document.querySelector('.row-menu:popover-open');
		if (menu) positionMenu(menu);
	}

	function closeMenus() {
		document.querySelector('.row-menu:popover-open')?.hidePopover();
	}

	const peopleList = $derived(data.people ?? []);
	// The counts follow the Brothers-only filter, but not the search box
	const countedPeople = $derived(
		brothersOnly ? peopleList.filter((p) => p.category === 'BROTHER') : peopleList
	);
	const activePeopleCount = $derived(countedPeople.filter((p) => !p.sleeping).length);
	const sleepingPeopleCount = $derived(countedPeople.filter((p) => p.dormancy === 'asleep').length);
	const departedPeopleCount = $derived(
		countedPeople.filter((p) => p.dormancy === 'departed').length
	);

	const currentEditTarget = $derived(
		editTarget ? (peopleList.find((p) => p.id === editTarget.id) ?? editTarget) : null
	);

	const filteredPeople = $derived.by(() => {
		const q = memberQuery.trim().toLowerCase();
		if (!q) return countedPeople;
		return countedPeople.filter(
			(p) =>
				p.displayName.toLowerCase().includes(q) ||
				p.fullName.toLowerCase().includes(q) ||
				p.email.toLowerCase().includes(q) ||
				p.phone.toLowerCase().includes(q) ||
				(p.householdBrotherName && p.householdBrotherName.toLowerCase().includes(q))
		);
	});

	const currentEventTypeId = $derived(selectedEventTypeId ?? data.types[0]?.id ?? null);
	const currentEventType = $derived(
		data.types.find((t) => String(t.id) === String(currentEventTypeId))
	);
	const canNewEventRecur = $derived(Boolean(currentEventType?.allows_recurrence));

	const visibleAdminEvents = $derived(
		data.events.filter((e) => showArchivedEvents || e.status === 'ACTIVE')
	);

	const weeksValue = $derived(sliderWeeks ?? data.settings?.upcomingWeeks ?? 4);
	const untilPreview = $derived.by(() => {
		const start = Temporal.PlainDate.from(data.today);
		return formatDateLongYear(addWeeks(start, Number(weeksValue)), data.locale);
	});
</script>

<svelte:window onscroll={followMenu} onresize={followMenu} />

<div class="admin-page">
	<h1>{t('admin.title')}</h1>
	<p class="page-lead">
		{t('admin.lead')}
	</p>

	{#if form?.error}
		<p class="error" role="alert">{form.errorKey ? t(form.errorKey) : form.error}</p>
	{/if}
	{#if form?.generatedPassword}
		<p class="generated-password" role="status">
			{t('admin.tempPasswordMsg', { email: form.newUserEmail })}
			<code>{form.generatedPassword}</code>
			{t('admin.tempPasswordHint')}
		</p>
	{/if}
	{#if form?.saved && !form?.generatedPassword}
		{#key toastKey}
			<Toast message={t('admin.savedToast')} duration={3500} />
		{/key}
	{/if}

	<div class="admin-tablist" role="tablist" aria-label={t('nav.admin')}>
		<button
			type="button"
			role="tab"
			class="admin-tab"
			class:active={activeTab === 'members'}
			aria-selected={activeTab === 'members'}
			onclick={() => (activeTab = 'members')}
		>
			{t('admin.tabMembers')}
		</button>
		<button
			type="button"
			role="tab"
			class="admin-tab"
			class:active={activeTab === 'events'}
			aria-selected={activeTab === 'events'}
			onclick={() => (activeTab = 'events')}
		>
			{t('admin.tabEvents')}
		</button>
		<button
			type="button"
			role="tab"
			class="admin-tab"
			class:active={activeTab === 'settings'}
			aria-selected={activeTab === 'settings'}
			onclick={() => (activeTab = 'settings')}
		>
			{t('admin.tabSettings')}
		</button>
		<button
			type="button"
			role="tab"
			class="admin-tab"
			class:active={activeTab === 'log'}
			aria-selected={activeTab === 'log'}
			onclick={openAccessLog}
		>
			{t('admin.tabAccessLog')}
		</button>
	</div>

	{#if activeTab === 'log' && data.accessLog}
		<section class="admin-section">
			<AccessLog log={data.accessLog} locale={data.locale} />
		</section>
	{/if}

	{#if activeTab === 'members'}
		<section class="admin-section">
			<div class="admin-bar">
				<div class="admin-bar-left">
					<p class="admin-counts">
						{t('admin.counts', { active: activePeopleCount, sleeping: sleepingPeopleCount })}
						{#if departedPeopleCount}
							{t('admin.countsDeparted', { departed: departedPeopleCount })}
						{/if}
					</p>
					<input
						type="search"
						class="admin-search"
						bind:value={memberQuery}
						placeholder={t('admin.filterPlaceholder')}
						aria-label={t('admin.filterAriaLabel')}
					/>
					<button
						type="button"
						class="secondary family-filter"
						aria-pressed={brothersOnly}
						onclick={() => (brothersOnly = !brothersOnly)}
					>
						{#if brothersOnly}<Icon name="check" />{/if}
						{t('admin.brothersOnly')}
					</button>
				</div>
				<button type="button" class="accent" onclick={() => (newBrotherOpen = !newBrotherOpen)}>
					{newBrotherOpen ? t('admin.close') : t('admin.newBrother')}
				</button>
			</div>

			{#if newBrotherOpen}
				<form
					method="POST"
					action="?/createBrother"
					class="surface-card gold-top inline-create-card"
					use:enhance={enhanceAction()}
				>
					<h2>{t('admin.newBrother')}</h2>
					<input type="hidden" name="csrf" value={data.csrf} />
					<div class="admin-form-row">
						<div class="f-col-2">
							<label class="muted-label" for="nb-name">{t('brothers.fullName')}</label>
							<input id="nb-name" name="fullName" type="text" required />
						</div>
						<div class="f-col-2">
							<label class="muted-label" for="nb-email">{t('family.emailSignIn')}</label>
							<input id="nb-email" name="email" type="email" required />
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="nb-birth">{t('brothers.birthDate')}</label>
							<input id="nb-birth" name="birthDate" type="date" max={data.today} required />
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="nb-phone">{t('family.phoneOptional')}</label>
							<input id="nb-phone" name="phone" type="tel" />
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="nb-gender">{t('brothers.gender')}</label>
							<select id="nb-gender" name="gender">
								<option value="MALE">{t('brothers.male')}</option>
								<option value="FEMALE">{t('brothers.female')}</option>
								<option value="OTHER">{t('brothers.other')}</option>
							</select>
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="nb-role">{t('brothers.role')}</label>
							<select id="nb-role" name="role">
								<option value="USER">{t('brothers.roleUser')}</option>
								<option value="ADMIN">{t('brothers.roleAdmin')}</option>
							</select>
						</div>
					</div>
					<div class="create-brother-foot">
						<button type="submit">{t('admin.createBrother')}</button>
						<span class="muted">
							{t('admin.createBrotherHint')}
						</span>
					</div>
				</form>
			{/if}

			<div class="table-wrap admin-table-wrap">
				<table use:sortableTable>
					<thead>
						<tr>
							<th scope="col">{t('admin.name')}</th>
							<th scope="col">{t('admin.details')}</th>
							<th scope="col" class="actions-column">{t('admin.actions')}</th>
						</tr>
					</thead>
					<tbody>
						{#each filteredPeople as person (person.id)}
							<tr
								id="admin-person-{person.personId}"
								class="admin-person-row"
								class:is-sleeping={person.sleeping}
							>
								<td data-sort-value={person.fullName} class="name-column">
									<div class="name-cell">
										<span class="person-name" class:sleeping={person.sleeping}>
											{person.displayName}
										</span>
										{#if person.role === 'ADMIN'}
											<span class="pill tint">{t('nav.superadmin')}</span>
										{/if}
										<StatusMark state={person.dormancy} {t} />
									</div>
								</td>
								<td data-sort-value={person.birthMonthDay} class="details-column">
									<div class="meta-cell">
										{#if person.category === 'SPOUSE' && person.householdBrotherName}
											<div class="meta-top-line">
												<span class="household-badge"
													>{t('admin.relationOf', {
														relation: person.relationLabel || t('relations.wife'),
														name: person.householdBrotherName
													})}</span
												>
											</div>
											<div class="meta-sub-line">
												{#if person.email}<span>{person.email}</span><span class="sep"
														>&middot;</span
													>{/if}
												{#if person.phone}<span>{person.phone}</span><span class="sep"
														>&middot;</span
													>{/if}
												<span class="bday-text"
													>{t('admin.bornMeta', { date: person.birthShort, age: person.age })}</span
												>
											</div>
										{:else if person.category === 'CHILD' && person.householdBrotherName}
											<div class="meta-top-line">
												<span class="household-badge"
													>{t('admin.relationOf', {
														relation:
															person.relationLabel ||
															(person.gender === 'FEMALE'
																? t('relations.daughter')
																: person.gender === 'MALE'
																	? t('relations.son')
																	: t('relations.child')),
														name: person.householdBrotherName
													})}</span
												>
											</div>
											<div class="meta-sub-line">
												{#if person.email}<span>{person.email}</span><span class="sep"
														>&middot;</span
													>{/if}
												{#if person.phone}<span>{person.phone}</span><span class="sep"
														>&middot;</span
													>{/if}
												<span class="bday-text"
													>{t('admin.bornMeta', { date: person.birthShort, age: person.age })}</span
												>
											</div>
										{:else}
											<div class="meta-top-line">
												{#if person.email}<span>{person.email}</span>{/if}
												{#if person.email && person.phone}<span class="sep">&middot;</span>{/if}
												{#if person.phone}<span>{person.phone}</span>{/if}
												{#if !person.email && !person.phone}<span class="muted"
														>{t('admin.noContactInfo')}</span
													>{/if}
											</div>
											<div class="meta-sub-line">
												<span class="bday-text"
													>{t('admin.bornMeta', { date: person.birthShort, age: person.age })}</span
												>
											</div>
										{/if}
									</div>
								</td>
								<td class="row-actions">
									<div class="row-buttons">
										<a
											class="icon-button"
											href="/people/{person.personId}"
											aria-label={t('admin.viewAria', { name: person.fullName })}
											title={t('admin.viewProfile')}
										>
											<Icon name="eye" />
										</a>
										<button
											type="button"
											class="icon-button"
											onclick={() => openEditPane(person)}
											aria-label={t('admin.editAria', { name: person.fullName })}
											title={t('admin.editBtn')}
										>
											<Icon name="edit" />
										</button>
										<button
											type="button"
											class="icon-button note-btn"
											class:open={openNotePersonId === person.personId}
											class:has-notes={person.knowledge.length}
											onclick={() => toggleNoteDrawer(person.personId)}
											aria-label="{t('admin.notesAria', { name: person.fullName })} ({person
												.knowledge.length})"
											aria-expanded={openNotePersonId === person.personId}
											title="{t('admin.notesBtn')} ({person.knowledge.length})"
										>
											<Icon name="note" />
										</button>
										<button
											type="button"
											class="icon-button"
											popovertarget="menu-{person.id}"
											aria-label={t('admin.moreAria', { name: person.fullName })}
										>
											<Icon name="more" />
										</button>
										<div id="menu-{person.id}" class="row-menu" popover ontoggle={placeMenu}>
											{#if person.category === 'BROTHER' && person.dormancy !== 'departed'}
												{#if person.sleeping}
													<form
														method="POST"
														action="?/toggleSleep"
														use:enhance={() => {
															closeMenus();
															return enhanceAction()();
														}}
													>
														<input type="hidden" name="csrf" value={data.csrf} />
														<input type="hidden" name="userId" value={person.userId} />
														<button type="submit" class="row-menu-item">
															<Icon name="sun" />{t('admin.wakeBtn')}
														</button>
													</form>
												{:else}
													<button
														type="button"
														class="row-menu-item"
														onclick={() => openSleepModal(person)}
													>
														<Icon name="sleep" />{t('admin.markSleeping')}
													</button>
												{/if}
											{/if}
											<button
												type="button"
												class="row-menu-item danger-item"
												onclick={() => openDeleteModal(person)}
											>
												<Icon name="trash" />{t('admin.deleteBtn')}
											</button>
										</div>
									</div>
								</td>
							</tr>

							{#if openNotePersonId === person.personId}
								<tr class="inline-note-row">
									<td colspan="3">
										<div class="inline-note-drawer">
											<div class="note-drawer-header">
												<strong>{t('admin.birthdayNotesFor', { name: person.displayName })}</strong>
												<button
													type="button"
													class="tag-close-btn"
													onclick={() => (openNotePersonId = null)}
													aria-label={t('admin.closeNotes')}>&times;</button
												>
											</div>
											{#if person.knowledge.length}
												<div class="drawer-notes-pills">
													{#each person.knowledge as k (k.id)}
														<span class="drawer-note-tag" in:arrive>
															<span>{k.body}</span>
															<small class="muted">({k.dateFormatted})</small>
															<form method="POST" action="?/removeNote" use:enhance>
																<input type="hidden" name="csrf" value={data.csrf} />
																<input type="hidden" name="knowledgeId" value={k.id} />
																<button
																	type="submit"
																	class="tag-remove-btn"
																	aria-label={t('admin.removeNote')}>&times;</button
																>
															</form>
														</span>
													{/each}
												</div>
											{:else}
												<p class="muted empty-note-hint">{t('admin.emptyNotes')}</p>
											{/if}
											<form
												method="POST"
												action="?/addNote"
												class="compact-note-form"
												use:enhance={() => {
													return async ({ result, update }) => {
														await update({ reset: result.type === 'success' });
													};
												}}
											>
												<input type="hidden" name="csrf" value={data.csrf} />
												<input type="hidden" name="personId" value={person.personId} />
												<input
													name="body"
													type="text"
													placeholder={t('admin.addNotePlaceholder', { name: person.fullName })}
													required
												/>
												<input
													name="effectiveDate"
													type="date"
													value={data.today}
													class="compact-date"
													required
												/>
												<button type="submit" class="secondary action-btn"
													>{t('admin.addNoteBtn')}</button
												>
											</form>
										</div>
									</td>
								</tr>
							{/if}
						{:else}
							<tr>
								<td colspan="3" class="empty-people"> {t('admin.emptyPeople')} </td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}

	{#if activeTab === 'events'}
		<section class="admin-section">
			<div class="admin-bar">
				<div class="admin-bar-left">
					<p class="admin-counts">{t('admin.eventsLead')}</p>
					<label>
						<input type="checkbox" bind:checked={showArchivedEvents} />
						{t('admin.showArchivedEvents')}
					</label>
				</div>
				<button type="button" class="accent" onclick={() => (newEventOpen = !newEventOpen)}>
					{newEventOpen ? t('admin.close') : t('admin.newEvent')}
				</button>
			</div>

			<datalist id="lodge-people-list">
				{#each data.peopleNames as pName}
					<option value={pName}></option>
				{/each}
			</datalist>

			{#if newEventOpen}
				<form
					method="POST"
					action="?/createEvent"
					class="surface-card gold-top inline-create-card"
					use:enhance={() => {
						return async ({ result, update }) => {
							await update({ reset: result.type === 'success' });
						};
					}}
				>
					<h2>{t('admin.newEvent')}</h2>
					<input type="hidden" name="csrf" value={data.csrf} />
					<div class="admin-form-row">
						<div class="f-col-2">
							<label class="muted-label" for="ev-title">{t('admin.eventTitle')}</label>
							<input
								id="ev-title"
								name="title"
								type="text"
								placeholder={t('admin.eventTitlePlaceholder')}
								required
							/>
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="ev-type">{t('admin.category')}</label>
							<select id="ev-type" name="eventTypeId" bind:value={selectedEventTypeId} required>
								{#each data.types as t}
									<option value={t.id}>{t.label}</option>
								{/each}
							</select>
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="ev-date">{t('admin.date')}</label>
							<input id="ev-date" name="isoDate" type="date" required />
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="ev-repeats">{t('admin.repeats')}</label>
							<label class="toggle-switch" for="ev-repeats">
								<input
									id="ev-repeats"
									type="checkbox"
									name="recurring"
									disabled={!canNewEventRecur}
									checked={false}
								/>
								<span
									>{canNewEventRecur ? t('admin.repeatsYearly') : t('admin.oneTimeMilestone')}</span
								>
							</label>
						</div>
						<div class="f-col-1">
							<label class="muted-label" for="ev-person">{t('admin.relatedPerson')}</label>
							<input
								id="ev-person"
								name="personName"
								list="lodge-people-list"
								placeholder={t('admin.relatedPersonPlaceholder')}
							/>
						</div>
						<div class="f-col-2">
							<label class="muted-label" for="ev-details">{t('admin.eventDetails')}</label>
							<input
								id="ev-details"
								name="details"
								type="text"
								placeholder={t('admin.eventDetailsPlaceholder')}
							/>
						</div>
					</div>
					<div class="create-brother-foot">
						<button type="submit">{t('admin.saveEvent')}</button>
					</div>
				</form>
			{/if}

			<div class="admin-list-card">
				{#each visibleAdminEvents as ev (ev.id)}
					<div class="admin-brother-block">
						<div class="admin-brother-row">
							<div class="brother-summary">
								<div class="brother-title-line">
									<span class="brother-title" class:sleeping={ev.status !== 'ACTIVE'}
										>{ev.title}</span
									>
									<span class="pill">{ev.type_label}</span>
									{#if ev.status !== 'ACTIVE'}
										<span class="pill">{t('admin.archived')}</span>
									{/if}
								</div>
								<div class="brother-meta-line">
									{[ev.dateFormatted, ev.person_name, ev.details].filter(Boolean).join(' · ')}
								</div>
							</div>

							<div class="brother-actions">
								<span class="pill" class:tint={ev.recurringBool}>{ev.repLabel}</span>
								<button
									type="button"
									class="secondary action-btn"
									onclick={() => {
										editEventId = editEventId === ev.id ? null : ev.id;
										editSelectedEventTypeId = ev.event_type_id;
									}}
								>
									{editEventId === ev.id ? t('admin.close') : t('admin.editBtn')}
								</button>
								{#if ev.status === 'ACTIVE'}
									<form method="POST" action="?/archiveEvent" use:enhance>
										<input type="hidden" name="csrf" value={data.csrf} />
										<input type="hidden" name="eventId" value={ev.id} />
										<button type="submit" class="danger-outline action-btn">
											{t('admin.deleteBtn')}
										</button>
									</form>
								{:else}
									<form method="POST" action="?/reactivateEvent" use:enhance>
										<input type="hidden" name="csrf" value={data.csrf} />
										<input type="hidden" name="eventId" value={ev.id} />
										<button type="submit" class="secondary action-btn">
											{t('admin.reactivate')}
										</button>
									</form>
								{/if}
							</div>
						</div>

						{#if editEventId === ev.id}
							{@const editType = data.types.find(
								(t) => String(t.id) === String(editSelectedEventTypeId ?? ev.event_type_id)
							)}
							<div class="drawer-panel">
								<form method="POST" action="?/updateEvent" use:enhance={enhanceAction()}>
									<input type="hidden" name="csrf" value={data.csrf} />
									<input type="hidden" name="id" value={ev.id} />
									<div class="admin-form-row">
										<div class="f-col-2">
											<label class="muted-label" for="ed-ev-title-{ev.id}"
												>{t('admin.eventTitle')}</label
											>
											<input id="ed-ev-title-{ev.id}" name="title" value={ev.title} required />
										</div>
										<div class="f-col-1">
											<label class="muted-label" for="ed-ev-type-{ev.id}"
												>{t('admin.category')}</label
											>
											<select
												id="ed-ev-type-{ev.id}"
												name="eventTypeId"
												bind:value={editSelectedEventTypeId}
											>
												{#each data.types as t}
													<option value={t.id}>{t.label}</option>
												{/each}
											</select>
										</div>
										<div class="f-col-1">
											<label class="muted-label" for="ed-ev-date-{ev.id}">{t('admin.date')}</label>
											<input
												id="ed-ev-date-{ev.id}"
												name="isoDate"
												type="date"
												value={ev.iso_date}
												required
											/>
										</div>
										<div class="f-col-1">
											<label class="muted-label" for="ed-ev-rep-{ev.id}">{t('admin.repeats')}</label
											>
											<label class="toggle-switch" for="ed-ev-rep-{ev.id}">
												<input
													id="ed-ev-rep-{ev.id}"
													type="checkbox"
													name="recurring"
													disabled={!editType?.allows_recurrence}
													checked={Boolean(editType?.allows_recurrence && ev.recurringBool)}
												/>
												<span
													>{editType?.allows_recurrence
														? t('admin.repeatsYearly')
														: t('admin.oneTimeMilestone')}</span
												>
											</label>
										</div>
										<div class="f-col-1">
											<label class="muted-label" for="ed-ev-person-{ev.id}"
												>{t('admin.relatedPerson')}</label
											>
											<input
												id="ed-ev-person-{ev.id}"
												name="personName"
												list="lodge-people-list"
												value={ev.person_name}
											/>
										</div>
										<div class="f-col-2">
											<label class="muted-label" for="ed-ev-details-{ev.id}"
												>{t('admin.eventDetails')}</label
											>
											<input id="ed-ev-details-{ev.id}" name="details" value={ev.details} />
										</div>
									</div>
									<div class="drawer-actions-bar">
										<button type="submit">{t('admin.saveChanges')}</button>
										<button type="button" class="secondary" onclick={() => (editEventId = null)}>
											{t('admin.cancel')}
										</button>
									</div>
								</form>
							</div>
						{/if}
					</div>
				{:else}
					<div class="empty-admin-rows">{t('admin.noEventsYet')}</div>
				{/each}
			</div>

			<div class="categories-box">
				<button
					type="button"
					class="secondary"
					onclick={() => (showEventCategories = !showEventCategories)}
				>
					{showEventCategories ? t('admin.hideCategories') : t('admin.manageCategories')}
				</button>

				{#if showEventCategories}
					<div class="surface-card categories-panel">
						<h3>{t('admin.categoriesTitle')}</h3>
						<p class="muted" style="margin:0.25rem 0 1rem;font-size:0.875rem">
							{t('admin.categoriesSub')}
						</p>
						<div class="categories-chips">
							{#each data.allTypes as t (t.id)}
								<div class="category-chip" class:sleeping={!t.is_active}>
									<strong>{t.label}</strong>
									<span class="muted"
										>({t.allows_recurrence
											? t('admin.canRepeatAnnually')
											: t('admin.oneTimeOnly')})</span
									>
									{#if !t.is_system}
										<form method="POST" action="?/toggleEventType" use:enhance>
											<input type="hidden" name="csrf" value={data.csrf} />
											<input type="hidden" name="id" value={t.id} />
											<input type="hidden" name="active" value={t.is_active ? '0' : '1'} />
											<button
												type="submit"
												class="tag-remove-btn"
												title={t.is_active
													? t('admin.archiveCategoryTitle')
													: t('admin.restoreCategoryTitle')}
											>
												{t.is_active ? '×' : t('admin.restore')}
											</button>
										</form>
									{/if}
								</div>
							{/each}
						</div>

						<form
							method="POST"
							action="?/createEventType"
							class="admin-form-row"
							style="margin-top:1.25rem;align-items:flex-end"
							use:enhance={() => {
								return async ({ result, update }) => {
									await update({ reset: result.type === 'success' });
								};
							}}
						>
							<input type="hidden" name="csrf" value={data.csrf} />
							<div class="f-col-2">
								<label class="muted-label" for="new-cat-label">{t('admin.newCategoryName')}</label>
								<input
									id="new-cat-label"
									name="label"
									placeholder={t('admin.newCategoryPlaceholder')}
									required
								/>
							</div>
							<label>
								<input type="checkbox" name="allowsRecurrence" checked />
								{t('admin.allowsRecurrence')}
							</label>
							<button type="submit" class="action-btn">{t('admin.addCategory')}</button>
						</form>
					</div>
				{/if}
			</div>
		</section>
	{/if}

	{#if activeTab === 'settings'}
		<section class="admin-section">
			<form
				method="POST"
				action="?/saveSettings"
				class="settings-stack"
				use:enhance={enhanceAction(() => (sliderWeeks = null), { reset: false })}
			>
				<input type="hidden" name="csrf" value={data.csrf} />

				<div class="surface-card settings-card">
					<h2>{t('admin.windowTitle')}</h2>
					<p class="muted" style="margin:0 0 1.5rem;font-size:0.9375rem">
						{t('admin.windowSub')}
					</p>
					<label for="weeks-range">
						{t('admin.defaultWeeks', { weeks: weeksValue })}
					</label>
					<input
						id="weeks-range"
						name="upcomingWeeks"
						type="range"
						min="4"
						max="12"
						step="1"
						value={weeksValue}
						oninput={(e) => (sliderWeeks = Number(e.currentTarget.value))}
					/>
					<div class="range-marks">
						<span>{t('admin.weeksLabel', { weeks: 4 })}</span>
						<span>{t('admin.weeksLabel', { weeks: 8 })}</span>
						<span>{t('admin.weeksLabel', { weeks: 12 })}</span>
					</div>
					<div class="until-preview">
						{t('admin.untilPreview', { weeks: weeksValue, date: untilPreview })}
					</div>
					<div class="field" style="margin-top: 1.5rem; max-width: 16rem">
						<label for="week-start">{t('admin.weekStart')}</label>
						<select id="week-start" name="weekStart" value={data.settings?.weekStart ?? 7}>
							<option value={7}>{t('admin.weekStartSunday')}</option>
							<option value={1}>{t('admin.weekStartMonday')}</option>
						</select>
					</div>
				</div>

				<div class="surface-card settings-card">
					<h2>{t('admin.identityTitle')}</h2>
					<p class="muted" style="margin:0 0 1.25rem;font-size:0.9375rem">
						{t('admin.identitySub')}
					</p>
					<div class="field-grid">
						<div class="field">
							<label for="s-name">{t('admin.lodgeName')}</label>
							<input id="s-name" name="name" value={data.settings.name} required />
						</div>
						<div class="field">
							<label for="s-number">{t('admin.number')}</label>
							<input id="s-number" name="number" value={data.settings.number} />
						</div>
						<div class="field">
							<label for="s-obedience">{t('admin.obedience')}</label>
							<input id="s-obedience" name="obedience" value={data.settings.obedience} />
						</div>
						<div class="field">
							<label for="s-logo">{t('admin.logoUrl')}</label>
							<input id="s-logo" name="logoUrl" value={data.settings.logoUrl} />
						</div>
						<div class="field">
							<label for="s-email">{t('admin.contactEmail')}</label>
							<input
								id="s-email"
								name="contactEmail"
								type="email"
								value={data.settings.contactEmail}
							/>
						</div>
						<div class="field">
							<label for="s-phone">{t('admin.contactPhone')}</label>
							<input id="s-phone" name="contactPhone" value={data.settings.contactPhone} />
						</div>
						<div class="field field-full">
							<label for="s-address">{t('admin.address')}</label>
							<textarea id="s-address" name="address" rows="2">{data.settings.address}</textarea>
						</div>
						<h3 class="field-full terms-title">{t('admin.termsTitle')}</h3>
						<div class="field">
							<label for="t-bro">{t('admin.brotherPrefix')}</label>
							<input id="t-bro" name="termBrother" value={data.settings.terminology.brother} />
						</div>
						<div class="field">
							<label for="t-sp">{t('admin.spouseLabel')}</label>
							<input id="t-sp" name="termSpouse" value={data.settings.terminology.spouse} />
						</div>
						<div class="field">
							<label for="t-son">{t('admin.sonLabel')}</label>
							<input id="t-son" name="termSon" value={data.settings.terminology.son} />
						</div>
						<div class="field">
							<label for="t-dau">{t('admin.daughterLabel')}</label>
							<input id="t-dau" name="termDaughter" value={data.settings.terminology.daughter} />
						</div>
					</div>
					<div style="margin-top:1.5rem">
						<button type="submit">{t('admin.saveSettings')}</button>
					</div>
				</div>
			</form>
		</section>
	{/if}
</div>

{#if currentEditTarget}
	<dialog
		class="slide-pane"
		use:modalPane
		aria-label={t('admin.editAria', { name: currentEditTarget.displayName })}
		transition:fly={{ x: prefersReducedMotion.current ? 0 : 380, duration: 180 }}
	>
		<div class="pane-header">
			<div>
				<h2>
					{currentEditTarget.category === 'BROTHER'
						? t('admin.editBrother')
						: t('admin.editFamilyMember')}
				</h2>
				<p class="muted" style="margin:0.15rem 0 0;font-size:0.875rem">
					{currentEditTarget.displayName}
				</p>
			</div>
			<button
				type="button"
				class="icon-button"
				onclick={closeEditPane}
				aria-label={t('admin.closePane')}
				title={t('admin.close')}
			>
				<Icon name="close" />
			</button>
		</div>

		{#if currentEditTarget.category === 'BROTHER'}
			<form
				method="POST"
				action="?/updateBrother"
				class="stack pane-form"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') {
							closeEditPane();
							toastKey = Temporal.Now.instant().epochMilliseconds;
						}
					};
				}}
			>
				<input type="hidden" name="csrf" value={data.csrf} />
				<input type="hidden" name="userId" value={currentEditTarget.userId} />

				<div>
					<label for="eb-name">{t('brothers.fullName')}</label>
					<input id="eb-name" name="fullName" value={currentEditTarget.fullName} required />
				</div>
				<div>
					<label for="eb-email">{t('family.emailLabel')}</label>
					<input id="eb-email" name="email" type="email" value={currentEditTarget.email} required />
				</div>
				<div>
					<label for="eb-phone">{t('family.phoneLabel')}</label>
					<input id="eb-phone" name="phone" type="tel" value={currentEditTarget.phone} />
				</div>
				<div class="field-grid">
					<div class="field">
						<label for="eb-birth">{t('brothers.birthDate')}</label>
						<input
							id="eb-birth"
							name="birthDate"
							type="date"
							value={currentEditTarget.birthDate}
							max={data.today}
							required
						/>
					</div>
					<div class="field">
						<label for="eb-gender">{t('brothers.gender')}</label>
						<select id="eb-gender" name="gender" value={currentEditTarget.gender}>
							<option value="MALE">{t('brothers.male')}</option>
							<option value="FEMALE">{t('brothers.female')}</option>
							<option value="OTHER">{t('brothers.other')}</option>
						</select>
					</div>
					<div class="field">
						<label for="eb-role">{t('brothers.role')}</label>
						<select id="eb-role" name="role" value={currentEditTarget.role}>
							<option value="USER">{t('brothers.roleUser')}</option>
							<option value="ADMIN">{t('brothers.roleAdmin')}</option>
						</select>
					</div>
					<div class="field">
						<label for="eb-status">{t('brothers.status')}</label>
						<select id="eb-status" name="status" value={currentEditTarget.status}>
							<option value="ACTIVE">{t('admin.activeStatus')}</option>
							<option value="INACTIVE">{t('admin.sleepingStatus')}</option>
							<option value="DEPARTED">{t('brothers.departed')}</option>
						</select>
					</div>
				</div>

				<div class="pane-footer">
					<button type="button" class="secondary" onclick={closeEditPane}
						>{t('admin.cancel')}</button
					>
					<button type="submit">{t('admin.saveBrother')}</button>
				</div>
			</form>

			<div class="pane-section">
				<div class="pane-section-header">
					<h3>{t('admin.householdMembersCount', { count: currentEditTarget.family.length })}</h3>
					<button
						type="button"
						class="secondary small-btn"
						onclick={() => (showAddFamilyMemberInPanel = !showAddFamilyMemberInPanel)}
					>
						{showAddFamilyMemberInPanel ? t('admin.cancel') : t('admin.addFamilyMember')}
					</button>
				</div>

				{#if showAddFamilyMemberInPanel}
					<form
						method="POST"
						action="?/addFamilyMember"
						class="stack inline-add-family"
						use:enhance={() => {
							return async ({ result, update }) => {
								await update();
								if (result.type === 'success') {
									showAddFamilyMemberInPanel = false;
									toastKey = Temporal.Now.instant().epochMilliseconds;
								}
							};
						}}
					>
						<input type="hidden" name="csrf" value={data.csrf} />
						<input type="hidden" name="userId" value={currentEditTarget.userId} />
						<div>
							<label class="muted-label" for="afm-name">{t('brothers.fullName')}</label>
							<input id="afm-name" name="fullName" required placeholder={t('brothers.fullName')} />
						</div>
						<div class="field-grid">
							<div class="field">
								<label class="muted-label" for="afm-relation">{t('admin.relation')}</label>
								<select id="afm-relation" name="relationChoice">
									<option value="Wife">{t('relations.wife')}</option>
									<option value="Son">{t('relations.son')}</option>
									<option value="Daughter">{t('relations.daughter')}</option>
									<option value="Spouse">{t('relations.spouse')}</option>
									<option value="Child">{t('relations.child')}</option>
								</select>
							</div>
							<div class="field">
								<label class="muted-label" for="afm-birth">{t('brothers.birthDate')}</label>
								<input id="afm-birth" name="birthDate" type="date" max={data.today} required />
							</div>
						</div>
						<div style="display:flex;justify-content:flex-end;margin-top:0.5rem">
							<button type="submit" class="small-btn">{t('admin.addToHousehold')}</button>
						</div>
					</form>
				{/if}

				{#if currentEditTarget.family.length}
					<ul class="pane-fam-list">
						{#each currentEditTarget.family as f (f.membershipId)}
							<li class="pane-fam-item">
								<div>
									<strong>{f.fullName}</strong>
									<span class="muted"> ({f.relationLabel})</span>
									<div class="muted" style="font-size:0.8125rem">
										{t('admin.bornMeta', { date: f.birthShort, age: f.age })}
									</div>
								</div>
								<form method="POST" action="?/removeFamilyMember" use:enhance>
									<input type="hidden" name="csrf" value={data.csrf} />
									<input type="hidden" name="membershipId" value={f.membershipId} />
									<button type="submit" class="danger-outline small-btn">{t('admin.remove')}</button
									>
								</form>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="muted" style="font-size:0.875rem;margin:0.5rem 0 0">
						{t('admin.noFamilyYet')}
					</p>
				{/if}
			</div>

			<div class="pane-section password-reset-strip">
				{#if currentEditTarget.dormancy}
					<span class="muted">{t('admin.resetUnavailable')}</span>
				{:else}
					<span class="muted">
						{t('admin.resetPasswordPrompt', { name: currentEditTarget.displayName })}
					</span>
					<!-- Close the pane on success, so the new password on the page can be read -->
					<form
						method="POST"
						action="?/resetPassword"
						use:enhance={() =>
							async ({ result, update }) => {
								await update();
								if (result.type === 'success') closeEditPane();
							}}
					>
						<input type="hidden" name="csrf" value={data.csrf} />
						<input type="hidden" name="userId" value={currentEditTarget.userId} />
						<button type="submit" class="secondary action-btn">
							{t('admin.issueTempPassword')}
						</button>
					</form>
				{/if}
			</div>
		{:else}
			<form
				method="POST"
				action="?/updateFamilyMember"
				class="stack pane-form"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') {
							closeEditPane();
							toastKey = Temporal.Now.instant().epochMilliseconds;
						}
					};
				}}
			>
				<input type="hidden" name="csrf" value={data.csrf} />
				<input type="hidden" name="personId" value={currentEditTarget.personId} />

				{#if currentEditTarget.householdBrotherName}
					<div
						class="gold-callout"
						style="padding:0.75rem 1rem;font-size:0.875rem;margin-bottom:1rem"
					>
						{t('admin.belongsToHousehold')}
						<strong>{currentEditTarget.householdBrotherName}</strong>.
					</div>
				{/if}

				<div>
					<label for="ef-name">{t('brothers.fullName')}</label>
					<input id="ef-name" name="fullName" value={currentEditTarget.fullName} required />
				</div>
				<div class="field-grid">
					<div class="field">
						<label for="ef-birth">{t('brothers.birthDate')}</label>
						<input
							id="ef-birth"
							name="birthDate"
							type="date"
							value={currentEditTarget.birthDate}
							max={data.today}
							required
						/>
					</div>
					<div class="field">
						<label for="ef-gender">{t('brothers.gender')}</label>
						<select id="ef-gender" name="gender" value={currentEditTarget.gender}>
							<option value="FEMALE">{t('brothers.female')}</option>
							<option value="MALE">{t('brothers.male')}</option>
							<option value="OTHER">{t('brothers.other')}</option>
						</select>
					</div>
				</div>
				<div>
					<label for="ef-phone">{t('family.phoneLabel')}</label>
					<input id="ef-phone" name="phone" type="tel" value={currentEditTarget.phone} />
				</div>
				<div>
					<label for="ef-email">{t('family.emailLabel')}</label>
					<input id="ef-email" name="email" type="email" value={currentEditTarget.email} />
				</div>

				<div class="pane-footer">
					<button type="button" class="secondary" onclick={closeEditPane}
						>{t('admin.cancel')}</button
					>
					<button type="submit">{t('admin.saveChanges')}</button>
				</div>
			</form>
		{/if}
	</dialog>
{/if}

<dialog
	bind:this={deleteDialog}
	class="modal-dialog purge-modal"
	onclose={() => (deleteTarget = null)}
>
	<div class="modal-heading">
		<h2>
			{deleteTarget?.category === 'BROTHER'
				? t('admin.deleteBrotherTitle')
				: t('admin.removeFamilyMemberTitle')}
		</h2>
		<button
			type="button"
			class="icon-button"
			onclick={closeDeleteModal}
			aria-label={t('admin.cancelAndClose')}
		>
			<Icon name="close" />
		</button>
	</div>

	{#if deleteTarget}
		{#if deleteTarget.category === 'BROTHER'}
			<div class="purge-warning-box">
				<p style="margin:0 0 0.75rem">
					{#if deleteTarget.family?.length}
						{t('brothers.purgeWarning1', {
							name: deleteTarget.displayName,
							count: deleteTarget.family.length,
							familyWord:
								deleteTarget.family.length === 1
									? t('brothers.familyWordOne')
									: t('brothers.familyWordMany')
						})}
					{:else}
						{t('admin.deleteBrotherWarningAbout')}
						<strong>{deleteTarget.displayName}</strong>.
					{/if}
				</p>
				<p style="margin:0 0 0.75rem">{t('brothers.purgeWarning2')}</p>
				<p style="margin:0">
					{t('admin.deleteBrotherSleepingAlternativePart1')}
					<strong>{t('brothers.sleeping').toLowerCase()}</strong>
					{t('admin.deleteBrotherSleepingAlternativePart2')}
				</p>
			</div>

			<form
				method="POST"
				action="?/deleteBrother"
				class="stack"
				style="margin-top:1.25rem"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') {
							closeDeleteModal();
							toastKey = Temporal.Now.instant().epochMilliseconds;
						}
					};
				}}
			>
				<input type="hidden" name="csrf" value={data.csrf} />
				<input type="hidden" name="userId" value={deleteTarget.userId} />

				<div>
					<label for="confirm-name">
						{t('brothers.typeToConfirm', { name: deleteTarget.fullName })}
					</label>
					<input
						id="confirm-name"
						name="confirmName"
						bind:value={deleteTypedName}
						autocomplete="off"
						required
					/>
				</div>

				<div class="modal-actions">
					<button type="button" class="secondary" onclick={closeDeleteModal}
						>{t('admin.cancel')}</button
					>
					<button
						type="submit"
						class="danger"
						disabled={deleteTypedName.trim() !== deleteTarget.fullName}
						>{t('brothers.deletePermanently')}</button
					>
				</div>
			</form>
		{:else}
			<div class="purge-warning-box">
				<p style="margin:0">
					{t('admin.removeMemberFromHouseholdPart1')} <strong>{deleteTarget.fullName}</strong>
					{t('admin.removeMemberFromHouseholdPart2')}
					<strong>{deleteTarget.householdBrotherName}</strong>?
				</p>
			</div>

			<form
				method="POST"
				action="?/removeFamilyMember"
				class="stack"
				style="margin-top:1.25rem"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') {
							closeDeleteModal();
							toastKey = Temporal.Now.instant().epochMilliseconds;
						}
					};
				}}
			>
				<input type="hidden" name="csrf" value={data.csrf} />
				<input type="hidden" name="membershipId" value={deleteTarget.membershipId} />

				<div class="modal-actions">
					<button type="button" class="secondary" onclick={closeDeleteModal}
						>{t('admin.cancel')}</button
					>
					<button type="submit" class="danger">{t('admin.removeMember')}</button>
				</div>
			</form>
		{/if}
	{/if}
</dialog>

<dialog bind:this={sleepDialog} class="modal-dialog" onclose={() => (sleepTarget = null)}>
	{#if sleepTarget}
		<div class="modal-heading">
			<h2>{t('admin.sleepConfirmTitle', { name: sleepTarget.displayName })}</h2>
			<button
				type="button"
				class="icon-button"
				onclick={closeSleepModal}
				aria-label={t('admin.cancelAndClose')}
			>
				<Icon name="close" />
			</button>
		</div>
		<p>{t('admin.sleepConfirmBody')}</p>
		<form
			method="POST"
			action="?/toggleSleep"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					closeSleepModal();
					if (result.type === 'success') {
						toastKey = Temporal.Now.instant().epochMilliseconds;
					}
				};
			}}
		>
			<input type="hidden" name="csrf" value={data.csrf} />
			<input type="hidden" name="userId" value={sleepTarget.userId} />
			<div class="modal-actions">
				<button type="button" class="secondary" onclick={closeSleepModal}
					>{t('admin.cancel')}</button
				>
				<button type="submit">{t('admin.sleepConfirmButton')}</button>
			</div>
		</form>
	{/if}
</dialog>

<style>
	.admin-tablist {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin-top: 2rem;
		border-bottom: 1px solid var(--border);
	}

	.admin-tab {
		padding: 0.75rem 1.125rem;
		min-height: 2.75rem;
		border: 0;
		border-bottom: 3px solid transparent;
		border-radius: 0;
		background: transparent;
		color: var(--text2);
		font-size: 0.9375rem;
		font-weight: 400;
	}

	.admin-tab:hover {
		background: var(--tint);
		color: var(--text);
	}

	.admin-tab.active {
		border-bottom-color: var(--accent);
		color: var(--text);
		font-weight: 600;
	}

	@media (max-width: 600px) {
		.admin-tablist {
			display: grid;
			grid-template-columns: 1fr 1fr;
		}
	}

	@media (min-width: 601px) {
		.admin-search {
			min-width: 24rem;
		}
	}

	@media (max-width: 600px) {
		.admin-bar-left,
		.admin-search {
			width: 100%;
			max-width: none;
		}
	}

	.admin-section {
		margin-top: 1.75rem;
	}

	.admin-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
		align-items: center;
		justify-content: space-between;
	}

	.admin-bar-left {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
		flex: 1 1 20rem;
	}

	.admin-counts {
		margin: 0;
		font-size: 0.9375rem;
		color: var(--text2);
	}

	.admin-search {
		max-width: 18rem;
		min-height: 2.6rem !important;
	}

	.inline-create-card {
		margin-top: 1rem;
		padding: 1.5rem 1.75rem;
	}

	.inline-create-card h2 {
		margin: 0 0 1rem;
		font-size: 1.25rem;
	}

	.admin-form-row {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1rem;
		align-items: end;
	}

	.f-col-2 {
		grid-column: span 2;
	}

	@media (max-width: 768px) {
		.admin-form-row {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 480px) {
		.admin-form-row {
			grid-template-columns: minmax(0, 1fr);
		}

		.f-col-2 {
			grid-column: auto;
		}
	}

	.create-brother-foot {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		align-items: center;
		margin-top: 1.125rem;
		font-size: 0.875rem;
	}

	.admin-list-card {
		margin-top: 1.25rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		overflow: hidden;
	}

	.admin-brother-block {
		border-top: 1px solid var(--border);
	}

	.admin-brother-block:first-child {
		border-top: 0;
	}

	.admin-brother-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.25rem;
		align-items: center;
		padding: 1rem 1.5rem;
	}

	.brother-summary {
		flex: 2 1 15rem;
		min-width: 0;
	}

	.brother-title-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.brother-title {
		font-weight: 600;
		font-size: 1rem;
	}

	.brother-title.sleeping {
		color: var(--text2);
	}

	.brother-meta-line {
		font-size: 0.875rem;
		color: var(--text2);
		margin-top: 0.125rem;
	}

	.brother-actions {
		flex: 0 1 auto;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.action-btn {
		min-height: 2.75rem;
		padding: 0 1rem;
		font-size: 0.875rem;
	}

	.small-btn {
		min-height: 2.35rem;
		padding: 0 0.75rem;
		font-size: 0.8125rem;
	}

	.password-reset-strip {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--border);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		font-size: 0.875rem;
	}

	.drawer-notes-pills {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.drawer-note-tag {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		background: var(--tint);
		padding: 0.3rem 0.65rem;
		border-radius: 999px;
		font-size: 0.8125rem;
	}

	.tag-remove-btn {
		min-height: auto;
		width: 1.4rem;
		height: 1.4rem;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--text2);
		font-size: 1rem;
		line-height: 1;
	}

	.tag-remove-btn:hover {
		background: rgba(0, 0, 0, 0.08);
		color: var(--warn);
	}

	.compact-note-form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.compact-note-form input[type='text'] {
		flex: 1 1 14rem;
		min-height: 2.5rem;
		background: var(--surface);
	}

	.compact-note-form .compact-date {
		flex: 0 1 9.5rem;
		min-height: 2.5rem;
		background: var(--surface);
	}

	.empty-admin-rows {
		padding: 1.75rem 1.5rem;
		color: var(--text2);
	}

	.categories-box {
		margin-top: 1.5rem;
	}

	.categories-panel {
		margin-top: 0.875rem;
	}

	.categories-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.category-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.35rem 0.75rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 999px;
		font-size: 0.8125rem;
	}

	.settings-stack {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		max-width: 760px;
	}

	.settings-card h2 {
		margin: 0 0 0.375rem;
	}

	.terms-title {
		margin: 0.75rem 0 0;
		padding-top: 1rem;
		border-top: 1px solid var(--border);
		font-size: 1rem;
	}

	.range-marks {
		display: flex;
		justify-content: space-between;
		font-size: 0.8125rem;
		color: var(--text2);
	}

	.until-preview {
		margin-top: 1.25rem;
		padding: 1rem 1.25rem;
		background: var(--tint);
		border-radius: 10px;
		font-size: 0.875rem;
	}

	/* Admin Registry Table & Role Dots */
	.admin-table-wrap {
		margin-top: 1.25rem;
	}

	.admin-person-row.is-sleeping {
		background: var(--sleeping);
	}

	.admin-person-row.is-sleeping .person-name {
		color: var(--text2);
	}

	/* Columns start on the same line. The nudges level the first line of text and
	   the icons with the name, without shrinking the icons' click area. */
	@media (min-width: 769px) {
		.admin-person-row td {
			vertical-align: top;
		}

		.admin-person-row .meta-cell {
			padding-top: 0.125rem;
		}

		.admin-person-row .row-buttons {
			margin-block: -0.625rem;
		}
	}

	.family-filter[aria-pressed='true'] {
		background: var(--tint);
		border-color: var(--primary);
	}

	.name-column {
		white-space: nowrap;
	}

	.details-column {
		max-width: 20rem;
	}

	.name-cell {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.person-name {
		font-weight: 600;
		font-size: 1rem;
		white-space: nowrap;
	}

	.meta-cell {
		font-size: 0.875rem;
		color: var(--text2);
		line-height: 1.4;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.meta-top-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
	}

	.meta-sub-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.8125rem;
		color: var(--text2);
	}

	.household-badge {
		color: var(--text);
		font-weight: 500;
	}

	.sep {
		color: var(--border);
	}

	.bday-text {
		white-space: nowrap;
	}

	.row-buttons {
		display: inline-flex;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.note-btn {
		position: relative;
	}

	.note-btn.open {
		background: var(--tint);
		border-color: var(--primary);
	}

	/* Gold marks the place: this person has notes */
	.note-btn.has-notes::after {
		content: '';
		position: absolute;
		top: 0.25rem;
		right: 0.25rem;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 999px;
		background: var(--accent);
	}

	.row-menu {
		position: fixed;
		inset: auto;
		margin: 0;
		min-width: 13rem;
		padding: 0.375rem;
		background: var(--surface);
		color: var(--text);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
		text-align: left;
	}

	.row-menu-item {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 0.625rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 0;
		border-radius: var(--radius);
		background: transparent;
		color: var(--text);
		font: 500 0.9375rem var(--font-ui);
		text-decoration: none;
	}

	.row-menu-item:hover {
		background: var(--tint);
		color: var(--text);
	}

	.row-menu-item :global(svg.icon) {
		width: 1.125rem;
		height: 1.125rem;
	}

	.danger-item {
		margin-top: 0.375rem;
		border-top: 1px solid var(--border);
		border-radius: 0 0 var(--radius) var(--radius);
		color: var(--warn);
	}

	.danger-item:hover {
		background: var(--warntint);
		color: var(--warn);
	}

	.inline-note-row td {
		padding: 0;
		background: var(--tint);
		border-bottom: 1px solid var(--border);
	}

	.inline-note-drawer {
		padding: 1rem 1.5rem 1.25rem;
	}

	.note-drawer-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
	}

	.tag-close-btn {
		background: transparent;
		border: none;
		font-size: 1.25rem;
		cursor: pointer;
		color: var(--text2);
		line-height: 1;
		padding: 0.2rem 0.5rem;
	}

	.tag-close-btn:hover {
		color: var(--text);
	}

	.empty-note-hint {
		font-size: 0.8125rem;
		margin: 0.25rem 0 0.5rem;
		color: var(--text2);
	}

	.empty-people {
		padding: 2rem 1.5rem;
		color: var(--text2);
		text-align: center;
	}

	/* Mobile: each registry row becomes a stacked card */
	@media (max-width: 768px) {
		.admin-table-wrap {
			overflow: visible;
			background: transparent;
			border: 0;
		}

		.admin-table-wrap table,
		.admin-table-wrap tbody {
			display: block;
			background: transparent;
		}

		.admin-table-wrap thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}

		.admin-person-row {
			display: block;
			margin-bottom: 0.75rem;
			background: var(--surface);
			border: 1px solid var(--border);
			border-radius: var(--radius-lg);
			padding: 0.875rem 1rem 0.5rem;
		}

		.admin-person-row td {
			display: block;
			padding: 0;
			border: 0;
		}

		.admin-person-row .name-column {
			white-space: normal;
		}

		.person-name {
			white-space: normal;
		}

		.admin-person-row .details-column {
			max-width: none;
			margin-top: 0.375rem;
			overflow-wrap: anywhere;
		}

		.bday-text {
			white-space: normal;
		}

		.admin-person-row .row-actions {
			margin-top: 0.75rem;
			padding-top: 0.5rem;
			border-top: 1px solid var(--border);
		}

		.row-buttons {
			display: flex;
			justify-content: flex-start;
		}

		.inline-note-row {
			display: block;
			margin: -0.5rem 0 0.75rem;
			border: 1px solid var(--border);
			border-radius: var(--radius-lg);
			background: var(--tint);
		}

		.inline-note-row td {
			display: block;
		}

		.inline-note-drawer {
			padding: 0.875rem 1rem 1rem;
		}

		.empty-people {
			display: block;
		}
	}

	/* Slide Panel & Modal Extras */
	.pane-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 1.25rem;
		border-bottom: 1px solid var(--border);
		margin-bottom: 1.25rem;
	}

	.pane-header h2 {
		margin: 0;
	}

	.pane-form {
		flex: 1;
	}

	.pane-footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-top: 1.5rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
	}

	.pane-section {
		margin-top: 1.5rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
	}

	.pane-section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}

	.pane-section-header h3 {
		margin: 0;
		font-size: 1rem;
	}

	.pane-fam-list {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.pane-fam-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.6rem 0.75rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		font-size: 0.875rem;
	}

	.inline-add-family {
		padding: 0.875rem 1rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		margin-bottom: 0.75rem;
	}

	.purge-warning-box {
		margin-top: 1rem;
		padding: 1rem 1.25rem;
		background: var(--warntint);
		border: 1px solid var(--warn);
		border-radius: 10px;
		font-size: 0.9375rem;
		line-height: 1.55;
	}
</style>
