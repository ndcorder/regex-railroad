<script lang="ts">
	import { patterns, type RegexPattern } from '$lib/library/patterns';

	let { onSelect }: { onSelect: (pattern: RegexPattern) => void } = $props();

	let search = $state('');

	let filtered = $derived.by(() => {
		if (!search.trim()) return patterns;
		const q = search.toLowerCase();
		return patterns.filter(
			(p) =>
				p.name.toLowerCase().includes(q) ||
				p.description.toLowerCase().includes(q) ||
				p.pattern.toLowerCase().includes(q) ||
				p.category.toLowerCase().includes(q)
		);
	});

	let categories = $derived([...new Set(filtered.map((p) => p.category))]);
</script>

<aside
	class="panel w-72 overflow-y-auto border-r p-3 shadow-sm"
	style="border-color: var(--color-border); background: var(--color-surface);"
>
	<h2 class="mb-3 text-sm font-semibold" style="color: var(--color-text);">Pattern Library</h2>

	<div class="relative mb-3">
		<svg
			class="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
			fill="none"
			viewBox="0 0 24 24"
			stroke="var(--color-text-muted)"
			stroke-width="2"
		>
			<circle cx="11" cy="11" r="8" />
			<path d="m21 21-4.35-4.35" stroke-linecap="round" />
		</svg>
		<input
			type="text"
			placeholder="Search patterns..."
			bind:value={search}
			class="w-full rounded-lg border py-1.5 pl-8 pr-2 text-xs"
			style="background: var(--color-bg); border-color: var(--color-border); color: var(--color-text);"
			aria-label="Search patterns"
		/>
	</div>

	{#if filtered.length === 0}
		<div class="py-6 text-center">
			<p class="text-xs" style="color: var(--color-text-muted);">No patterns match "{search}"</p>
		</div>
	{:else}
		{#each categories as category (category)}
			<div class="mb-3">
				<h3 class="mb-1 text-xs font-medium" style="color: var(--color-text-muted);">{category}</h3>
				{#each filtered.filter((p) => p.category === category) as pattern (pattern.id)}
					<button
						class="mb-1 w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors"
						style="background: var(--color-bg); border: 1px solid var(--color-border);"
						onclick={() => onSelect(pattern)}
					>
						<div class="font-medium" style="color: var(--color-text);">{pattern.name}</div>
						<div class="mt-0.5 truncate font-mono text-[10px]" style="color: var(--color-text-muted);">
							{pattern.pattern}
						</div>
					</button>
				{/each}
			</div>
		{/each}
	{/if}
</aside>