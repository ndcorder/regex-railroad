<script lang="ts">
	import FlavorSelector from './FlavorSelector.svelte';
	import FlagToggles from './FlagToggles.svelte';
	import CopyButton from './CopyButton.svelte';
	import ShareButton from './ShareButton.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	let { onToggleLibrary }: { onToggleLibrary: () => void } = $props();
</script>

<header
	class="flex items-center gap-4 border-b px-4 py-2"
	style="border-color: var(--color-border); background: var(--color-surface);"
>
	<div class="flex items-center gap-2">
		<svg viewBox="0 0 32 32" class="h-6 w-6">
			<rect width="32" height="32" rx="4" fill="#3b82f6" />
			<path
				d="M4 16h4m20 0h-4M8 16c0-4 4-8 8-8s8 4 8 8-4 8-8 8"
				stroke="white"
				stroke-width="2.5"
				fill="none"
				stroke-linecap="round"
			/>
			<circle cx="16" cy="16" r="3" fill="white" />
		</svg>
		<h1 class="text-lg font-bold">Regex Railroad</h1>
	</div>

	<button
		onclick={onToggleLibrary}
		class="rounded px-3 py-1 text-sm hover:opacity-80"
		style="background: var(--color-primary); color: white;"
	>
		Library
	</button>

	<div class="flex-1"></div>

	<FlavorSelector />
	<FlagToggles />
	<CopyButton />
	<ShareButton />
	<ThemeToggle />
</header>
