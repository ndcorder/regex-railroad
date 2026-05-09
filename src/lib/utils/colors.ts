const GROUP_PALETTE = [
	'#3b82f6',
	'#ef4444',
	'#22c55e',
	'#f59e0b',
	'#8b5cf6',
	'#ec4899',
	'#14b8a6',
	'#f97316',
	'#06b6d4',
	'#84cc16',
	'#6366f1',
	'#e11d48'
];

export function getGroupColor(index: number): string {
	return GROUP_PALETTE[index % GROUP_PALETTE.length];
}

export function getGroupColorWithAlpha(index: number, alpha: number): string {
	const hex = GROUP_PALETTE[index % GROUP_PALETTE.length];
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
