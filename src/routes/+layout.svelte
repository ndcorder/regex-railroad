<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { appState } from '$lib/stores.svelte';

	let { children } = $props();

	onMount(() => {
		const saved = localStorage.getItem('theme');
		if (saved === 'dark' || (saved === null && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
			appState.darkMode = true;
			document.documentElement.classList.add('dark');
		} else {
			appState.darkMode = false;
			document.documentElement.classList.remove('dark');
		}
	});
</script>

<svelte:head>
	<title>Regex Railroad</title>
</svelte:head>

{@render children()}