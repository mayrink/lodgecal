<script>
	import StatusMark from '$lib/components/StatusMark.svelte';
	import { Temporal, formatDayMonthShort, daysIntoWeek } from '$lib/dates.js';
	import Icon from '$lib/components/Icon.svelte';
	import { createTranslator } from '$lib/i18n.js';

	let { data } = $props();

	let searchQuery = $state('');

	const t = $derived(createTranslator(data.locale));
	const weeks = $derived(data.upcomingWeeks ?? 4);

	const filteredBirthdays = $derived.by(() => {
		const maxDays = weeks * 7;
		const q = searchQuery.trim().toLowerCase();
		const regular = data.birthdaysExtended ?? data.upcoming.filter((i) => i.kind === 'birthday');
		// Superadmin only: sleeping/departed entries are merged into the same timeline.
		const hidden = data.isAdmin ? (data.adminInactive ?? []) : [];
		const list = [...regular, ...hidden].sort(
			(a, b) =>
				a.daysAway - b.daysAway ||
				Number(Boolean(a.inactive)) - Number(Boolean(b.inactive)) ||
				(a.title ?? '').localeCompare(b.title ?? '')
		);
		return list.filter((item) => {
			if (item.daysAway < 0 || item.daysAway > maxDays) return false;
			if (!q) return true;
			return (
				item.displayName?.toLowerCase().includes(q) ||
				item.title?.toLowerCase().includes(q) ||
				item.relation?.toLowerCase().includes(q)
			);
		});
	});

	const weekGroups = $derived.by(() => {
		const from = Temporal.PlainDate.from(data.from);
		// Calendar weeks: the current one began on the Lodge's first day of the week.
		const offset = daysIntoWeek(from, data.weekStart);
		const startPlain = from.subtract({ days: offset });
		/** @type {Map<number, object[]>} */
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local, not reactive state
		const byWeek = new Map();
		for (const item of filteredBirthdays) {
			const g = Math.floor((item.daysAway + offset) / 7);
			const arr = byWeek.get(g) ?? [];
			arr.push(item);
			byWeek.set(g, arr);
		}

		// Show quiet weeks too, except while searching by name.
		const indexes = searchQuery.trim()
			? [...byWeek.keys()].sort((a, b) => a - b)
			: byWeek.size
				? [...Array(Math.max(...byWeek.keys()) + 1).keys()]
				: [];

		return indexes.map((g) => {
			const weekStart = startPlain.add({ days: g * 7 });
			const weekEnd = weekStart.add({ days: 6 });
			const range =
				weekStart.month === weekEnd.month
					? `${weekStart.day}–${formatDayMonthShort(weekEnd, data.locale)}`
					: `${formatDayMonthShort(weekStart, data.locale)} – ${formatDayMonthShort(weekEnd, data.locale)}`;
			const label =
				g === 0
					? t('home.thisWeek')
					: g === 1
						? t('home.nextWeek')
						: t('home.inWeeks', { weeks: g });
			return {
				weekIndex: g,
				label,
				range,
				items: byWeek.get(g) ?? []
			};
		});
	});

	const visibleEvents = $derived.by(() => {
		const maxDays = Math.max(weeks, 8) * 7;
		return (data.lodgeEvents ?? []).filter((e) => e.daysAway >= 0 && e.daysAway <= maxDays);
	});
</script>

<header class="dashboard-head">
	<h1>{t('home.title')}</h1>
	<p class="page-lead">
		{filteredBirthdays.length === 1
			? t('home.leadOne', { weeks, count: filteredBirthdays.length })
			: t('home.leadMany', { weeks, count: filteredBirthdays.length })}
	</p>
	{#if filteredBirthdays.some((item) => !item.inactive && !item.canSee)}
		<p class="privacy-notice">
			<Icon name="lock" />
			<span>{t('home.privacyNotice')}</span>
		</p>
	{/if}
</header>

{#if visibleEvents.length}
	{@const next = visibleEvents[0]}
	<a class="next-event" href="#lodge-events">
		<span class="next-event-label">{t('home.nextEvent')}</span>
		<span class="next-event-title">{next.title}</span>
		<span class="next-event-meta">{next.weekday} {next.dateText} &middot; {next.countdown}</span>
	</a>
{/if}

<div class="dashboard-layout">
	<section class="dashboard-main">
		<div class="filter-bar">
			<div class="search-box">
				<label class="muted-label" for="find-name">{t('home.findName')}</label>
				<input
					id="find-name"
					type="search"
					bind:value={searchQuery}
					placeholder={t('home.searchPlaceholder')}
				/>
			</div>
		</div>

		<div class="groups-wrap">
			{#each weekGroups as group (group.weekIndex)}
				<section class="week-section">
					<div class="week-header">
						<h2>{group.label}</h2>
						<span class="week-range">{group.range}</span>
					</div>
					{#if !group.items.length}
						<p class="week-empty">{t('home.emptyWeek')}</p>
					{/if}
					{#each group.items as item (item.id)}
						<article
							class="bday-row"
							class:today={item.daysAway === 0}
							class:inactive-row={item.inactive}
						>
							<div class="bday-when">
								<div class="bday-date">{item.dateText}</div>
								<div class="bday-weekday">{item.weekday}</div>
								<div class="bday-countdown" class:soon={item.daysAway <= 7}>{item.countdown}</div>
							</div>

							<div class="bday-who">
								<div class="bday-name">
									{item.displayName}<StatusMark state={item.dormancy} {t} />
								</div>
								<div class="bday-relation">
									{item.relation}{#if item.turns}<span class="bday-dot" aria-hidden="true">·</span
										><span class="bday-turns">{item.turns}</span>{/if}
								</div>
								{#if !item.inactive && item.canSee && (item.phone || item.email)}
									<div class="contact-list">
										{#if item.phone}
											<div class="contact-item">
												<Icon name="phone" /><a href="tel:{item.phone}">{item.phone}</a>
											</div>
										{/if}
										{#if item.email}
											<div class="contact-item">
												<Icon name="mail" /><a href="mailto:{item.email}">{item.email}</a>
											</div>
										{/if}
									</div>
								{/if}
							</div>

							<div class="bday-details">
								{#if item.inactive}
									<div class="inactive-status">
										<button
											type="button"
											class="admin-lock"
											title={t('home.adminOnlyHint')}
											aria-label={t('home.adminOnlyHint')}><Icon name="lock" /></button
										>
									</div>
								{:else if item.canSee}
									{#if item.trivia?.length}
										<div class="trivia-list">
											{#each item.trivia as tv (tv.id)}
												<p class="trivia-note">
													{tv.body}
													<time class="trivia-date" datetime={tv.effectiveDate}>{tv.monthYear}</time
													>
												</p>
											{/each}
										</div>
									{/if}

									{#if item.isMine || data.isAdmin}
										<a
											class="notes-link"
											href={item.isMine
												? `/family#person-${item.personId}`
												: `/admin?tab=members&notes=${item.personId}`}
											aria-label="{item.trivia?.length
												? t('home.editNotes')
												: t('home.addNote')}: {item.displayName}"
											><Icon name="edit" />{item.trivia?.length
												? t('home.editNotes')
												: t('home.addNote')}</a
										>
									{/if}
								{/if}
							</div>
						</article>
					{/each}
				</section>
			{:else}
				<div class="empty-upcoming">
					{t('home.emptyUpcoming', { weeks })}
				</div>
			{/each}
		</div>
	</section>

	<aside class="dashboard-aside">
		<div class="surface-card events-aside-card" id="lodge-events">
			<h2>{t('home.lodgeEventsTitle')}</h2>
			<p class="aside-sub">{t('home.lodgeEventsSub')}</p>

			{#if visibleEvents.length}
				<div class="aside-events-list">
					{#each visibleEvents as ev (ev.id)}
						<div class="aside-event-item">
							<div class="aside-event-title">{ev.title}</div>
							<div class="aside-event-meta">
								{ev.weekday}
								{ev.dateText} &middot; {ev.countdown}
							</div>
							<div class="aside-event-sub">
								{ev.typeLabel}{ev.personName ? ` (${ev.personName})` : ''} &middot; {ev.repeatLabel}
							</div>
							{#if ev.details}
								<div class="aside-event-details">{ev.details}</div>
							{/if}
						</div>
					{/each}
				</div>
			{:else}
				<p class="aside-empty">{t('home.noEvents')}</p>
			{/if}

			{#if data.isAdmin}
				<div class="aside-admin-link">
					<a href="/admin?tab=events">{t('home.manageEvents')}</a>
				</div>
			{/if}
		</div>

		<div class="gold-callout aside-callout">
			<div class="callout-title">{t('home.calloutTitle')}</div>
			<p class="callout-body">
				{t('home.calloutBody')}
			</p>
			<div class="callout-link">
				<a href="/family">{t('home.goToFamily')}</a>
			</div>
		</div>
	</aside>
</div>

<style>
	.dashboard-layout {
		display: flex;
		flex-wrap: wrap;
		gap: 3rem;
		align-items: flex-start;
		margin-top: 1.75rem;
	}

	.dashboard-main {
		flex: 999 1 38.75rem;
		min-width: 0;
	}

	.dashboard-aside {
		flex: 1 1 17.5rem;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.filter-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
		align-items: flex-start;
	}

	.search-box {
		flex: 1 1 15rem;
	}

	.groups-wrap {
		margin-top: 2.25rem;
		container-type: inline-size;
	}

	.week-section {
		margin-bottom: 2.25rem;
	}

	.week-header {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;
		padding-bottom: 0.625rem;
		border-bottom: 2px solid var(--accent);
	}

	.week-empty {
		margin: 0.75rem 0 0;
		color: var(--text2);
		font-size: 0.9375rem;
	}

	.week-header h2 {
		margin: 0;
		font-size: 1.375rem;
	}

	.week-range {
		font-size: 0.875rem;
		color: var(--text2);
		font-variant-numeric: tabular-nums;
	}

	/* One birthday: date block on the left, who + details stacked on the right.
	   When the column is wide enough, who and details sit side by side. */
	.bday-row {
		display: grid;
		grid-template-columns: 6rem minmax(0, 1fr);
		grid-template-areas:
			'when who'
			'when details';
		column-gap: 1rem;
		row-gap: 0.75rem;
		padding: 1.375rem 1.125rem;
		border-bottom: 1px solid var(--border);
	}

	@container (min-width: 46rem) {
		.bday-row {
			grid-template-columns: 6rem minmax(0, 1fr) minmax(0, 1fr);
			grid-template-areas: 'when who details';
			column-gap: 1.25rem;
		}
	}

	/* Today leads: a tinted band between two gold rules, with the largest date. */
	.bday-row.today {
		margin-top: 1.125rem;
		padding-block: 2rem 1.75rem;
		background: var(--goldtint);
		border-block: 2px solid var(--accent);
	}

	.bday-row.today .bday-date {
		font-size: 1.75rem;
	}

	.bday-row.today .bday-name {
		font-size: 1.25rem;
	}

	.bday-when {
		grid-area: when;
		font-variant-numeric: tabular-nums;
	}

	.bday-date {
		font-family: var(--font-serif);
		font-size: 1.3125rem;
		font-weight: 600;
		line-height: 1.2;
	}

	.bday-weekday {
		font-size: 0.875rem;
		color: var(--text2);
		margin-top: 0.125rem;
	}

	.bday-countdown {
		margin-top: 0.125rem;
		font-size: 0.8125rem;
		color: var(--text2);
	}

	.bday-countdown.soon {
		color: var(--text);
		font-weight: 600;
	}

	.bday-who {
		grid-area: who;
		min-width: 0;
	}

	.bday-name {
		font-weight: 600;
		font-size: 1.0625rem;
		line-height: 1.35;
	}

	.bday-relation {
		font-size: 0.875rem;
		color: var(--text2);
		margin-top: 0.125rem;
		line-height: 1.4;
	}

	.bday-dot {
		margin: 0 0.4rem;
	}

	.bday-turns {
		color: var(--text);
		font-weight: 600;
		white-space: nowrap;
	}

	.bday-details {
		grid-area: details;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.625rem;
	}

	.trivia-list {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.trivia-note {
		margin: 0;
		font-size: 0.875rem;
		line-height: 1.4;
	}

	.trivia-date {
		margin-left: 0.25rem;
		font-size: 0.8125rem;
		color: var(--text2);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.contact-list {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		margin-top: 0.625rem;
		font-size: 0.875rem;
		overflow-wrap: anywhere;
	}

	.contact-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
	}

	.contact-item a {
		display: inline-flex;
		align-items: center;
		min-height: 1.875rem;
		color: var(--text);
	}

	.contact-item :global(svg.icon) {
		flex: none;
		width: 0.875rem;
		height: 0.875rem;
		color: var(--text2);
	}

	@media (pointer: coarse) {
		.contact-item a {
			min-height: 2.75rem;
		}
	}

	.notes-link {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.75rem;
		margin: -0.625rem 0;
		font-size: 0.875rem;
	}

	.notes-link :global(svg.icon) {
		width: 0.875rem;
		height: 0.875rem;
	}

	.privacy-notice {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		margin: 0.5rem 0 0;
		font-size: 0.875rem;
		color: var(--text2);
	}

	.privacy-notice :global(svg.icon) {
		flex: none;
		width: 1rem;
		height: 1rem;
		margin-top: 0.15rem;
	}

	.empty-upcoming {
		padding: 2.5rem 0;
		color: var(--text2);
		font-size: 1rem;
	}

	/* Superadmin-only sleeping/departed rows: faded, padlock at the right. */
	.bday-row.inactive-row {
		opacity: 0.62;
	}

	.inactive-status {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		align-self: stretch;
	}

	.admin-lock {
		display: inline-flex;
		color: var(--text2);
		cursor: help;
		border: 0;
		background: none;
		padding: 0;
		border-radius: 4px;
	}

	.admin-lock :global(svg.icon) {
		width: 1rem;
		height: 1rem;
	}

	/* Phones: the aside sits below the list, so the next event is repeated on top */
	.next-event {
		display: none;
	}

	@media (max-width: 768px) {
		.next-event {
			display: flex;
			flex-direction: column;
			margin-top: 1.25rem;
			padding: 0.75rem 1rem;
			border: 1px solid var(--border);
			border-left: 3px solid var(--accent);
			color: var(--text);
			text-decoration: none;
		}
	}

	.next-event-label,
	.next-event-meta {
		color: var(--text2);
		font-size: 0.9375rem;
	}

	.next-event-title {
		font-weight: 600;
	}

	/* Right Aside */
	.events-aside-card {
		padding: 1.5rem;
	}

	.events-aside-card h2 {
		font-size: 1.25rem;
		margin: 0 0 0.25rem;
	}

	.aside-sub {
		margin: 0 0 1rem;
		font-size: 0.875rem;
		color: var(--text2);
	}

	.aside-event-item {
		padding: 0.875rem 0;
		border-top: 1px solid var(--border);
	}

	.aside-event-item:last-child {
		padding-bottom: 0;
	}

	.aside-event-title {
		font-weight: 600;
		font-size: 0.9375rem;
	}

	.aside-event-meta {
		font-size: 0.875rem;
		color: var(--text2);
		margin-top: 0.125rem;
	}

	.aside-event-sub {
		font-size: 0.8125rem;
		color: var(--text2);
		margin-top: 0.125rem;
	}

	.aside-event-details {
		font-size: 0.8125rem;
		color: var(--text2);
		margin-top: 0.25rem;
	}

	.aside-empty {
		margin: 0.75rem 0 0;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
		font-size: 0.875rem;
		color: var(--text2);
	}

	.aside-admin-link {
		margin-top: 1rem;
		padding-top: 0.875rem;
		border-top: 1px solid var(--border);
		font-size: 0.875rem;
	}

	.aside-callout {
		padding: 1.25rem 1.5rem;
		font-size: 0.875rem;
	}

	.callout-title {
		font-weight: 600;
		margin-bottom: 0.25rem;
	}

	.callout-body {
		margin: 0;
	}

	.callout-link {
		margin-top: 0.75rem;
	}
</style>
