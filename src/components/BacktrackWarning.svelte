<script lang="ts">
	import { appState } from '$lib/stores.svelte';
</script>

{#if appState.backtrackAnalysis.level !== 'safe'}
	<div
		data-testid="backtrack-warning"
		class="flex items-start gap-2 rounded-lg border p-2.5 text-sm"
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
		<svg class="mt-0.5 h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
			<path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
		<div>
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
	</div>
{/if}