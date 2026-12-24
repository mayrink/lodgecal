<script>
	/** Sits after a name: "Zz" for someone asleep, a cross for someone departed. */
	import Icon from './Icon.svelte';

	/** @type {{ state: 'asleep' | 'departed' | null, t: (key: string) => string }} */
	let { state, t } = $props();
</script>

{#if state}
	{@const label = t(state === 'asleep' ? 'brothers.sleeping' : 'brothers.departed')}
	<span class="mark" role="img" aria-label={label} title={label}
		><Icon name={state === 'asleep' ? 'sleep' : 'cross'} /></span
	>
{/if}

<style>
	.mark {
		display: inline-flex;
		margin-left: 0.375rem;
		vertical-align: -0.125em;
		color: var(--text2);
	}

	.mark :global(svg.icon) {
		width: 1.125rem;
		height: 1.125rem;
	}
</style>
