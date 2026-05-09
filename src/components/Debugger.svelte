<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	let playInterval: ReturnType<typeof setInterval> | null = null;
	let playSpeed = $state(200);

	function stepForward() {
		if (!appState.simulation) return;
		if (appState.currentStepIndex < appState.simulation.steps.length - 1) {
			appState.currentStepIndex++;
		}
	}

	function stepBack() {
		if (appState.currentStepIndex > 0) {
			appState.currentStepIndex--;
		}
	}

	function play() {
		if (appState.isPlaying) {
			pause();
			return;
		}
		appState.isPlaying = true;
		playInterval = setInterval(() => {
			if (
				!appState.simulation ||
				appState.currentStepIndex >= appState.simulation.steps.length - 1
			) {
				pause();
				return;
			}
			appState.currentStepIndex++;
		}, playSpeed);
	}

	function pause() {
		appState.isPlaying = false;
		if (playInterval) {
			clearInterval(playInterval);
			playInterval = null;
		}
	}

	function reset() {
		pause();
		appState.currentStepIndex = 0;
	}

	$effect(() => {
		return () => {
			if (playInterval) clearInterval(playInterval);
		};
	});
</script>

{#if appState.simulation && appState.simulation.steps.length > 0}
	<div
		class="flex items-center gap-2 rounded border p-2"
		style="border-color: var(--color-border); background: var(--color-surface);"
	>
		<button
			data-testid="step-back"
			onclick={stepBack}
			disabled={appState.currentStepIndex === 0}
			class="rounded px-2 py-1 text-sm disabled:opacity-40"
			style="background: var(--color-border);"
			aria-label="Step backward"
		>
			&#9664;
		</button>
		<button
			data-testid="play-button"
			onclick={play}
			class="rounded px-2 py-1 text-sm"
			style="background: var(--color-primary); color: white;"
			aria-label={appState.isPlaying ? 'Pause' : 'Play'}
		>
			{appState.isPlaying ? '&#9646;&#9646;' : '&#9654;'}
		</button>
		<button
			data-testid="step-forward"
			onclick={stepForward}
			disabled={!appState.simulation ||
				appState.currentStepIndex >= appState.simulation.steps.length - 1}
			class="rounded px-2 py-1 text-sm disabled:opacity-40"
			style="background: var(--color-border);"
			aria-label="Step forward"
		>
			&#9654;
		</button>
		<button
			onclick={reset}
			class="rounded px-2 py-1 text-sm"
			style="background: var(--color-border);"
			aria-label="Reset"
		>
			&#8634;
		</button>

		<span data-testid="step-counter" class="mx-2 text-sm" style="color: var(--color-text-muted);">
			Step {appState.currentStepIndex + 1} / {appState.simulation.steps.length}
		</span>

		{#if appState.currentStep}
			<span class="text-sm" style="color: var(--color-text);">
				{appState.currentStep.description}
			</span>
		{/if}

		<div class="flex-1"></div>

		<span
			data-testid="debugger-status"
			class="text-xs"
			style="color: {appState.simulation.matched ? 'var(--color-success)' : 'var(--color-danger)'};"
		>
			{appState.simulation.matched ? 'Match found' : 'No match'}
			{appState.simulation.truncated ? ' (truncated)' : ''}
		</span>
	</div>
{/if}
