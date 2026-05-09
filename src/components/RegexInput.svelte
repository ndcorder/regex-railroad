<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	let textarea: HTMLTextAreaElement;

	function handleInput(e: Event) {
		const target = e.target as HTMLTextAreaElement;
		appState.regex = target.value;
		appState.currentStepIndex = 0;
		autoResize(target);
	}

	function autoResize(el: HTMLTextAreaElement) {
		el.style.height = 'auto';
		el.style.height = Math.min(el.scrollHeight, 160) + 'px';
	}

	let charCount = $derived(appState.regex.length);
	let hasErrors = $derived(appState.ast.errors.length > 0);
	let firstError = $derived(appState.ast.errors[0]);
</script>

<div class="relative">
	<div class="mb-1 flex items-center justify-between">
		<label
			for="regex-input"
			class="block text-sm font-medium"
			style="color: var(--color-text-muted);"
		>
			Regular Expression
		</label>
		<span class="text-xs font-mono" style="color: var(--color-text-muted);">
			{charCount} char{charCount !== 1 ? 's' : ''}
		</span>
	</div>
	<textarea
		bind:this={textarea}
		id="regex-input"
		data-testid="regex-input"
		value={appState.regex}
		oninput={handleInput}
		placeholder="Enter a regex pattern..."
		class="panel w-full resize-none rounded-lg border p-2 font-mono text-sm"
		style="background: var(--color-surface); border-color: {hasErrors ? 'var(--color-danger)' : 'var(--color-border)'}; color: var(--color-text);"
		rows={1}
		spellcheck={false}
		aria-label="Regular expression input"
		aria-invalid={hasErrors}
	></textarea>
	{#if hasErrors}
		<div class="mt-1 flex items-center gap-1.5 text-xs" style="color: var(--color-danger);">
			<svg class="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<circle cx="12" cy="12" r="10" />
				<path d="M12 8v4m0 4h.01" stroke-linecap="round" />
			</svg>
			<span>
				{#if firstError.position !== undefined}
					<span class="font-mono">col {firstError.position}:</span>
				{/if}
				{firstError.message}
				{#if appState.ast.errors.length > 1}
					<span style="color: var(--color-text-muted);"> (+{appState.ast.errors.length - 1} more)</span>
				{/if}
			</span>
		</div>
	{/if}
</div>