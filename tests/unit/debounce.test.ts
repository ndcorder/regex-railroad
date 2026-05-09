import { describe, test, expect, vi } from 'vitest';
import { debounce } from '../../src/lib/utils/debounce';

describe('Debounce', () => {
	test('calls function after delay', async () => {
		vi.useFakeTimers();
		const fn = vi.fn();
		const debounced = debounce(fn, 100);
		debounced();
		expect(fn).not.toHaveBeenCalled();
		vi.advanceTimersByTime(100);
		expect(fn).toHaveBeenCalledTimes(1);
		vi.useRealTimers();
	});

	test('resets timer on subsequent calls', () => {
		vi.useFakeTimers();
		const fn = vi.fn();
		const debounced = debounce(fn, 100);
		debounced();
		vi.advanceTimersByTime(50);
		debounced();
		vi.advanceTimersByTime(50);
		expect(fn).not.toHaveBeenCalled();
		vi.advanceTimersByTime(50);
		expect(fn).toHaveBeenCalledTimes(1);
		vi.useRealTimers();
	});

	test('only fires once for rapid calls', () => {
		vi.useFakeTimers();
		const fn = vi.fn();
		const debounced = debounce(fn, 100);
		for (let i = 0; i < 10; i++) {
			debounced();
		}
		vi.advanceTimersByTime(100);
		expect(fn).toHaveBeenCalledTimes(1);
		vi.useRealTimers();
	});

	test('fires separately for spaced calls', () => {
		vi.useFakeTimers();
		const fn = vi.fn();
		const debounced = debounce(fn, 50);
		debounced();
		vi.advanceTimersByTime(60);
		expect(fn).toHaveBeenCalledTimes(1);
		debounced();
		vi.advanceTimersByTime(60);
		expect(fn).toHaveBeenCalledTimes(2);
		vi.useRealTimers();
	});
});
