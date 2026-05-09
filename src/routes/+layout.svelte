<script lang="ts">
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<title>Regex Railroad</title>
</svelte:head>

{@render children()}
