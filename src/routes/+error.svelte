<script>
	import { page } from '$app/state';
	import { createTranslator } from '$lib/i18n.js';

	const t = $derived(createTranslator(page.data?.locale));
	const kind = $derived(page.status === 403 || page.status === 404 ? page.status : 'Other');
</script>

<div class="error-page">
	<h1>{t(`errorPage.title${kind}`)}</h1>
	<p class="page-lead">{t(`errorPage.body${kind}`)}</p>
	<p><a class="button" href="/">{t('errorPage.home')}</a></p>
	<p class="muted error-code">{page.status}</p>
</div>

<style>
	.error-page {
		max-width: 34rem;
		margin: 0 auto;
		padding: 2rem 0;
		border-top: 2px solid var(--accent);
	}

	.error-code {
		margin-top: 2rem;
		font-size: 0.8125rem;
	}
</style>
