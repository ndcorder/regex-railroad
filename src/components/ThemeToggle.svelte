<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	function toggle() {
		appState.darkMode = !appState.darkMode;
		if (typeof document !== 'undefined') {
			document.documentElement.classList.toggle('dark', appState.darkMode);
			localStorage.setItem('theme', appState.darkMode ? 'dark' : 'light');
		}
	}
</script>

<button
	data-testid="theme-toggle"
	onclick={toggle}
	class="rounded-lg border px-2.5 py-1.5 text-sm transition-colors"
	style="border-color: var(--color-border); background: var(--color-surface); color: var(--color-text);"
	aria-label="Toggle dark mode"
>
	{#if appState.darkMode}
		<span class="flex items-center gap-1.5">
			<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<circle cx="12" cy="12" r="5" />
				<path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
			</svg>
			Light
		</span>
	{:else}
		<span class="flex items-center gap-1.5">
			<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
			</svg>
			Dark
		</span>
	{/if}
</button>