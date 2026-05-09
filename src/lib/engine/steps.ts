export interface DebugStep {
	stepIndex: number;
	patternPosition: { start: number; end: number };
	stringPosition: { start: number; end: number };
	action:
		| 'match'
		| 'fail'
		| 'backtrack'
		| 'branch'
		| 'anchor-check'
		| 'lookaround-enter'
		| 'lookaround-exit';
	astNodeId: string;
	captureState: Map<number | string, { start: number; end: number; value: string } | null>;
	description: string;
}

export interface SimulationResult {
	matched: boolean;
	matchSpan: { start: number; end: number } | null;
	groups: Map<number | string, { start: number; end: number; value: string }>;
	steps: DebugStep[];
	truncated: boolean;
}

export interface RegexFlags {
	global?: boolean;
	ignoreCase?: boolean;
	multiline?: boolean;
	dotAll?: boolean;
}

export function parseFlags(flags: string): RegexFlags {
	return {
		global: flags.includes('g'),
		ignoreCase: flags.includes('i'),
		multiline: flags.includes('m'),
		dotAll: flags.includes('s')
	};
}
