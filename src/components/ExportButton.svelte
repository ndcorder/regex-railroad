<script lang="ts">
	import { appState } from '$lib/stores.svelte';
	import { computeLayout } from '$lib/diagram/layout';
	import { renderToSVG } from '$lib/diagram/render';
	import { lightTheme, darkTheme } from '$lib/diagram/themes';

	interface Props {
		toast?: (msg: string) => void;
	}
	let { toast }: Props = $props();

	function exportSVG() {
		if (appState.ast.nodes.length === 0) return;
		const layout = computeLayout(appState.ast.nodes);
		const theme = appState.darkMode ? darkTheme : lightTheme;
		const svgContent = renderToSVG(layout, theme);

		const blob = new Blob([svgContent], { type: 'image/svg+xml' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `regex-railroad${appState.regex ? '-' + appState.regex.slice(0, 20).replace(/[^a-zA-Z0-9]/g, '_') : ''}.svg`;
		a.click();
		URL.revokeObjectURL(url);
		toast?.('SVG downloaded');
	}
</script>

<button
	onclick={exportSVG}
	disabled={appState.ast.nodes.length === 0}
	class="rounded-lg border px-2.5 py-1.5 text-sm transition-colors disabled:opacity-40"
	style="border-color: var(--color-border); background: var(--color-surface); color: var(--color-text);"
	aria-label="Export SVG"
	title="Download diagram as SVG"
>
	<span class="flex items-center gap-1.5">
		<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
			<path d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a2 2 0 002 2h14a2 2 0 002-2v-3" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
		SVG
	</span>
</button>