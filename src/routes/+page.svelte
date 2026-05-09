<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '../components/Header.svelte';
	import RegexInput from '../components/RegexInput.svelte';
	import TestStringInput from '../components/TestStringInput.svelte';
	import RailroadDiagram from '../components/RailroadDiagram.svelte';
	import Debugger from '../components/Debugger.svelte';
	import ExplanationPanel from '../components/ExplanationPanel.svelte';
	import GroupsTable from '../components/GroupsTable.svelte';
	import BacktrackWarning from '../components/BacktrackWarning.svelte';
	import LibrarySidebar from '../components/LibrarySidebar.svelte';
	import Toast from '../components/Toast.svelte';
	import { appState } from '$lib/stores.svelte';
	import { decodeState, encodeState } from '$lib/sharing/url';

	let showLibrary = $state(false);
	let toastRef: Toast;

	function showToast(msg: string) {
		toastRef?.show(msg);
	}

	onMount(() => {
		const hash = window.location.hash;
		if (hash) {
			const decoded = decodeState(hash);
			if (decoded) {
				appState.regex = decoded.regex;
				appState.testString = decoded.testString;
				appState.flavor = decoded.flavor;
				appState.flags = decoded.flags;
			}
		}
	});

	$effect(() => {
		const hash = encodeState({
			regex: appState.regex,
			testString: appState.testString,
			flavor: appState.flavor,
			flags: appState.flags
		});
		if (typeof window !== 'undefined') {
			history.replaceState(null, '', hash);
		}
	});

	function handleGlobalKeydown(e: KeyboardEvent) {
		const active = document.activeElement;
		const isInput = active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement;

		if (e.key === 'Escape') {
			showLibrary = false;
			return;
		}

		if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
			e.preventDefault();
			const input = document.getElementById('regex-input');
			if (input) input.focus();
			return;
		}

		if (isInput) return;

		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			if (appState.currentStepIndex > 0) appState.currentStepIndex--;
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			if (appState.simulation && appState.currentStepIndex < appState.simulation.steps.length - 1) {
				appState.currentStepIndex++;
			}
		} else if (e.key === ' ') {
			e.preventDefault();
			appState.isPlaying = !appState.isPlaying;
		}
	}
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<div class="flex h-screen flex-col">
	<Header onToggleLibrary={() => (showLibrary = !showLibrary)} toast={showToast} />

	<div class="flex min-h-0 flex-1">
		{#if showLibrary}
			<!-- Mobile overlay -->
			<div class="fixed inset-0 z-30 bg-black/40 lg:hidden" onclick={() => (showLibrary = false)} role="presentation"></div>
			<div class="fixed inset-y-0 left-0 z-30 lg:relative lg:z-auto">
				<LibrarySidebar
					onSelect={(pattern) => {
						appState.regex = pattern.pattern;
						appState.flags = pattern.flags;
						appState.flavor = pattern.flavor;
						showLibrary = false;
					}}
				/>
			</div>
		{/if}

		<div class="flex min-w-0 flex-1 flex-col gap-2 p-4">
			<div class="flex flex-wrap gap-2">
				<div class="min-w-0 flex-1">
					<RegexInput />
				</div>
			</div>

			<TestStringInput />
			<BacktrackWarning />

			<div class="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
				<div class="flex min-h-0 flex-1 flex-col gap-2">
					<RailroadDiagram />
					<Debugger />
				</div>

				<div class="flex w-full flex-col gap-2 overflow-y-auto lg:w-80">
					<ExplanationPanel />
					<GroupsTable />
				</div>
			</div>
		</div>
	</div>
</div>

<Toast bind:this={toastRef} />