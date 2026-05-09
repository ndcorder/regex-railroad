<script lang="ts">
	import FlavorSelector from './FlavorSelector.svelte';
	import FlagToggles from './FlagToggles.svelte';
	import CopyButton from './CopyButton.svelte';
	import ShareButton from './ShareButton.svelte';
	import ExportButton from './ExportButton.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import KeyboardShortcuts from './KeyboardShortcuts.svelte';

	interface Props {
		onToggleLibrary: () => void;
		toast?: (msg: string) => void;
	}
	let { onToggleLibrary, toast }: Props = $props();
</script>

<header
	class="flex flex-wrap items-center gap-3 border-b px-4 py-2.5 shadow-sm"
	style="border-color: var(--color-border); background: linear-gradient(to right, var(--color-surface), var(--color-bg)); transition: background 0.2s ease, border-color 0.2s ease;"
>
	<div class="flex items-center gap-2.5">
		<svg viewBox="0 0 32 32" class="h-7 w-7">
			<rect width="32" height="32" rx="6" fill="var(--color-primary)" />
			<path
				d="M4 16h4m20 0h-4M8 16c0-4 4-8 8-8s8 4 8 8-4 8-8 8"
				stroke="white"
				stroke-width="2.5"
				fill="none"
				stroke-linecap="round"
			/>
			<circle cx="16" cy="16" r="3" fill="white" />
		</svg>
		<h1 class="text-lg font-bold" style="color: var(--color-text);">Regex Railroad</h1>
	</div>

	<button
		onclick={onToggleLibrary}
		class="rounded-lg px-3 py-1.5 text-sm font-medium shadow-sm"
		style="background: var(--color-primary); color: white;"
		aria-label="Toggle pattern library"
	>
		<span class="flex items-center gap-1.5">
			<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
			Library
		</span>
	</button>

	<div class="flex-1"></div>

	<div class="flex flex-wrap items-center gap-2">
		<FlavorSelector />
		<FlagToggles />
		<div class="mx-1 hidden h-5 w-px sm:block" style="background: var(--color-border);"></div>
		<CopyButton {toast} />
		<ShareButton {toast} />
		<ExportButton {toast} />
		<div class="mx-1 hidden h-5 w-px sm:block" style="background: var(--color-border);"></div>
		<ThemeToggle />
		<KeyboardShortcuts />
	</div>
</header>