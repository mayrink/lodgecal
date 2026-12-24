<script>
	import StatusMark from '$lib/components/StatusMark.svelte';
	import { sortableTable } from '$lib/sortable-table.js';
	import { createTranslator } from '$lib/i18n.js';

	let { data } = $props();

	let searchQuery = $state('');
	let showSleeping = $state(true);

	const t = $derived(createTranslator(data.locale));

	const rows = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.brothers.filter((b) => {
			if (!showSleeping && b.sleeping) return false;
			if (!q) return true;
			return (
				b.name.toLowerCase().includes(q) ||
				b.fullName.toLowerCase().includes(q) ||
				b.email.toLowerCase().includes(q)
			);
		});
	});
</script>

<div class="brothers-page">
	<h1>{t('brothers.title')}</h1>
	<p class="page-lead">
		{t('brothers.lead')}
	</p>

	{#if data.isAdmin}
		<p class="manage-link">
			<a href="/admin?tab=members">{t('brothers.manageInAdmin')}</a>
		</p>
	{/if}

	<div class="brothers-toolbar">
		<div class="brothers-search">
			<label class="muted-label" for="find-brother">{t('brothers.findBrother')}</label>
			<input
				id="find-brother"
				type="search"
				bind:value={searchQuery}
				placeholder={t('brothers.searchPlaceholder')}
			/>
		</div>
		{#if data.isAdmin}
			<label class="sleeping-toggle">
				<input type="checkbox" bind:checked={showSleeping} />
				{t('brothers.includeSleeping')}
			</label>
		{/if}
	</div>

	<div class="table-wrap brothers-table-wrap">
		<table use:sortableTable>
			<thead>
				<tr>
					<th scope="col">{t('brothers.colName')}</th>
					<th scope="col">{t('brothers.colBirthday')}</th>
					<th scope="col">{t('brothers.colContact')}</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.id)}
					<tr class="brother-row" class:sleeping-row={row.sleeping}>
						<td data-sort-value={row.fullName} class="name-td">
							<div class="name-cell">
								{#if data.isAdmin}
									<a class="brother-name" class:sleeping={row.sleeping} href="/people/{row.id}"
										>{row.name}</a
									>
								{:else}
									<span class="brother-name">{row.name}</span>
								{/if}
								{#if row.you}
									<span class="pill you">{t('brothers.you')}</span>
								{/if}
								<StatusMark state={row.dormancy} {t} />
							</div>
						</td>
						<td
							data-sort-value={row.birthMonthDay}
							data-label={t('brothers.colBirthday')}
							class="bday-cell">{row.birthday}</td
						>
						<td class="contact-td">
							<div class="contact-cell">
								{#if row.phone}<div><a href="tel:{row.phone}">{row.phone}</a></div>{/if}
								{#if row.email}<div><a href="mailto:{row.email}">{row.email}</a></div>{/if}
							</div>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="3" class="empty-brothers">
							{t('brothers.empty')}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<p class="brothers-count">
		{rows.length === 1
			? t('brothers.showingOne', { count: rows.length })
			: t('brothers.showingMany', { count: rows.length })}
	</p>
</div>

<style>
	.brothers-toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.75rem;
		align-items: flex-end;
		margin-top: 1.75rem;
	}

	.brothers-search {
		flex: 1 1 16.25rem;
	}

	.brothers-table-wrap {
		margin-top: 1.75rem;
	}

	.name-cell {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.brother-name {
		font-weight: 600;
		font-size: 1rem;
	}

	.brother-name.sleeping {
		color: var(--text2);
	}

	.bday-cell {
		font-size: 0.9375rem;
		white-space: nowrap;
	}

	.contact-cell {
		font-size: 0.875rem;
		line-height: 1.55;
		color: var(--text2);
	}

	.manage-link {
		margin: 0.5rem 0 0;
		font-size: 0.9375rem;
	}

	/* Mobile: each row becomes a stacked card */
	@media (max-width: 768px) {
		.brothers-table-wrap {
			overflow: visible;
			background: transparent;
			border: 0;
		}

		.brothers-table-wrap table,
		.brothers-table-wrap tbody {
			display: block;
			background: transparent;
		}

		.brothers-table-wrap thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}

		.brother-row {
			display: flex;
			flex-direction: column;
			gap: 0.25rem;
			margin-bottom: 0.75rem;
			padding: 0.875rem 1rem;
			background: var(--surface);
			border: 1px solid var(--border);
			border-radius: var(--radius-lg);
		}

		.brother-row td {
			display: block;
			padding: 0;
			border: 0;
		}

		.brother-row .bday-cell {
			font-size: 0.875rem;
			color: var(--text2);
		}

		.brother-row .bday-cell::before {
			content: attr(data-label) ': ';
		}

		.brother-row .contact-cell {
			display: flex;
			flex-wrap: wrap;
			gap: 0 1.25rem;
			overflow-wrap: anywhere;
		}

		.empty-brothers {
			display: block;
		}
	}

	.empty-brothers {
		padding: 2rem 1.5rem;
		color: var(--text2);
		text-align: center;
	}

	.brothers-count {
		margin: 1rem 0.25rem 0;
		font-size: 0.875rem;
		color: var(--text2);
	}
</style>
