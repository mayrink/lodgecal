<script>
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import { enhance } from '$app/forms';
	import { afterNavigate } from '$app/navigation';
	import FlagIcon from '$lib/components/FlagIcon.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { honorificName } from '$lib/display.js';
	import { createTranslator, LOCALES } from '$lib/i18n.js';

	let { data, children } = $props();

	let theme = $state('light');
	let menuOpen = $state(false);

	afterNavigate(() => {
		menuOpen = false;
	});
	const t = $derived(createTranslator(data.locale));

	const PAGE_TITLES = {
		'/': 'nav.birthdays',
		'/family': 'nav.family',
		'/brothers': 'nav.brothers',
		'/admin': 'nav.admin',
		'/login': 'auth.signInTitle',
		'/setup': 'auth.setupTitle',
		'/change-password': 'auth.changePasswordTitle'
	};
	const pageTitle = $derived.by(() => {
		const lodge = data.lodge?.name || 'LodgeCal';
		const key = PAGE_TITLES[data.path];
		const section = data.path.startsWith('/people/') ? 'nav.admin' : key;
		return section ? `${t(section)} · ${lodge}` : lodge;
	});
	const isAdmin = $derived(data.user?.role === 'ADMIN');
	const authed = $derived(Boolean(data.user));
	const authPage = $derived(
		data.path === '/login' || data.path === '/setup' || data.path === '/change-password'
	);

	const userDisplay = $derived(
		data.person
			? honorificName(data.person, data.lodge?.terminology ?? {})
			: data.user?.role === 'ADMIN'
				? t('nav.superadmin')
				: ''
	);

	const currentLocale = $derived(LOCALES.find((l) => l.code === data.locale));

	const FLAG_MAP = {
		br: '🇧🇷',
		gb: '🇬🇧',
		es: '🇪🇸'
	};

	$effect(() => {
		if (typeof document === 'undefined') return;
		const stored = localStorage.getItem('lodgecal-theme');
		if (stored === 'dark' || stored === 'light') {
			theme = stored;
		} else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
			theme = 'dark';
		}
		document.documentElement.dataset.theme = theme;
	});

	function toggleTheme() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.dataset.theme = theme;
		localStorage.setItem('lodgecal-theme', theme);
	}

	function isBirthdaysActive(path) {
		return path === '/' ? 'page' : undefined;
	}

	function isFamilyActive(path) {
		return path.startsWith('/family') || path.startsWith('/me') ? 'page' : undefined;
	}

	function isBrothersActive(path) {
		return path.startsWith('/brothers') ? 'page' : undefined;
	}

	function isAdminActive(path) {
		return path.startsWith('/admin') || path.startsWith('/people') ? 'page' : undefined;
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<svelte:head>
	<title>{pageTitle}</title>
	<link rel="icon" type="image/svg+xml" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

{#snippet siteFooter()}
	<footer class="site-footer">
		<span>LodgeCal – {t('footer.tagline')} (v{import.meta.env.VITE_APP_VERSION})</span>
		<span>© 2026 Georges Mayrink</span>
	</footer>
{/snippet}

{#snippet localeSwitcher()}
	<form method="POST" action="/set-locale" use:enhance class="locale-form">
		<input type="hidden" name="csrf" value={data.csrf} />
		<input type="hidden" name="redirectTo" value={data.path} />
		<div class="locale-picker" title={currentLocale?.name}>
			<FlagIcon code={currentLocale?.flag ?? data.locale} />
			<select
				name="locale"
				class="locale-select"
				value={data.locale}
				aria-label={t('nav.language')}
				onchange={(e) => e.currentTarget.form?.requestSubmit()}
			>
				{#each LOCALES as loc (loc.code)}
					<option value={loc.code}>
						{(FLAG_MAP[loc.flag] ? FLAG_MAP[loc.flag] + ' ' : '') + loc.name}
					</option>
				{/each}
			</select>
		</div>
	</form>
{/snippet}

<a class="skip-link" href="#content">{t('nav.skipToContent')}</a>

{#if authPage || !authed}
	<div class="auth-split">
		<section class="auth-hero">
			<div class="auth-hero-brand">
				{#if data.lodge?.logoUrl}
					<img class="brand-logo-img" src={data.lodge.logoUrl} alt="" />
				{:else}
					<span class="brand-emblem" aria-hidden="true"><Icon name="temple" /></span>
				{/if}
				<span>{data.lodge?.name || 'Lodge Birthdays'}</span>
			</div>
			<div>
				<div class="auth-gold-rule"></div>
				<p class="auth-hero-headline">{t('auth.heroHeadline')}</p>
				<p>
					{t('auth.heroSub')}
				</p>
			</div>
			<div class="auth-hero-foot">
				<span>{t('auth.heroFoot')}</span>
				<div class="auth-hero-controls">
					{@render localeSwitcher()}
					<button
						type="button"
						class="header-btn header-icon-btn"
						onclick={toggleTheme}
						aria-label={theme === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark')}
						title={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
					>
						<Icon name={theme === 'dark' ? 'sun' : 'moon'} />
					</button>
				</div>
			</div>
		</section>
		<main id="content" class="auth-panel">
			{@render children()}
			{@render siteFooter()}
		</main>
	</div>
{:else}
	<header class="top-header">
		<div class="top-header-inner">
			<a class="brand-link" href="/">
				{#if data.lodge?.logoUrl}
					<img class="brand-logo-img" src={data.lodge.logoUrl} alt="" />
				{:else}
					<span class="brand-emblem" aria-hidden="true"><Icon name="temple" /></span>
				{/if}
				<span>{data.lodge?.name || 'Lodge Birthdays'}</span>
			</a>
			<div class="locale-top">{@render localeSwitcher()}</div>
			<button
				type="button"
				class="header-btn header-icon-btn nav-toggle"
				aria-expanded={menuOpen}
				aria-controls="header-menu"
				aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
				onclick={() => (menuOpen = !menuOpen)}
			>
				<Icon name={menuOpen ? 'close' : 'menu'} />
			</button>
			<div id="header-menu" class="header-menu" class:open={menuOpen}>
				<span class="header-user-name menu-user-name">{userDisplay}</span>
				<nav class="top-nav" aria-label="Main">
					<a class="top-nav-link" href="/" aria-current={isBirthdaysActive(data.path)}
						>{t('nav.birthdays')}</a
					>
					<a class="top-nav-link" href="/family" aria-current={isFamilyActive(data.path)}
						>{t('nav.family')}</a
					>
					<a class="top-nav-link" href="/brothers" aria-current={isBrothersActive(data.path)}
						>{t('nav.brothers')}</a
					>
					{#if isAdmin}
						<a class="top-nav-link" href="/admin" aria-current={isAdminActive(data.path)}
							>{t('nav.admin')}</a
						>
					{/if}
				</nav>
				<div class="menu-actions">
					<button type="button" class="menu-link" onclick={toggleTheme}>
						<Icon name={theme === 'dark' ? 'sun' : 'moon'} />
						<span>{theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}</span>
					</button>
					<form method="POST" action="/logout" use:enhance>
						<input type="hidden" name="csrf" value={data.csrf} />
						<button class="menu-link" type="submit">
							<Icon name="logout" />
							<span>{t('nav.signOut')}</span>
						</button>
					</form>
				</div>
				<div class="header-controls">
					<span class="header-user-name desktop-user-name">{userDisplay}</span>
					<div class="locale-desktop">{@render localeSwitcher()}</div>
					<button
						type="button"
						class="header-btn header-icon-btn"
						onclick={toggleTheme}
						aria-label={theme === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark')}
						title={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
					>
						<Icon name={theme === 'dark' ? 'sun' : 'moon'} />
					</button>
					<form method="POST" action="/logout" use:enhance>
						<input type="hidden" name="csrf" value={data.csrf} />
						<button class="header-btn" type="submit">{t('nav.signOut')}</button>
					</form>
				</div>
			</div>
		</div>
	</header>

	<main id="content" class="page-main">
		{@render children()}
	</main>
	{@render siteFooter()}
{/if}
