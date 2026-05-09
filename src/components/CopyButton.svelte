<script lang="ts">
	import { appState } from '$lib/stores.svelte';
	import { escapeForLanguage, type Language } from '$lib/copy/escape';

	interface Props {
		toast?: (msg: string) => void;
	}
	let { toast }: Props = $props();

	let showDropdown = $state(false);

	const languages: { id: Language; label: string }[] = [
		{ id: 'javascript', label: 'JavaScript' },
		{ id: 'python', label: 'Python' },
		{ id: 'java', label: 'Java' },
		{ id: 'go', label: 'Go' },
		{ id: 'rust', label: 'Rust' },
		{ id: 'csharp', label: 'C#' },
		{ id: 'php', label: 'PHP' }
	];

	async function copyFor(lang: Language) {
		const escaped = escapeForLanguage(appState.regex, appState.flags, lang);
		await navigator.clipboard.writeText(escaped);
		showDropdown = false;
		toast?.(`Copied as ${lang}`);
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && showDropdown) {
			showDropdown = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="relative">
	<button
		data-testid="copy-button"
		onclick={() => (showDropdown = !showDropdown)}
		class="rounded-lg border px-2.5 py-1.5 text-sm transition-colors"
		style="border-color: var(--color-border); background: var(--color-surface); color: var(--color-text);"
		aria-label="Copy regex"
	>
		Copy
	</button>

	{#if showDropdown}
		<div
			class="absolute right-0 top-full z-10 mt-1 min-w-[140px] overflow-hidden rounded-lg border shadow-lg"
			style="border-color: var(--color-border); background: var(--color-surface);"
		>
			{#each languages as { id, label } (id)}
				<button
					class="block w-full px-4 py-2 text-left text-sm transition-colors"
					style="color: var(--color-text);"
					onmouseenter={(e) => ((e.currentTarget as HTMLElement).style.background = 'var(--color-border)')}
					onmouseleave={(e) => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
					onclick={() => copyFor(id)}
				>
					{label}
				</button>
			{/each}
		</div>
	{/if}
</div>