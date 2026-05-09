import { describe, test, expect } from 'vitest';
import { createViewState, applyZoom, applyPan, getTransform } from '../../src/lib/diagram/interaction';

describe('Interaction - Extended', () => {
	describe('View State Creation', () => {
		test('default panX is 0', () => { expect(createViewState().panX).toBe(0); });
		test('default panY is 0', () => { expect(createViewState().panY).toBe(0); });
		test('default zoom is 1', () => { expect(createViewState().zoom).toBe(1); });
		test('returns a new object each time', () => { expect(createViewState()).not.toBe(createViewState()); });
		test('modifying returned state does not affect new states', () => {
			const a = createViewState(); a.panX = 999;
			expect(createViewState().panX).toBe(0);
		});
	});

	describe('Pan Operations', () => {
		test('pan positive x', () => { expect(applyPan(createViewState(), 50, 0).panX).toBe(50); });
		test('pan negative x', () => { expect(applyPan(createViewState(), -30, 0).panX).toBe(-30); });
		test('pan positive y', () => { expect(applyPan(createViewState(), 0, 75).panY).toBe(75); });
		test('pan negative y', () => { expect(applyPan(createViewState(), 0, -40).panY).toBe(-40); });
		test('pan accumulates over multiple calls', () => {
			let s = createViewState();
			s = applyPan(s, 10, 20); s = applyPan(s, 5, -10); s = applyPan(s, -3, 8);
			expect(s.panX).toBe(12); expect(s.panY).toBe(18);
		});
		test('large pan values', () => {
			const r = applyPan(createViewState(), 100000, 200000);
			expect(r.panX).toBe(100000); expect(r.panY).toBe(200000);
		});
		test('small fractional pan values', () => {
			const r = applyPan(createViewState(), 0.001, 0.002);
			expect(r.panX).toBeCloseTo(0.001); expect(r.panY).toBeCloseTo(0.002);
		});
		test('pan does not affect zoom', () => { expect(applyPan(createViewState(), 100, 200).zoom).toBe(1); });
		test('zero pan is identity', () => {
			const r = applyPan(createViewState(), 0, 0);
			expect(r.panX).toBe(0); expect(r.panY).toBe(0); expect(r.zoom).toBe(1);
		});
		test('pan does not mutate original state', () => {
			const s = createViewState(); applyPan(s, 50, 50);
			expect(s.panX).toBe(0); expect(s.panY).toBe(0);
		});
	});

	describe('Zoom Operations', () => {
		test('positive delta zooms out (factor 0.9)', () => { expect(applyZoom(createViewState(), 1, 0, 0).zoom).toBeCloseTo(0.9); });
		test('negative delta zooms in (factor 1.1)', () => { expect(applyZoom(createViewState(), -1, 0, 0).zoom).toBeCloseTo(1.1); });
		test('zoom clamps at minimum 0.25', () => {
			let s = createViewState(); for (let i = 0; i < 100; i++) s = applyZoom(s, 1, 0, 0);
			expect(s.zoom).toBeCloseTo(0.25);
		});
		test('zoom clamps at maximum 4', () => {
			let s = createViewState(); for (let i = 0; i < 100; i++) s = applyZoom(s, -1, 0, 0);
			expect(s.zoom).toBeCloseTo(4);
		});
		test('zoom at center does not change pan', () => {
			const r = applyZoom(createViewState(), -1, 0, 0);
			expect(r.panX).toBeCloseTo(0); expect(r.panY).toBeCloseTo(0);
		});
		test('zoom preserves point under cursor', () => {
			const z = applyZoom(createViewState(), -1, 100, 200);
			expect(z.panX).toBeCloseTo(100 * (1 - z.zoom), 5);
			expect(z.panY).toBeCloseTo(200 * (1 - z.zoom), 5);
		});
		test('multiple sequential zoom-ins increase zoom', () => {
			let s = createViewState(); s = applyZoom(s, -1, 0, 0); s = applyZoom(s, -1, 0, 0); s = applyZoom(s, -1, 0, 0);
			expect(s.zoom).toBeCloseTo(1.1 * 1.1 * 1.1);
		});
		test('multiple sequential zoom-outs decrease zoom', () => {
			let s = createViewState(); s = applyZoom(s, 1, 0, 0); s = applyZoom(s, 1, 0, 0); s = applyZoom(s, 1, 0, 0);
			expect(s.zoom).toBeCloseTo(0.9 * 0.9 * 0.9);
		});
		test('zoom at edge position adjusts pan correctly', () => {
			const z = applyZoom(createViewState(), -1, 500, 300);
			expect(z.panX).toBeCloseTo(500 * (1 - 1.1)); expect(z.panY).toBeCloseTo(300 * (1 - 1.1));
		});
		test('zoom with non-zero pan', () => {
			const s = { panX: 50, panY: 50, zoom: 2 };
			const z = applyZoom(s, -1, 100, 100);
			expect(z.zoom).toBeCloseTo(2.2);
			expect(z.panX).toBeCloseTo(100 - (100 - 50) * (2.2 / 2));
		});
		test('very large positive delta still only applies factor 0.9', () => { expect(applyZoom(createViewState(), 9999, 0, 0).zoom).toBeCloseTo(0.9); });
		test('very large negative delta still only applies factor 1.1', () => { expect(applyZoom(createViewState(), -9999, 0, 0).zoom).toBeCloseTo(1.1); });
		test('zoom does not mutate original state', () => {
			const s = createViewState(); applyZoom(s, -1, 100, 100);
			expect(s.zoom).toBe(1); expect(s.panX).toBe(0);
		});
		test('zoom at min clamp does not change state further', () => {
			const s = { panX: 10, panY: 20, zoom: 0.25 };
			const r = applyZoom(s, 1, 0, 0);
			expect(r.zoom).toBeCloseTo(0.25); expect(r.panX).toBeCloseTo(10);
		});
		test('zoom at max clamp does not change state further', () => {
			const s = { panX: 10, panY: 20, zoom: 4 };
			const r = applyZoom(s, -1, 0, 0);
			expect(r.zoom).toBeCloseTo(4); expect(r.panX).toBeCloseTo(10);
		});
	});

	describe('Transform String', () => {
		test('default state produces translate(0px, 0px) scale(1)', () => { expect(getTransform(createViewState())).toBe('translate(0px, 0px) scale(1)'); });
		test('pan values appear in transform', () => {
			const t = getTransform(applyPan(createViewState(), 42, 99));
			expect(t).toContain('42'); expect(t).toContain('99');
		});
		test('zoom value appears in transform', () => { expect(getTransform({ panX: 0, panY: 0, zoom: 2.5 })).toContain('2.5'); });
		test('combined pan and zoom', () => { expect(getTransform({ panX: 10, panY: 20, zoom: 1.5 })).toBe('translate(10px, 20px) scale(1.5)'); });
		test('negative pan values', () => { expect(getTransform({ panX: -50, panY: -100, zoom: 1 })).toBe('translate(-50px, -100px) scale(1)'); });
		test('decimal pan values', () => {
			const t = getTransform({ panX: 10.5, panY: 20.3, zoom: 1 });
			expect(t).toContain('10.5'); expect(t).toContain('20.3');
		});
		test('decimal zoom value', () => { expect(getTransform({ panX: 0, panY: 0, zoom: 0.75 })).toContain('0.75'); });
		test('transform has translate before scale', () => {
			const t = getTransform({ panX: 1, panY: 2, zoom: 3 });
			expect(t.indexOf('translate')).toBeLessThan(t.indexOf('scale'));
		});
		test('transform uses px units', () => { expect(getTransform({ panX: 10, panY: 20, zoom: 1 })).toMatch(/translate\(.*px,.*px\)/); });
		test('very large values render correctly', () => { expect(getTransform({ panX: 99999, panY: 88888, zoom: 3.999 })).toBe('translate(99999px, 88888px) scale(3.999)'); });
	});

	describe('Combined Pan + Zoom Sequences', () => {
		test('pan then zoom changes both', () => {
			let s = applyPan(createViewState(), 50, 100);
			s = applyZoom(s, -1, 0, 0);
			expect(s.zoom).toBeCloseTo(1.1);
		});
		test('zoom then pan preserves zoom', () => {
			let s = applyZoom(createViewState(), -1, 0, 0);
			s = applyPan(s, 50, 100);
			expect(s.zoom).toBeCloseTo(1.1); expect(s.panX).toBeCloseTo(50); expect(s.panY).toBeCloseTo(100);
		});
		test('zoom in then zoom out returns near original', () => {
			let s = createViewState(); s = applyZoom(s, -1, 100, 100); s = applyZoom(s, 1, 100, 100);
			expect(s.zoom).toBeCloseTo(1 * 1.1 * 0.9);
		});
		test('multiple pan+zoom produces valid transform', () => {
			let s = createViewState();
			s = applyPan(s, 10, 20); s = applyZoom(s, -1, 50, 50); s = applyPan(s, -5, 15); s = applyZoom(s, 1, 25, 25);
			expect(getTransform(s)).toMatch(/translate\(.+px, .+px\) scale\(.+\)/);
		});
		test('20 consecutive zoom-ins stay at max', () => {
			let s = { panX: 0, panY: 0, zoom: 3.5 };
			for (let i = 0; i < 20; i++) s = applyZoom(s, -1, 0, 0);
			expect(s.zoom).toBeLessThanOrEqual(4);
		});
		test('20 consecutive zoom-outs stay at min', () => {
			let s = { panX: 0, panY: 0, zoom: 0.3 };
			for (let i = 0; i < 20; i++) s = applyZoom(s, 1, 0, 0);
			expect(s.zoom).toBeGreaterThanOrEqual(0.25);
		});
		test('pan in all four quadrants', () => {
			expect(applyPan(createViewState(), 10, 10).panX).toBeGreaterThan(0);
			expect(applyPan(createViewState(), -10, 10).panX).toBeLessThan(0);
			expect(applyPan(createViewState(), -10, -10).panY).toBeLessThan(0);
			expect(applyPan(createViewState(), 10, -10).panY).toBeLessThan(0);
		});
		test('zoom factor is always 0.9 or 1.1 regardless of delta magnitude', () => {
			expect(applyZoom(createViewState(), -0.001, 0, 0).zoom).toBeCloseTo(applyZoom(createViewState(), -99999, 0, 0).zoom);
		});
		test('symmetric zoom at center', () => {
			const z = applyZoom(createViewState(), -1, 200, 200);
			expect(z.panX).toBeCloseTo(z.panY);
		});
		test('zoom at (0,0) always keeps pan at (0,0)', () => {
			let s = createViewState(); for (let i = 0; i < 10; i++) s = applyZoom(s, -1, 0, 0);
			expect(s.panX).toBeCloseTo(0); expect(s.panY).toBeCloseTo(0);
		});
		test('transform after many operations', () => {
			let s = createViewState();
			for (let i = 0; i < 5; i++) { s = applyPan(s, 10, -5); s = applyZoom(s, -1, 100, 100); }
			expect(getTransform(s)).toContain('translate'); expect(s.zoom).toBeGreaterThan(1);
		});
	});

	describe('Zoom Precision', () => {
		test('zoom factor 0.9 applied exactly', () => { expect(applyZoom({ panX: 0, panY: 0, zoom: 1 }, 1, 0, 0).zoom).toBe(0.9); });
		test('zoom factor 1.1 applied exactly', () => { expect(applyZoom({ panX: 0, panY: 0, zoom: 1 }, -1, 0, 0).zoom).toBeCloseTo(1.1); });
		test('zoom from 2.0 with factor 0.9 gives 1.8', () => { expect(applyZoom({ panX: 0, panY: 0, zoom: 2 }, 1, 0, 0).zoom).toBeCloseTo(1.8); });
		test('zoom from 2.0 with factor 1.1 gives 2.2', () => { expect(applyZoom({ panX: 0, panY: 0, zoom: 2 }, -1, 0, 0).zoom).toBeCloseTo(2.2); });
		test('zoom near max boundary clamps to 4', () => { expect(applyZoom({ panX: 0, panY: 0, zoom: 3.7 }, -1, 0, 0).zoom).toBeCloseTo(4); });
		test('zoom near min boundary clamps to 0.25', () => { expect(applyZoom({ panX: 0, panY: 0, zoom: 0.27 }, 1, 0, 0).zoom).toBeCloseTo(0.25); });
	});
});
