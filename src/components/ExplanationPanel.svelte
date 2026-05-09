<script lang="ts">
	import { appState } from '$lib/stores.svelte';
	import { getGroupColor } from '$lib/utils/colors';
</script>

<div
	data-testid="explanation-panel"
	class="panel rounded-lg border p-3 shadow-sm"
	style="border-color: var(--color-border); background: var(--color-surface);"
>
	<h3 class="mb-2 text-sm font-semibold" style="color: var(--color-text);">Explanation</h3>
	{#if appState.explanation.length === 0}
		<div class="flex flex-col items-center justify-center py-6 text-center">
			<svg class="mb-2 h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="var(--color-text-muted)" stroke-width="1.5" opacity="0.5">
				<path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
			<p class="text-xs" style="color: var(--color-text-muted);">
				Enter a regex to see its explanation
			</p>
		</div>
	{:else}
		<div class="space-y-1">
			{#each appState.explanation as entry (entry.astNodeId)}
				<div
					class="flex gap-2 text-xs"
					style="padding-left: {entry.depth * 16}px;"
					data-ast-id={entry.astNodeId}
				>
					{#if entry.groupInfo}
						<span
							class="inline-block h-3 w-3 rounded-sm"
							style="background: {getGroupColor(
								entry.groupInfo.number - 1
							)}; flex-shrink: 0; margin-top: 2px;"
						></span>
					{/if}
					<div>
						{#if entry.fragment}
							<code class="rounded px-1" style="background: var(--color-border);">
								{entry.fragment}
							</code>
						{/if}
						<span style="color: var(--color-text-muted);">{entry.description}</span>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>