<script>
	/** Birth date, phone and email, shown the same way wherever a person appears. */
	let { born, phone = null, email = null, t } = $props();
</script>

<dl class="facts">
	<div>
		<dt>{t('personView.born')}</dt>
		<dd>{born}</dd>
	</div>
	<div>
		<dt>{t('family.phoneLabel')}</dt>
		<dd>
			{#if phone}<a href="tel:{phone}">{phone}</a>{:else}{t('family.notProvided')}{/if}
		</dd>
	</div>
	<div>
		<dt>{t('family.emailLabel')}</dt>
		<dd>
			{#if email}<a href="mailto:{email}">{email}</a>{:else}{t('family.notProvided')}{/if}
		</dd>
	</div>
</dl>

<style>
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 3rem;
		margin: 0;
		overflow-wrap: anywhere;
	}

	dt {
		font-size: 0.875rem;
		color: var(--text2);
	}

	dd {
		margin: 0.125rem 0 0;
	}

	@media (pointer: coarse) {
		a {
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
		}
	}
</style>
