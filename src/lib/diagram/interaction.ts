export interface ViewState {
	panX: number;
	panY: number;
	zoom: number;
}

export function createViewState(): ViewState {
	return { panX: 0, panY: 0, zoom: 1 };
}

export function applyZoom(state: ViewState, delta: number, cx: number, cy: number): ViewState {
	const factor = delta > 0 ? 0.9 : 1.1;
	const newZoom = Math.max(0.25, Math.min(4, state.zoom * factor));
	return {
		panX: cx - (cx - state.panX) * (newZoom / state.zoom),
		panY: cy - (cy - state.panY) * (newZoom / state.zoom),
		zoom: newZoom
	};
}

export function applyPan(state: ViewState, dx: number, dy: number): ViewState {
	return {
		...state,
		panX: state.panX + dx,
		panY: state.panY + dy
	};
}

export function getTransform(state: ViewState): string {
	return `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
}
