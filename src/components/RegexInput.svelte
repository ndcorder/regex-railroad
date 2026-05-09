<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	function handleInput(e: Event) {
		const target = e.target as HTMLTextAreaElement;
		appState.regex = target.value;
		appState.currentStepIndex = 0;
	}
</script>

<div class="relative">
	<label
		for="regex-input"
		class="mb-1 block text-sm font-medium"
		style="color: var(--color-text-muted);"
	>
		Regular Expression
	</label>
	<textarea
		id="regex-input"
		data-testid="regex-input"
		value={appState.regex}
		oninput={handleInput}
		placeholder="Enter a regex pattern..."
		class="w-full resize-none rounded border p-2 font-mono text-sm"
		style="background: var(--color-surface); border-color: var(--color-border); color: var(--color-text);"
		rows={2}
		spellcheck={false}
		aria-label="Regular expression input"
	></textarea>
	{#if appState.ast.errors.length > 0}
		<div class="mt-1 text-xs" style="color: var(--color-danger);">
			{appState.ast.errors.map((e) => e.message).join('; ')}
		</div>
	{/if}
</div>
