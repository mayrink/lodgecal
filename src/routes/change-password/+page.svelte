<script>
	import { createTranslator } from '$lib/i18n.js';

	let { form, data } = $props();
	const t = $derived(createTranslator(data.locale));
</script>

<form method="POST" class="auth-card stack">
	<div>
		<h1>{t('auth.changePasswordTitle')}</h1>
		{#if data.forced}
			<p class="auth-sub" style="margin-bottom:0.25rem">
				{t('auth.changePasswordForced')}
			</p>
		{:else}
			<p class="auth-sub" style="margin-bottom:0.25rem">
				{t('auth.changePasswordSub')}
			</p>
		{/if}
	</div>
	<input type="hidden" name="csrf" value={data.csrf} />
	{#if form?.error}
		<p class="error" role="alert">{form.errorKey ? t(form.errorKey) : form.error}</p>
	{/if}
	<div>
		<label for="currentPassword">{t('auth.currentPassword')}</label>
		<input id="currentPassword" name="currentPassword" type="password" required />
	</div>
	<div>
		<label for="newPassword">{t('auth.newPassword')}</label>
		<input id="newPassword" name="newPassword" type="password" minlength="10" required />
	</div>
	<div>
		<label for="newPasswordConfirm">{t('auth.confirmNewPassword')}</label>
		<input
			id="newPasswordConfirm"
			name="newPasswordConfirm"
			type="password"
			minlength="10"
			required
		/>
	</div>
	<button type="submit">{t('auth.updatePassword')}</button>
</form>
