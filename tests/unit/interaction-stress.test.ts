import { describe, test, expect } from 'vitest';
import { createViewState, applyZoom, applyPan, getTransform } from '../../src/lib/diagram/interaction';

describe('Interaction - Stress', () => {
	describe('Rapid Sequential Zooms', () => {
		test('100 zoom-ins clamp at max', () => {
			let s = createViewState();
			for (let i = 0; i < 100; i++) s = applyZoom(s, -1, 0, 0);
			expect(s.zoom).toBeCloseTo(4);
			expect(s.zoom).toBeLessThanOrEqual(4);
		});
		test('100 zoom-outs clamp at min', () => {
			let s = createViewState();
			for (let i = 0; i < 100; i++) s = applyZoom(s, 1, 0, 0);
			expect(s.zoom).toBeCloseTo(0.25);
			expect(s.zoom).toBeGreaterThanOrEqual(0.25);
		});
		test('5 zoom-ins then 5 zoom-outs at center stays near 1', () => {
			let s = createViewState();
			for (let i = 0; i < 5; i++) s = applyZoom(s, -1, 0, 0);
			for (let i = 0; i < 5; i++) s = applyZoom(s, 1, 0, 0);
			expect(s.zoom).toBeCloseTo(1.1 ** 5 * 0.9 ** 5, 5);
		});
		test('alternating zoom in/out 100 times stays in bounds', () => {
			let s = createViewState();
			for (let i = 0; i < 100; i++) s = applyZoom(s, i % 2 === 0 ? -1 : 1, 0, 0);
			expect(s.zoom).toBeGreaterThanOrEqual(0.25);
			expect(s.zoom).toBeLessThanOrEqual(4);
		});
		test('100 zooms at offset cursor keeps zoom in bounds', () => {
			let s = createViewState();
			for (let i = 0; i < 100; i++) s = applyZoom(s, -1, 500, 500);
			expect(s.zoom).toBeLessThanOrEqual(4);
			expect(s.zoom).toBeGreaterThanOrEqual(0.25);
		});
	});

	describe('Zoom + Pan Interleaved', () => {
		test('alternating zoom and pan 50 times', () => {
			let s = createViewState();
			for (let i = 0; i < 50; i++) {
				s = applyZoom(s, -1, 100, 100);
				s = applyPan(s, 5, -3);
			}
			expect(s.zoom).toBeLessThanOrEqual(4);
			expect(typeof s.panX).toBe('number');
			expect(typeof s.panY).toBe('number');
			expect(isFinite(s.panX)).toBe(true);
			expect(isFinite(s.panY)).toBe(true);
		});
		test('zoom in, pan, zoom out, pan back', () => {
			let s = createViewState();
			s = applyZoom(s, -1, 0, 0);
			s = applyPan(s, 100, 200);
			s = applyZoom(s, 1, 0, 0);
			s = applyPan(s, -100, -200);
			expect(isFinite(s.panX)).toBe(true);
			expect(isFinite(s.panY)).toBe(true);
		});
		test('100 pans in circle', () => {
			let s = createViewState();
			for (let i = 0; i < 25; i++) s = applyPan(s, 10, 0);
			for (let i = 0; i < 25; i++) s = applyPan(s, 0, 10);
			for (let i = 0; i < 25; i++) s = applyPan(s, -10, 0);
			for (let i = 0; i < 25; i++) s = applyPan(s, 0, -10);
			expect(s.panX).toBeCloseTo(0);
			expect(s.panY).toBeCloseTo(0);
		});
	});

	describe('Extreme Cursor Positions', () => {
		test('negative cursor position', () => {
			const s = applyZoom(createViewState(), -1, -500, -500);
			expect(isFinite(s.panX)).toBe(true);
			expect(isFinite(s.panY)).toBe(true);
			expect(s.zoom).toBeCloseTo(1.1);
		});
		test('very large cursor position', () => {
			const s = applyZoom(createViewState(), -1, 1e6, 1e6);
			expect(isFinite(s.panX)).toBe(true);
			expect(isFinite(s.panY)).toBe(true);
		});
		test('cursor at zero', () => {
			const s = applyZoom(createViewState(), -1, 0, 0);
			expect(s.panX).toBeCloseTo(0);
			expect(s.panY).toBeCloseTo(0);
		});
		test('asymmetric cursor position', () => {
			const s = applyZoom(createViewState(), -1, 1e6, -1e6);
			expect(isFinite(s.panX)).toBe(true);
			expect(isFinite(s.panY)).toBe(true);
			expect(Math.sign(s.panX)).not.toBe(Math.sign(s.panY));
		});
	});

	describe('Floating Point Precision', () => {
		test('pan with very small values', () => {
			let s = createViewState();
			for (let i = 0; i < 1000; i++) s = applyPan(s, 0.001, 0.001);
			expect(s.panX).toBeCloseTo(1, 1);
			expect(s.panY).toBeCloseTo(1, 1);
		});
		test('pan with very large values', () => {
			const s = applyPan(createViewState(), 1e15, 1e15);
			expect(isFinite(s.panX)).toBe(true);
			expect(s.panX).toBe(1e15);
		});
		test('zoom preserves finite values after many operations', () => {
			let s = createViewState();
			for (let i = 0; i < 200; i++) {
				s = applyZoom(s, i % 3 === 0 ? -1 : 1, Math.sin(i) * 500, Math.cos(i) * 500);
			}
			expect(isFinite(s.panX)).toBe(true);
			expect(isFinite(s.panY)).toBe(true);
			expect(isFinite(s.zoom)).toBe(true);
		});
	});

	describe('Transform with Extreme Values', () => {
		test('very small zoom', () => {
			const t = getTransform({ panX: 0, panY: 0, zoom: 0.25 });
			expect(t).toContain('0.25');
		});
		test('very large zoom', () => {
			const t = getTransform({ panX: 0, panY: 0, zoom: 4 });
			expect(t).toContain('4');
		});
		test('very large pan', () => {
			const t = getTransform({ panX: 1e10, panY: -1e10, zoom: 1 });
			expect(t).toContain('10000000000');
			expect(t).toContain('-10000000000');
		});
		test('very small fractional pan', () => {
			const t = getTransform({ panX: 0.000001, panY: 0.000001, zoom: 1 });
			expect(t).toContain('0.000001');
		});
		test('negative zero pan', () => {
			const t = getTransform({ panX: -0, panY: -0, zoom: 1 });
			expect(t).toContain('translate');
			expect(t).toContain('scale');
		});
	});

	describe('Zoom Invariant: Always [0.25, 4]', () => {
		test('random zoom sequence 1', () => {
			let s = createViewState();
			const deltas = [1, -1, -1, 1, -1, -1, -1, 1, 1, -1, -1, -1, -1, -1, -1, 1, 1, 1, -1, -1];
			for (const d of deltas) {
				s = applyZoom(s, d, 250, 250);
				expect(s.zoom).toBeGreaterThanOrEqual(0.25);
				expect(s.zoom).toBeLessThanOrEqual(4);
			}
		});
		test('rapid zoom-in from minimum', () => {
			let s = { panX: 0, panY: 0, zoom: 0.25 };
			for (let i = 0; i < 50; i++) {
				s = applyZoom(s, -1, 0, 0);
				expect(s.zoom).toBeGreaterThanOrEqual(0.25);
				expect(s.zoom).toBeLessThanOrEqual(4);
			}
		});
		test('rapid zoom-out from maximum', () => {
			let s = { panX: 0, panY: 0, zoom: 4 };
			for (let i = 0; i < 50; i++) {
				s = applyZoom(s, 1, 0, 0);
				expect(s.zoom).toBeGreaterThanOrEqual(0.25);
				expect(s.zoom).toBeLessThanOrEqual(4);
			}
		});
		test('zoom with varying cursor maintains bounds', () => {
			let s = createViewState();
			for (let i = 0; i < 100; i++) {
				s = applyZoom(s, -1, i * 10, i * 5);
				expect(s.zoom).toBeGreaterThanOrEqual(0.25);
				expect(s.zoom).toBeLessThanOrEqual(4);
			}
		});
	});
});
