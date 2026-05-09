<script lang="ts">
	import { appState } from '$lib/stores.svelte';
</script>

{#if appState.backtrackAnalysis.level !== 'safe'}
	<div
		data-testid="backtrack-warning"
		class="rounded border p-2 text-sm"
		style="
			border-color: {appState.backtrackAnalysis.level === 'danger'
			? 'var(--color-danger)'
			: 'var(--color-warning)'};
			background: {appState.backtrackAnalysis.level === 'danger'
			? 'rgba(239,68,68,0.1)'
			: 'rgba(245,158,11,0.1)'};
			color: {appState.backtrackAnalysis.level === 'danger'
			? 'var(--color-danger)'
			: 'var(--color-warning)'};
		"
		role="alert"
	>
		<strong>
			{appState.backtrackAnalysis.level === 'danger'
				? 'Catastrophic Backtracking Risk'
				: 'Backtracking Warning'}
		</strong>
		<ul class="mt-1 list-inside list-disc text-xs">
			{#each appState.backtrackAnalysis.issues as issue (issue.astNodeId)}
				<li>{issue.description}</li>
			{/each}
		</ul>
	</div>
{/if}
