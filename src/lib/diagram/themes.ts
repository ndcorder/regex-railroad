export interface Theme {
	track: string;
	nodeBackground: string;
	nodeBorder: string;
	nodeText: string;
	containerBorder: string;
	containerFill: string;
	activeGlow: string;
	tracePath: string;
	errorHighlight: string;
	groupColors: string[];
}

export const lightTheme: Theme = {
	track: '#64748b',
	nodeBackground: '#f8fafc',
	nodeBorder: '#334155',
	nodeText: '#1e293b',
	containerBorder: '#3b82f6',
	containerFill: 'rgba(59, 130, 246, 0.05)',
	activeGlow: '#fbbf24',
	tracePath: '#22c55e',
	errorHighlight: '#ef4444',
	groupColors: [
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
	]
};

export const darkTheme: Theme = {
	track: '#94a3b8',
	nodeBackground: '#1e293b',
	nodeBorder: '#94a3b8',
	nodeText: '#f1f5f9',
	containerBorder: '#60a5fa',
	containerFill: 'rgba(96, 165, 250, 0.1)',
	activeGlow: '#fbbf24',
	tracePath: '#4ade80',
	errorHighlight: '#f87171',
	groupColors: [
		'#60a5fa',
		'#f87171',
		'#4ade80',
		'#fbbf24',
		'#a78bfa',
		'#f472b6',
		'#2dd4bf',
		'#fb923c',
		'#22d3ee',
		'#a3e635',
		'#818cf8',
		'#fb7185'
	]
};
