<script lang="ts">
	import { appState } from '$lib/stores.svelte';

	let playInterval: ReturnType<typeof setInterval> | null = null;
	let playSpeed = $state(200);

	const speedLabels: Record<number, string> = {
		50: '20x',
		100: '10x',
		200: '5x',
		500: '2x',
		1000: '1x'
	};

	let speedLabel = $derived(speedLabels[playSpeed] ?? `${Math.round(1000 / playSpeed)}x`);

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
		startInterval();
	}

	function startInterval() {
		if (playInterval) clearInterval(playInterval);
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

	function handleSpeedChange(e: Event) {
		playSpeed = Number((e.target as HTMLInputElement).value);
		if (appState.isPlaying) startInterval();
	}

	$effect(() => {
		if (appState.isPlaying && !playInterval) {
			startInterval();
		} else if (!appState.isPlaying && playInterval) {
			clearInterval(playInterval);
			playInterval = null;
		}
	});

	$effect(() => {
		return () => {
			if (playInterval) clearInterval(playInterval);
		};
	});
</script>

{#if appState.simulation && appState.simulation.steps.length > 0}
	<div
		class="panel flex flex-wrap items-center gap-2 rounded-lg border p-2 shadow-sm"
		style="border-color: var(--color-border); background: var(--color-surface);"
	>
		<div class="flex items-center gap-1">
			<button
				data-testid="step-back"
				onclick={stepBack}
				disabled={appState.currentStepIndex === 0}
				class="rounded-lg px-2.5 py-1 text-sm disabled:opacity-40"
				style="background: var(--color-border);"
				aria-label="Step backward"
			>
				&#9664;
			</button>
			<button
				data-testid="play-button"
				onclick={play}
				class="rounded-lg px-3 py-1 text-sm shadow-sm"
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
				class="rounded-lg px-2.5 py-1 text-sm disabled:opacity-40"
				style="background: var(--color-border);"
				aria-label="Step forward"
			>
				&#9654;
			</button>
			<button
				onclick={reset}
				class="rounded-lg px-2.5 py-1 text-sm"
				style="background: var(--color-border);"
				aria-label="Reset"
			>
				&#8634;
			</button>
		</div>

		<span data-testid="step-counter" class="mx-1 text-sm" style="color: var(--color-text-muted);">
			Step {appState.currentStepIndex + 1} / {appState.simulation.steps.length}
		</span>

		{#if appState.currentStep}
			<span class="text-sm" style="color: var(--color-text);">
				{appState.currentStep.description}
			</span>
		{/if}

		<div class="flex-1"></div>

		<div class="flex items-center gap-2">
			<label class="flex items-center gap-1.5 text-xs" style="color: var(--color-text-muted);">
				<svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
					<path d="M13 10V3L4 14h7v7l9-11h-7z" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
				<input
					type="range"
					min="50"
					max="1000"
					step="50"
					value={playSpeed}
					oninput={handleSpeedChange}
					class="h-1 w-16 cursor-pointer accent-blue-500"
					aria-label="Playback speed"
				/>
				<span class="w-7 text-center font-mono text-[10px]">{speedLabel}</span>
			</label>

			<span
				data-testid="debugger-status"
				class="rounded-full px-2 py-0.5 text-xs font-medium"
				style="background: {appState.simulation.matched ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'};
					color: {appState.simulation.matched ? 'var(--color-success)' : 'var(--color-danger)'};"
			>
				{appState.simulation.matched ? 'Match' : 'No match'}
				{appState.simulation.truncated ? ' (truncated)' : ''}
			</span>
		</div>
	</div>
{/if}