import { describe, test, expect } from 'vitest';
import {
	createViewState,
	applyZoom,
	applyPan,
	getTransform
} from '../../src/lib/diagram/interaction';

describe('Interaction', () => {
	test('createViewState returns default state', () => {
		const state = createViewState();
		expect(state.panX).toBe(0);
		expect(state.panY).toBe(0);
		expect(state.zoom).toBe(1);
	});

	test('applyPan shifts position', () => {
		const state = createViewState();
		const panned = applyPan(state, 10, 20);
		expect(panned.panX).toBe(10);
		expect(panned.panY).toBe(20);
		expect(panned.zoom).toBe(1);
	});

	test('applyPan accumulates', () => {
		let state = createViewState();
		state = applyPan(state, 10, 10);
		state = applyPan(state, 5, 5);
		expect(state.panX).toBe(15);
		expect(state.panY).toBe(15);
	});

	test('applyZoom with positive delta zooms out', () => {
		const state = createViewState();
		const zoomed = applyZoom(state, 100, 0, 0);
		expect(zoomed.zoom).toBeLessThan(1);
	});

	test('applyZoom with negative delta zooms in', () => {
		const state = createViewState();
		const zoomed = applyZoom(state, -100, 0, 0);
		expect(zoomed.zoom).toBeGreaterThan(1);
	});

	test('zoom clamps to minimum 0.25', () => {
		let state = createViewState();
		for (let i = 0; i < 50; i++) {
			state = applyZoom(state, 100, 0, 0);
		}
		expect(state.zoom).toBeGreaterThanOrEqual(0.25);
	});

	test('zoom clamps to maximum 4', () => {
		let state = createViewState();
		for (let i = 0; i < 50; i++) {
			state = applyZoom(state, -100, 0, 0);
		}
		expect(state.zoom).toBeLessThanOrEqual(4);
	});

	test('getTransform returns valid CSS transform', () => {
		const state = createViewState();
		const transform = getTransform(state);
		expect(transform).toContain('translate');
		expect(transform).toContain('scale');
	});

	test('getTransform reflects pan values', () => {
		const state = applyPan(createViewState(), 42, 99);
		const transform = getTransform(state);
		expect(transform).toContain('42');
		expect(transform).toContain('99');
	});

	test('getTransform reflects zoom value', () => {
		const state = { panX: 0, panY: 0, zoom: 2.5 };
		const transform = getTransform(state);
		expect(transform).toContain('2.5');
	});

	test('zoom preserves point under cursor', () => {
		const state = createViewState();
		const cx = 100;
		const cy = 100;
		const zoomed = applyZoom(state, -100, cx, cy);
		// At zoom center, the transform should keep that point stable
		// The formula is: cx - (cx - panX) * (newZoom / oldZoom)
		// For panX=0, panY=0: newPanX = cx - cx * (newZoom/1) = cx * (1 - newZoom)
		expect(zoomed.panX).toBeCloseTo(cx * (1 - zoomed.zoom), 5);
	});
});
