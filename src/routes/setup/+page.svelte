<script>
	import { createTranslator } from '$lib/i18n.js';

	let { form, data } = $props();
	const t = $derived(createTranslator(data.locale));
</script>

<form method="POST" class="auth-card wide stack">
	<div>
		<h1>{t('auth.setupTitle')}</h1>
		<p class="auth-sub" style="margin-bottom:0.5rem">
			{t('auth.setupSub')}
		</p>
	</div>
	<input type="hidden" name="csrf" value={data.csrf} />
	{#if form?.error}
		<p class="error" role="alert">{form.errorKey ? t(form.errorKey) : form.error}</p>
	{/if}
	<div class="field-grid">
		<div class="field">
			<label for="lodgeName">{t('auth.lodgeName')}</label>
			<input id="lodgeName" name="lodgeName" required />
		</div>
		<div class="field">
			<label for="lodgeNumber">{t('auth.lodgeNumber')}</label>
			<input id="lodgeNumber" name="lodgeNumber" />
		</div>
		<div class="field field-full">
			<label for="obedience">{t('auth.obedience')}</label>
			<input id="obedience" name="obedience" placeholder={t('auth.obediencePlaceholder')} />
		</div>
		<div class="field field-full">
			<label for="fullName">{t('auth.adminFullName')}</label>
			<input id="fullName" name="fullName" required />
		</div>
		<div class="field">
			<label for="gender">{t('auth.gender')}</label>
			<select id="gender" name="gender" required>
				<option value="">{t('auth.select')}</option>
				<option value="MALE">{t('auth.male')}</option>
				<option value="FEMALE">{t('auth.female')}</option>
				<option value="OTHER">{t('auth.other')}</option>
			</select>
		</div>
		<div class="field">
			<label for="birthDate">{t('auth.birthDate')}</label>
			<input id="birthDate" name="birthDate" type="date" required />
		</div>
		<div class="field field-full">
			<label for="email">{t('auth.emailLogin')}</label>
			<input id="email" name="email" type="email" required />
		</div>
		<div class="field">
			<label for="password">{t('auth.password')}</label>
			<input id="password" name="password" type="password" minlength="10" required />
		</div>
		<div class="field">
			<label for="passwordConfirm">{t('auth.confirmPassword')}</label>
			<input id="passwordConfirm" name="passwordConfirm" type="password" minlength="10" required />
		</div>
	</div>
	<button type="submit">{t('auth.completeSetup')}</button>
</form>
