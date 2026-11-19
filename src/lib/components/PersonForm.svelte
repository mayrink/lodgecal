<script>
	import { today } from '$lib/dates.js';
	import { t } from '$lib/i18n.js';

	let {
		person = null,
		csrf,
		showStatus = false,
		emailRequired = false,
		submitLabel = null,
		showSubmit = true,
		locale = 'pt-BR'
	} = $props();

	const resolvedSubmitLabel = $derived(submitLabel ?? t(locale, 'family.saveDetails'));
</script>

<input type="hidden" name="csrf" value={csrf} />
<div class="field-grid">
	<div class="field field-full">
		<label for="fullName">{t(locale, 'family.fullName')}</label>
		<input
			id="fullName"
			name="fullName"
			value={person?.full_name ?? person?.fullName ?? ''}
			required
			autocomplete="name"
		/>
	</div>
	<div class="field">
		<label for="gender">{t(locale, 'family.gender')}</label>
		<select id="gender" name="gender" required value={person?.gender ?? ''}>
			<option value="">{t(locale, 'auth.select')}</option>
			<option value="MALE">{t(locale, 'auth.male')}</option>
			<option value="FEMALE">{t(locale, 'auth.female')}</option>
			<option value="OTHER">{t(locale, 'auth.other')}</option>
		</select>
	</div>
	<div class="field">
		<label for="birthDate">{t(locale, 'family.birthDate')}</label>
		<input
			id="birthDate"
			name="birthDate"
			type="date"
			value={person?.birth_date ?? person?.birthDate ?? ''}
			max={today().toString()}
			required
		/>
	</div>
	<div class="field">
		<label for="email"
			>{emailRequired
				? t(locale, 'family.emailRequired')
				: t(locale, 'family.emailOptional')}</label
		>
		<input
			id="email"
			name="email"
			type="email"
			value={person?.email ?? ''}
			required={emailRequired}
			autocomplete="email"
		/>
	</div>
	<div class="field">
		<label for="phone">{t(locale, 'family.phone')}</label>
		<input id="phone" name="phone" type="tel" value={person?.phone ?? ''} autocomplete="tel" />
	</div>
	{#if showStatus}
		<div class="field">
			<label for="status">{t(locale, 'family.status')}</label>
			<select id="status" name="status" value={person?.status ?? 'ACTIVE'}>
				<option value="ACTIVE">{t(locale, 'brothers.active')}</option>
				<option value="INACTIVE">{t(locale, 'brothers.sleeping')}</option>
				<option value="DEPARTED">{t(locale, 'brothers.departed')}</option>
			</select>
		</div>
	{/if}
</div>
{#if showSubmit}
	<button type="submit">{resolvedSubmitLabel}</button>
{/if}
