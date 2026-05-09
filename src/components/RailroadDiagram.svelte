<script lang="ts">
	import { appState } from '$lib/stores.svelte';
	import { computeLayout } from '$lib/diagram/layout';
	import { renderToSVG } from '$lib/diagram/render';
	import { lightTheme, darkTheme } from '$lib/diagram/themes';
	import { createViewState, applyZoom, applyPan, getTransform } from '$lib/diagram/interaction';

	let viewState = $state(createViewState());
	let isDragging = $state(false);
	let lastMouse = $state({ x: 0, y: 0 });

	let svgHtml = $derived.by(() => {
		if (appState.ast.nodes.length === 0) return '';
		const layout = computeLayout(appState.ast.nodes);
		const theme = appState.darkMode ? darkTheme : lightTheme;
		return renderToSVG(layout, theme);
	});

	function handleWheel(e: WheelEvent) {
		e.preventDefault();
		viewState = applyZoom(viewState, e.deltaY, e.offsetX, e.offsetY);
	}

	function handleMouseDown(e: MouseEvent) {
		isDragging = true;
		lastMouse = { x: e.clientX, y: e.clientY };
	}

	function handleMouseMove(e: MouseEvent) {
		if (!isDragging) return;
		const dx = e.clientX - lastMouse.x;
		const dy = e.clientY - lastMouse.y;
		viewState = applyPan(viewState, dx, dy);
		lastMouse = { x: e.clientX, y: e.clientY };
	}

	function handleMouseUp() {
		isDragging = false;
	}
</script>

<div
	class="relative min-h-[200px] flex-1 overflow-hidden rounded border"
	style="border-color: var(--color-border); background: var(--color-surface);"
	role="img"
	aria-label="Railroad diagram"
	onwheel={handleWheel}
	onmousedown={handleMouseDown}
	onmousemove={handleMouseMove}
	onmouseup={handleMouseUp}
	onmouseleave={handleMouseUp}
>
	{#if svgHtml}
		<div
			class="h-full w-full p-4"
			style="transform: {getTransform(viewState)}; transform-origin: 0 0;"
		>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html svgHtml}
		</div>
	{:else}
		<div
			class="flex h-full items-center justify-center text-sm"
			style="color: var(--color-text-muted);"
		>
			Enter a regex pattern to see its railroad diagram
		</div>
	{/if}
</div>
