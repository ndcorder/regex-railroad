<script lang="ts">
	import { patterns, type RegexPattern } from '$lib/library/patterns';

	let { onSelect }: { onSelect: (pattern: RegexPattern) => void } = $props();

	const categories = [...new Set(patterns.map((p) => p.category))];
</script>

<aside
	class="w-72 overflow-y-auto border-r p-3"
	style="border-color: var(--color-border); background: var(--color-surface);"
>
	<h2 class="mb-3 text-sm font-semibold" style="color: var(--color-text);">Pattern Library</h2>
	{#each categories as category (category)}
		<div class="mb-3">
			<h3 class="mb-1 text-xs font-medium" style="color: var(--color-text-muted);">{category}</h3>
			{#each patterns.filter((p) => p.category === category) as pattern (pattern.id)}
				<button
					class="mb-1 w-full rounded px-2 py-1 text-left text-xs hover:opacity-80"
					style="background: var(--color-border);"
					onclick={() => onSelect(pattern)}
				>
					<div class="font-medium" style="color: var(--color-text);">{pattern.name}</div>
					<div class="truncate font-mono text-[10px]" style="color: var(--color-text-muted);">
						{pattern.pattern}
					</div>
				</button>
			{/each}
		</div>
	{/each}
</aside>
