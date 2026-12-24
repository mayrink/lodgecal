<script>
	import { createTranslator } from '$lib/i18n.js';

	let { form, data } = $props();
	let showPassword = $state(false);
	const t = $derived(createTranslator(data.locale));
</script>

<form method="POST" class="auth-card">
	<h1>{t('auth.signInTitle')}</h1>
	<p class="auth-sub">{t('auth.signInSub')}</p>
	<input type="hidden" name="csrf" value={data.csrf} />
	{#if form?.error}
		<p class="error" role="alert">{form.errorKey ? t(form.errorKey) : form.error}</p>
	{/if}
	<div class="field-block">
		<label for="email">{t('auth.email')}</label>
		<input
			id="email"
			name="email"
			type="email"
			autocomplete="username"
			value={form?.email ?? ''}
			placeholder="you@example.com"
			required
		/>
	</div>
	<div class="field-block">
		<div class="pw-head">
			<label for="password">{t('auth.password')}</label>
			<button type="button" class="pw-toggle" onclick={() => (showPassword = !showPassword)}>
				{showPassword ? t('auth.hide') : t('auth.show')}
			</button>
		</div>
		<input
			id="password"
			name="password"
			type={showPassword ? 'text' : 'password'}
			autocomplete="current-password"
			required
		/>
	</div>
	<button type="submit" class="auth-submit">{t('auth.signInBtn')}</button>
	<div class="auth-foot-note">
		{t('auth.forgotNote')}
	</div>
</form>

<style>
	.field-block {
		margin-bottom: 1.25rem;
	}

	.pw-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 0.375rem;
	}

	.pw-head label {
		margin: 0;
	}

	.pw-toggle {
		background: none;
		border: 0;
		padding: 0.25rem 0;
		min-height: auto;
		font-size: 0.875rem;
		font-weight: 400;
		color: var(--text);
		text-decoration: underline;
		text-underline-offset: 3px;
		text-decoration-color: var(--accent);
	}

	.pw-toggle:hover {
		background: none;
		color: var(--primary);
	}

	.auth-submit {
		width: 100%;
		min-height: 3rem;
		margin-top: 0.5rem;
		font-size: 1rem;
	}
</style>
