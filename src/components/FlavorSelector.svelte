<script lang="ts">
	import { appState } from '$lib/stores.svelte';
	import type { Flavor } from '$lib/parser/flavors';

	function handleChange(e: Event) {
		appState.flavor = (e.target as HTMLSelectElement).value as Flavor;
	}
</script>

<select
	data-testid="flavor-selector"
	value={appState.flavor}
	onchange={handleChange}
	class="rounded border px-2 py-1 text-sm"
	style="background: var(--color-surface); border-color: var(--color-border); color: var(--color-text);"
	aria-label="Regex flavor"
>
	<option value="js">JavaScript</option>
	<option value="python">Python</option>
	<option value="pcre">PCRE</option>
</select>
