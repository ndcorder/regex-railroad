<script lang="ts">
	import { appState } from '$lib/stores.svelte';
	import { getGroupColor } from '$lib/utils/colors';
</script>

{#if appState.simulation?.matched && appState.simulation.groups.size > 0}
	<div
		class="panel rounded-lg border p-3 shadow-sm"
		style="border-color: var(--color-border); background: var(--color-surface);"
	>
		<h3 class="mb-2 text-sm font-semibold" style="color: var(--color-text);">Groups</h3>
		<table class="w-full text-xs">
			<thead>
				<tr style="color: var(--color-text-muted);">
					<th class="pr-2 text-left">#</th>
					<th class="pr-2 text-left">Name</th>
					<th class="pr-2 text-left">Value</th>
					<th class="text-left">Span</th>
				</tr>
			</thead>
			<tbody>
				{#each [...appState.simulation.groups.entries()] as [key, val] (key)}
					<tr>
						<td class="pr-2">
							<span
								class="inline-block h-2 w-2 rounded-full"
								style="background: {getGroupColor(typeof key === 'number' ? key - 1 : 0)};"
							></span>
							{key}
						</td>
						<td class="pr-2" style="color: var(--color-text-muted);">
							{typeof key === 'string' ? key : ''}
						</td>
						<td class="pr-2 font-mono">{val.value}</td>
						<td style="color: var(--color-text-muted);">{val.start}-{val.end}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}