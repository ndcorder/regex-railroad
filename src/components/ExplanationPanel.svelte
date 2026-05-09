<script lang="ts">
	import { appState } from '$lib/stores.svelte';
	import { getGroupColor } from '$lib/utils/colors';
</script>

<div
	data-testid="explanation-panel"
	class="rounded border p-3"
	style="border-color: var(--color-border); background: var(--color-surface);"
>
	<h3 class="mb-2 text-sm font-semibold" style="color: var(--color-text);">Explanation</h3>
	{#if appState.explanation.length === 0}
		<p class="text-xs" style="color: var(--color-text-muted);">
			Enter a regex to see its explanation
		</p>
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
							<code class="rounded px-1" style="background: var(--color-border);"
								>{entry.fragment}</code
							>
						{/if}
						<span style="color: var(--color-text-muted);">{entry.description}</span>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
