<script>
	import { createTranslator } from '$lib/i18n.js';

	let { data } = $props();
	const t = $derived(createTranslator(data.locale));
</script>

<form method="POST" class="form-card stack">
	<input type="hidden" name="csrf" value={data.csrf} />
	<p>{t('logout.question')}</p>
	<button type="submit">{t('nav.signOut')}</button>
</form>
