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
	import { appState } from '$lib/stores.svelte';
	import { decodeState, encodeState } from '$lib/sharing/url';

	let showLibrary = $state(false);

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
</script>

<div class="flex h-screen flex-col">
	<Header onToggleLibrary={() => (showLibrary = !showLibrary)} />

	<div class="flex min-h-0 flex-1">
		{#if showLibrary}
			<LibrarySidebar
				onSelect={(pattern) => {
					appState.regex = pattern.pattern;
					appState.flags = pattern.flags;
					appState.flavor = pattern.flavor;
					showLibrary = false;
				}}
			/>
		{/if}

		<div class="flex min-w-0 flex-1 flex-col gap-2 p-4">
			<div class="flex flex-wrap gap-2">
				<div class="min-w-0 flex-1">
					<RegexInput />
				</div>
			</div>

			<TestStringInput />
			<BacktrackWarning />

			<div class="flex min-h-0 flex-1 gap-4">
				<div class="flex min-h-0 flex-1 flex-col gap-2">
					<RailroadDiagram />
					<Debugger />
				</div>

				<div class="flex w-80 flex-col gap-2 overflow-y-auto">
					<ExplanationPanel />
					<GroupsTable />
				</div>
			</div>
		</div>
	</div>
</div>
