<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	const allFlags = [
		{ flag: 'g', label: 'global' },
		{ flag: 'i', label: 'insensitive' },
		{ flag: 'm', label: 'multiline' },
		{ flag: 's', label: 'dotAll' }
	];

	function toggleFlag(flag: string) {
		if (appState.flags.includes(flag)) {
			appState.flags = appState.flags.replace(flag, '');
		} else {
			appState.flags += flag;
		}
	}
</script>

<div class="flex gap-1">
	{#each allFlags as { flag, label } (flag)}
		<button
			class="rounded border px-2 py-1 text-xs font-mono"
			style="
				border-color: var(--color-border);
				background: {appState.flags.includes(flag) ? 'var(--color-primary)' : 'var(--color-surface)'};
				color: {appState.flags.includes(flag) ? 'white' : 'var(--color-text-muted)'};
			"
			onclick={() => toggleFlag(flag)}
			title={label}
			aria-label="Toggle {label} flag"
			aria-pressed={appState.flags.includes(flag)}
		>
			{flag}
		</button>
	{/each}
</div>
