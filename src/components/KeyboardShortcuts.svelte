<script lang="ts">
	let open = $state(false);

	const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);
	const mod = isMac ? '⌘' : 'Ctrl';

	const shortcuts = [
		{ keys: ['←', '→'], desc: 'Step backward / forward' },
		{ keys: ['Space'], desc: 'Play / pause debugger' },
		{ keys: [mod, 'Enter'], desc: 'Focus regex input' },
		{ keys: ['Esc'], desc: 'Close panels & dropdowns' }
	];

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) {
			open = false;
			e.stopPropagation();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<button
	onclick={() => (open = !open)}
	class="rounded-lg border px-2 py-1.5 text-sm font-mono transition-colors"
	style="border-color: var(--color-border); background: var(--color-surface); color: var(--color-text-muted);"
	aria-label="Keyboard shortcuts"
	title="Keyboard shortcuts"
>
	?
</button>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-40 flex items-center justify-center bg-black/40"
		onclick={() => (open = false)}
		onkeydown={(e) => e.key === 'Escape' && (open = false)}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="mx-4 w-full max-w-sm rounded-xl border p-5 shadow-xl"
			style="background: var(--color-surface); border-color: var(--color-border);"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
			role="dialog"
			aria-label="Keyboard shortcuts"
			tabindex="-1"
		>
			<div class="mb-4 flex items-center justify-between">
				<h2 class="text-sm font-semibold" style="color: var(--color-text);">Keyboard Shortcuts</h2>
				<button
					onclick={() => (open = false)}
					class="rounded p-1 text-sm"
					style="color: var(--color-text-muted);"
					aria-label="Close"
				>
					✕
				</button>
			</div>
			<div class="space-y-3">
				{#each shortcuts as s}
					<div class="flex items-center justify-between text-sm">
						<span style="color: var(--color-text-muted);">{s.desc}</span>
						<div class="flex gap-1">
							{#each s.keys as key}
								<span class="kbd">{key}</span>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
{/if}