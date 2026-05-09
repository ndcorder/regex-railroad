<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	function handleInput(e: Event) {
		const target = e.target as HTMLTextAreaElement;
		appState.testString = target.value;
		appState.currentStepIndex = 0;
	}
</script>

<div>
	<label
		for="test-input"
		class="mb-1 block text-sm font-medium"
		style="color: var(--color-text-muted);"
	>
		Test String
	</label>
	<div class="relative">
		<textarea
			id="test-input"
			data-testid="test-input"
			value={appState.testString}
			oninput={handleInput}
			placeholder="Enter a test string..."
			class="w-full resize-none rounded border p-2 font-mono text-sm"
			style="background: var(--color-surface); border-color: var(--color-border); color: var(--color-text);"
			rows={2}
			spellcheck={false}
			aria-label="Test string input"
		></textarea>
		{#if appState.simulation?.matched}
			<div class="mt-1 flex items-center gap-2">
				<span
					data-testid="match-highlight"
					class="inline-block h-2 w-2 rounded-full"
					style="background: var(--color-success);"
				></span>
				<span class="text-xs" style="color: var(--color-success);">
					Match found at position {appState.simulation.matchSpan?.start}-{appState.simulation
						.matchSpan?.end}
				</span>
			</div>
		{:else if appState.testString && appState.regex}
			<div class="mt-1 text-xs" style="color: var(--color-danger);">No match</div>
		{/if}
	</div>
</div>
