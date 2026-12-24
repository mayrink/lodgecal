<script>
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { Temporal, formatDateShortYear } from '$lib/dates.js';
	import { createTranslator } from '$lib/i18n.js';

	let { log, locale } = $props();
	const t = $derived(createTranslator(locale));

	// The server's clock is UTC (e.g. on Fly.io), so show the viewer's own time zone.
	let timeZone = $state('UTC');
	onMount(() => {
		timeZone = Temporal.Now.timeZoneId();
	});

	function formatWhen(iso) {
		const local = Temporal.Instant.from(iso).toZonedDateTimeISO(timeZone);
		const time = local.toPlainTime().toString({ smallestUnit: 'minute' });
		return `${formatDateShortYear(local.toPlainDate(), locale)}, ${time}`;
	}

	const isSignIn = (action) => action.startsWith('login_');

	function show(changes) {
		const next = { who: log.userId, kind: log.kind, limit: log.limit, ...changes };
		const params = [['tab', 'log']];
		if (next.who) params.push(['who', next.who]);
		if (next.kind !== 'all') params.push(['kind', next.kind]);
		if (next.limit > log.pageSize) params.push(['limit', next.limit]);
		const query = params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
		goto(`/admin?${query}`, { keepFocus: true, noScroll: true, replaceState: true });
	}
</script>

<div class="log-filters">
	<label>
		<span>{t('accessLog.who')}</span>
		<select
			value={log.userId ?? ''}
			onchange={(e) => show({ who: e.currentTarget.value, limit: log.pageSize })}
		>
			<option value="">{t('accessLog.everyone')}</option>
			{#each log.actors as actor (actor.id)}
				<option value={actor.id}>{actor.full_name}</option>
			{/each}
		</select>
	</label>
	<label>
		<span>{t('accessLog.show')}</span>
		<select
			value={log.kind}
			onchange={(e) => show({ kind: e.currentTarget.value, limit: log.pageSize })}
		>
			<option value="all">{t('accessLog.kindAll')}</option>
			<option value="signin">{t('accessLog.kindSignin')}</option>
			<option value="change">{t('accessLog.kindChange')}</option>
		</select>
	</label>
</div>
<p class="muted log-zone">{t('accessLog.timeZone', { zone: timeZone })}</p>

{#if log.entries.length}
	<div class="table-wrap log-wrap">
		<table class="log-table">
			<thead>
				<tr>
					<th>{t('accessLog.when')}</th>
					<th>{t('accessLog.who')}</th>
					<th>{t('accessLog.action')}</th>
					<th>{t('accessLog.details')}</th>
				</tr>
			</thead>
			<tbody>
				{#each log.entries as entry (entry.id)}
					<tr>
						<td class="log-when">{formatWhen(entry.created_at)}</td>
						<td>{entry.actor_name ?? entry.actor_email ?? t('accessLog.unknown')}</td>
						<td
							class:log-failed={entry.action === 'login_failed' ||
								entry.action === 'login_throttled'}
						>
							{t(`accessLog.actions.${entry.action}`)}
						</td>
						<td class="log-details">
							{#if !isSignIn(entry.action)}
								{#if entry.target_name}<strong>{entry.target_name}</strong>{/if}
								<small class="muted">{entry.summary}</small>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if log.hasMore}
		<button
			type="button"
			class="secondary"
			onclick={() => show({ limit: log.limit + log.pageSize })}
		>
			{t('accessLog.loadMore')}
		</button>
	{/if}
{:else}
	<p class="muted">{t('accessLog.empty')}</p>
{/if}

<style>
	.log-filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
	}

	.log-filters label {
		flex: 0 1 18rem;
	}

	.log-zone {
		font-size: 0.8125rem;
	}

	.log-when {
		white-space: nowrap;
	}

	.log-failed {
		color: var(--danger);
	}

	.log-details strong,
	.log-details small {
		display: block;
		overflow-wrap: anywhere;
	}

	/* Phones: each entry is a card, so Details is never pushed off screen. */
	@media (max-width: 768px) {
		.log-filters label {
			flex-basis: 100%;
		}

		.log-wrap {
			overflow: visible;
			background: transparent;
			border: 0;
		}

		.log-table,
		.log-table tbody,
		.log-table td {
			display: block;
		}

		.log-table {
			background: transparent;
		}

		.log-table thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}

		.log-table tr {
			display: block;
			margin-bottom: 0.75rem;
			padding: 0.875rem 1rem;
			background: var(--surface);
			border: 1px solid var(--border);
			border-radius: var(--radius-lg);
		}

		.log-table td {
			padding: 0;
			border: 0;
		}

		.log-when {
			font-size: 0.8125rem;
			color: var(--text2);
		}
	}
</style>
