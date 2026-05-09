<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	function handleInput(e: Event) {
		const target = e.target as HTMLTextAreaElement;
		appState.testString = target.value;
		appState.currentStepIndex = 0;
	}

	let matchStart = $derived(appState.simulation?.matchSpan?.start ?? -1);
	let matchEnd = $derived(appState.simulation?.matchSpan?.end ?? -1);
	let hasMatch = $derived(appState.simulation?.matched ?? false);

	let currentPos = $derived.by(() => {
		if (!appState.currentStep) return -1;
		const step = appState.currentStep as { pos?: number; position?: number };
		return step.pos ?? step.position ?? -1;
	});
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
			class="panel w-full resize-none rounded-lg border p-2 font-mono text-sm"
			style="background: var(--color-surface); border-color: var(--color-border); color: var(--color-text);"
			rows={2}
			spellcheck={false}
			aria-label="Test string input"
		></textarea>

		{#if hasMatch && appState.testString}
			<div class="mt-1.5 flex items-center gap-2">
				<span
					data-testid="match-highlight"
					class="inline-block h-2 w-2 rounded-full"
					style="background: var(--color-success);"
				></span>
				<span class="font-mono text-xs" style="color: var(--color-text-muted);">
					{#if matchStart >= 0}
						<span>{appState.testString.slice(0, matchStart)}</span><span
							class="rounded px-0.5"
							style="background: rgba(34,197,94,0.2); color: var(--color-success); font-weight: 600;"
						>{appState.testString.slice(matchStart, matchEnd)}</span><span>{appState.testString.slice(matchEnd)}</span>
					{:else}
						Match found
					{/if}
				</span>
			</div>
		{:else if appState.testString && appState.regex}
			<div class="mt-1.5 flex items-center gap-2">
				<span class="inline-block h-2 w-2 rounded-full" style="background: var(--color-danger);"></span>
				<span class="text-xs" style="color: var(--color-danger);">No match</span>
			</div>
		{/if}

		{#if appState.isPlaying && currentPos >= 0 && appState.testString}
			<div class="mt-1 font-mono text-xs" style="color: var(--color-text-muted);">
				<span>{appState.testString.slice(0, currentPos)}</span><span
					class="rounded px-0.5"
					style="background: rgba(96,165,250,0.3); color: var(--color-primary); font-weight: 600;"
				>█</span><span>{appState.testString.slice(currentPos)}</span>
			</div>
		{/if}
	</div>
</div>