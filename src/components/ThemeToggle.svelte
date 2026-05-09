<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	function toggle() {
		appState.darkMode = !appState.darkMode;
		if (typeof document !== 'undefined') {
			document.documentElement.classList.toggle('dark', appState.darkMode);
		}
	}
</script>

<button
	data-testid="theme-toggle"
	onclick={toggle}
	class="rounded border px-2 py-1 text-sm"
	style="border-color: var(--color-border); background: var(--color-surface); color: var(--color-text);"
	aria-label="Toggle dark mode"
>
	{appState.darkMode ? 'Light' : 'Dark'}
</button>
