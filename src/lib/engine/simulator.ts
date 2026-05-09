import type { ASTNode } from '../parser/ast';
import type { DebugStep, SimulationResult, RegexFlags } from './steps';

const DEFAULT_STEP_LIMIT = 10000;

export function simulate(
	ast: ASTNode[],
	input: string,
	flags: RegexFlags,
	stepLimit: number = DEFAULT_STEP_LIMIT
): SimulationResult {
	const engine = new SimEngine(ast, input, flags, stepLimit);
	return engine.run();
}

class SimEngine {
	private ast: ASTNode[];
	private input: string;
	private flags: RegexFlags;
	private stepLimit: number;
	private steps: DebugStep[] = [];
	private captures = new Map<
		number | string,
		{ start: number; end: number; value: string } | null
	>();
	private truncated = false;

	constructor(ast: ASTNode[], input: string, flags: RegexFlags, stepLimit: number) {
		this.ast = ast;
		this.input = input;
		this.flags = flags;
		this.stepLimit = stepLimit;
	}

	run(): SimulationResult {
		for (let startPos = 0; startPos <= this.input.length; startPos++) {
			this.captures = new Map();
			this.initCaptures(this.ast);
			const endPos = this.tryMatchSeq(this.ast, 0, startPos);
			if (endPos !== null) {
				const groups = new Map<number | string, { start: number; end: number; value: string }>();
				for (const [key, val] of this.captures) {
					if (val) groups.set(key, val);
				}
				return {
					matched: true,
					matchSpan: { start: startPos, end: endPos },
					groups,
					steps: this.steps,
					truncated: this.truncated
				};
			}
			if (this.truncated) break;
		}

		return {
			matched: false,
			matchSpan: null,
			groups: new Map(),
			steps: this.steps,
			truncated: this.truncated
		};
	}

	private addStep(
		node: ASTNode,
		strPos: number,
		strEnd: number,
		action: DebugStep['action'],
		description: string
	) {
		if (this.steps.length >= this.stepLimit) {
			this.truncated = true;
			return;
		}
		this.steps.push({
			stepIndex: this.steps.length,
			patternPosition: { start: node.start, end: node.end },
			stringPosition: { start: strPos, end: strEnd },
			action,
			astNodeId: node.id,
			captureState: new Map(this.captures),
			description
		});
	}

	private initCaptures(nodes: ASTNode[]): void {
		for (const node of nodes) {
			if (node.type === 'group') {
				if (node.kind === 'capturing' || node.kind === 'named') {
					const key = node.kind === 'named' && node.name ? node.name : node.number!;
					this.captures.set(key, null);
					if (node.kind === 'named' && node.name && node.number) {
						this.captures.set(node.number, null);
					}
				}
				this.initCaptures(node.children);
			} else if (node.type === 'alternation') {
				for (const alt of node.alternatives) this.initCaptures(alt);
			} else if (node.type === 'quantifier') {
				this.initCaptures([node.child]);
			} else if (node.type === 'lookaround') {
				this.initCaptures(node.children);
			}
		}
	}

	/**
	 * Try to match nodes[nodeIdx..] starting at string position pos.
	 * Returns the end position if successful, null if not.
	 */
	private tryMatchSeq(nodes: ASTNode[], nodeIdx: number, pos: number): number | null {
		if (this.truncated) return null;
		if (nodeIdx >= nodes.length) return pos;

		const node = nodes[nodeIdx];
		const rest = nodes;
		const restIdx = nodeIdx + 1;

		// For quantifiers, we need special handling with continuation
		if (node.type === 'quantifier') {
			if (node.greedy) {
				return this.matchQuantifierGreedy(node, pos, rest, restIdx);
			} else {
				return this.matchQuantifierLazy(node, pos, rest, restIdx);
			}
		}

		// For alternation, try each alternative then continue with rest
		if (node.type === 'alternation') {
			return this.matchAlternation(node, pos, rest, restIdx);
		}

		// For groups, use continuation-based matching so alternation inside
		// the group can backtrack when the rest of the pattern fails
		if (node.type === 'group') {
			return this.matchGroupWithContinuation(node, pos, (endPos) => {
				return this.tryMatchSeq(rest, restIdx, endPos);
			});
		}

		// For other nodes, match the node then continue with rest
		const result = this.matchSingleNode(node, pos);
		if (result === null) return null;
		return this.tryMatchSeq(rest, restIdx, result);
	}

	private matchSingleNode(node: ASTNode, pos: number): number | null {
		if (this.truncated) return null;

		switch (node.type) {
			case 'literal':
				return this.matchLiteral(node, pos);
			case 'dot':
				return this.matchDot(node, pos);
			case 'specialClass':
				return this.matchSpecialClass(node, pos);
			case 'charClass':
				return this.matchCharClass(node, pos);
			case 'anchor':
				return this.matchAnchor(node, pos);
			case 'group':
				return this.matchGroup(node, pos);
			case 'lookaround':
				return this.matchLookaround(node, pos);
			case 'backreference':
				return this.matchBackreference(node, pos);
			case 'unicodeProperty':
				return this.matchUnicodeProperty(node, pos);
			default:
				return null;
		}
	}

	private matchLiteral(node: ASTNode & { type: 'literal' }, pos: number): number | null {
		if (pos >= this.input.length) {
			this.addStep(node, pos, pos, 'fail', `No more characters to match '${node.char}'`);
			return null;
		}
		const inputChar = this.input[pos];
		const matches = this.flags.ignoreCase
			? inputChar.toLowerCase() === node.char.toLowerCase()
			: inputChar === node.char;

		if (matches) {
			this.addStep(node, pos, pos + 1, 'match', `Matched '${node.char}' at position ${pos}`);
			return pos + 1;
		}
		this.addStep(node, pos, pos, 'fail', `'${inputChar}' does not match '${node.char}'`);
		return null;
	}

	private matchDot(node: ASTNode, pos: number): number | null {
		if (pos >= this.input.length) {
			this.addStep(node, pos, pos, 'fail', 'No more characters for dot');
			return null;
		}
		const ch = this.input[pos];
		if (!this.flags.dotAll && ch === '\n') {
			this.addStep(node, pos, pos, 'fail', 'Dot does not match newline');
			return null;
		}
		this.addStep(node, pos, pos + 1, 'match', `Dot matched '${ch}' at position ${pos}`);
		return pos + 1;
	}

	private matchSpecialClass(node: ASTNode & { type: 'specialClass' }, pos: number): number | null {
		if (pos >= this.input.length) {
			this.addStep(node, pos, pos, 'fail', `No more characters for \\${node.name}`);
			return null;
		}
		const ch = this.input[pos];
		const matches = this.testSpecialClass(node.name, ch);
		if (matches) {
			this.addStep(
				node,
				pos,
				pos + 1,
				'match',
				`\\${node.name} matched '${ch}' at position ${pos}`
			);
			return pos + 1;
		}
		this.addStep(node, pos, pos, 'fail', `'${ch}' does not match \\${node.name}`);
		return null;
	}

	private testSpecialClass(name: string, ch: string): boolean {
		switch (name) {
			case 'd':
				return /\d/.test(ch);
			case 'D':
				return !/\d/.test(ch);
			case 'w':
				return /\w/.test(ch);
			case 'W':
				return !/\w/.test(ch);
			case 's':
				return /\s/.test(ch);
			case 'S':
				return !/\s/.test(ch);
			default:
				return false;
		}
	}

	private matchCharClass(node: ASTNode & { type: 'charClass' }, pos: number): number | null {
		if (pos >= this.input.length) {
			this.addStep(node, pos, pos, 'fail', 'No more characters for character class');
			return null;
		}
		const ch = this.input[pos];
		let inClass = false;

		for (const member of node.members) {
			if (member.type === 'literal') {
				if (this.charEquals(ch, member.char)) {
					inClass = true;
					break;
				}
			} else if (member.type === 'range') {
				if (this.charInRange(ch, member.from, member.to)) {
					inClass = true;
					break;
				}
			} else if (member.type === 'class') {
				if (this.testSpecialClass(member.name.replace('\\', ''), ch)) {
					inClass = true;
					break;
				}
			}
		}

		const matches = node.negated ? !inClass : inClass;
		if (matches) {
			this.addStep(node, pos, pos + 1, 'match', `Character class matched '${ch}'`);
			return pos + 1;
		}
		this.addStep(node, pos, pos, 'fail', `'${ch}' not in character class`);
		return null;
	}

	private charEquals(a: string, b: string): boolean {
		if (this.flags.ignoreCase) return a.toLowerCase() === b.toLowerCase();
		return a === b;
	}

	private charInRange(ch: string, from: string, to: string): boolean {
		if (this.flags.ignoreCase) {
			const lc = ch.toLowerCase();
			const uc = ch.toUpperCase();
			return (lc >= from.toLowerCase() && lc <= to.toLowerCase()) ||
				(uc >= from.toUpperCase() && uc <= to.toUpperCase());
		}
		return ch >= from && ch <= to;
	}

	private matchAnchor(node: ASTNode & { type: 'anchor' }, pos: number): number | null {
		let matches = false;
		switch (node.kind) {
			case 'start':
				matches = this.flags.multiline ? pos === 0 || this.input[pos - 1] === '\n' : pos === 0;
				break;
			case 'end':
				matches = this.flags.multiline
					? pos === this.input.length || this.input[pos] === '\n'
					: pos === this.input.length;
				break;
			case 'wordBoundary':
				matches = this.isWordBoundary(pos);
				break;
			case 'nonWordBoundary':
				matches = !this.isWordBoundary(pos);
				break;
		}

		if (matches) {
			this.addStep(node, pos, pos, 'anchor-check', `Anchor ${node.raw} passed at position ${pos}`);
			return pos;
		}
		this.addStep(node, pos, pos, 'fail', `Anchor ${node.raw} failed at position ${pos}`);
		return null;
	}

	private isWordBoundary(pos: number): boolean {
		const before = pos > 0 ? /\w/.test(this.input[pos - 1]) : false;
		const after = pos < this.input.length ? /\w/.test(this.input[pos]) : false;
		return before !== after;
	}

	private matchGroup(node: ASTNode & { type: 'group' }, pos: number): number | null {
		const result = this.tryMatchSeq(node.children, 0, pos);
		if (result !== null) {
			if (node.kind === 'capturing' || node.kind === 'named') {
				const key = node.kind === 'named' && node.name ? node.name : node.number!;
				const captureValue = {
					start: pos,
					end: result,
					value: this.input.slice(pos, result)
				};
				this.captures.set(key, captureValue);
				if (node.kind === 'named' && node.name && node.number) {
					this.captures.set(node.number, captureValue);
				}
			}
			return result;
		}
		return null;
	}

	private matchAlternation(
		node: ASTNode & { type: 'alternation' },
		pos: number,
		rest: ASTNode[],
		restIdx: number
	): number | null {
		for (let i = 0; i < node.alternatives.length; i++) {
			this.addStep(
				node,
				pos,
				pos,
				'branch',
				`Trying alternative ${i + 1} of ${node.alternatives.length}`
			);
			// Try this alternative followed by the rest
			const altResult = this.tryMatchSeq(node.alternatives[i], 0, pos);
			if (altResult !== null) {
				const restResult = this.tryMatchSeq(rest, restIdx, altResult);
				if (restResult !== null) return restResult;
			}
			if (this.truncated) return null;
			if (i < node.alternatives.length - 1) {
				this.addStep(node, pos, pos, 'backtrack', `Alternative ${i + 1} failed, trying next`);
			}
		}
		return null;
	}

	private matchQuantifierGreedy(
		node: ASTNode & { type: 'quantifier' },
		pos: number,
		rest: ASTNode[],
		restIdx: number
	): number | null {
		return this.matchQuantifierGreedyRec(node, pos, 0, rest, restIdx);
	}

	private matchQuantifierGreedyRec(
		node: ASTNode & { type: 'quantifier' },
		pos: number,
		count: number,
		rest: ASTNode[],
		restIdx: number
	): number | null {
		if (this.truncated) return null;
		const maxIter = node.max !== null ? node.max : 1000;

		// If we haven't hit max, try to match one more (greedy: match more first)
		if (count < maxIter) {
			const savedCaptures = new Map(this.captures);

			// Build a continuation that is: "match one more of child, then recurse"
			// For groups, we need to try matching the child with the quantifier continuation
			const childResult = this.matchChildWithContinuation(
				node,
				node.child,
				pos,
				count,
				rest,
				restIdx
			);
			if (childResult !== null) return childResult;

			// Child with continuation failed — restore captures
			this.captures = savedCaptures;
		}

		// Try accepting current count
		if (count >= node.min) {
			const restResult = this.tryMatchSeq(rest, restIdx, pos);
			if (restResult !== null) return restResult;
		}

		return null;
	}

	/**
	 * Match a single child of a quantifier, then continue with more quantifier
	 * iterations or the rest of the pattern. This enables proper backtracking
	 * within groups under quantifiers.
	 */
	private matchChildWithContinuation(
		quantNode: ASTNode & { type: 'quantifier' },
		child: ASTNode,
		pos: number,
		count: number,
		rest: ASTNode[],
		restIdx: number
	): number | null {
		if (this.truncated) return null;

		if (child.type === 'group') {
			return this.matchGroupWithContinuation(child, pos, (endPos) => {
				if (endPos === pos) {
					// Zero-width match: count it but stop recurring to prevent infinite loop
					if (count + 1 >= quantNode.min) {
						return this.tryMatchSeq(rest, restIdx, pos);
					}
					return null;
				}
				return this.matchQuantifierGreedyRec(quantNode, endPos, count + 1, rest, restIdx);
			});
		}

		// For non-group children, just match and recurse
		const childResult = this.matchSingleNode(child, pos);
		if (childResult !== null && childResult !== pos) {
			const result = this.matchQuantifierGreedyRec(
				quantNode,
				childResult,
				count + 1,
				rest,
				restIdx
			);
			if (result !== null) return result;
			// Backtrack
			if (count + 1 >= quantNode.min) {
				this.addStep(
					quantNode,
					pos,
					pos,
					'backtrack',
					`Backtracking quantifier from ${count + 1} to ${count} matches`
				);
			}
		}
		return null;
	}

	/**
	 * Match a group's children, then call the continuation with the end position.
	 * If continuation fails, backtrack within the group's internal quantifiers.
	 */
	private matchGroupWithContinuation(
		node: ASTNode & { type: 'group' },
		pos: number,
		continuation: (endPos: number) => number | null
	): number | null {
		const result = this.matchSeqWithContinuation(node.children, 0, pos, (endPos) => {
			// Save capture, then call continuation
			if (node.kind === 'capturing' || node.kind === 'named') {
				const key = node.kind === 'named' && node.name ? node.name : node.number!;
				const captureValue = {
					start: pos,
					end: endPos,
					value: this.input.slice(pos, endPos)
				};
				this.captures.set(key, captureValue);
				if (node.kind === 'named' && node.name && node.number) {
					this.captures.set(node.number, captureValue);
				}
			}
			return continuation(endPos);
		});
		return result;
	}

	/**
	 * Match nodes[nodeIdx..] at pos, then call continuation with the end position.
	 * Supports backtracking through quantifiers within the sequence.
	 */
	private matchSeqWithContinuation(
		nodes: ASTNode[],
		nodeIdx: number,
		pos: number,
		continuation: (endPos: number) => number | null
	): number | null {
		if (this.truncated) return null;
		if (nodeIdx >= nodes.length) return continuation(pos);

		const node = nodes[nodeIdx];

		if (node.type === 'quantifier') {
			if (node.greedy) {
				return this.matchQuantifierGreedyWithCont(node, pos, 0, nodes, nodeIdx + 1, continuation);
			} else {
				return this.matchQuantifierLazyWithCont(node, pos, 0, nodes, nodeIdx + 1, continuation);
			}
		}

		if (node.type === 'alternation') {
			for (let i = 0; i < node.alternatives.length; i++) {
				if (this.truncated) return null;
				this.addStep(
					node,
					pos,
					pos,
					'branch',
					`Trying alternative ${i + 1} of ${node.alternatives.length}`
				);
				const altResult = this.matchSeqWithContinuation(node.alternatives[i], 0, pos, (altEnd) => {
					return this.matchSeqWithContinuation(nodes, nodeIdx + 1, altEnd, continuation);
				});
				if (altResult !== null) return altResult;
				if (i < node.alternatives.length - 1) {
					this.addStep(node, pos, pos, 'backtrack', `Alternative ${i + 1} failed, trying next`);
				}
			}
			return null;
		}

		if (node.type === 'group') {
			return this.matchGroupWithContinuation(node, pos, (endPos) => {
				return this.matchSeqWithContinuation(nodes, nodeIdx + 1, endPos, continuation);
			});
		}

		const result = this.matchSingleNode(node, pos);
		if (result === null) return null;
		return this.matchSeqWithContinuation(nodes, nodeIdx + 1, result, continuation);
	}

	private matchQuantifierGreedyWithCont(
		node: ASTNode & { type: 'quantifier' },
		pos: number,
		count: number,
		seqNodes: ASTNode[],
		seqIdx: number,
		outerCont: (endPos: number) => number | null
	): number | null {
		if (this.truncated) return null;
		const maxIter = node.max !== null ? node.max : 1000;

		if (count < maxIter) {
			const savedCaptures = new Map(this.captures);

			if (node.child.type === 'group') {
				const result = this.matchGroupWithContinuation(node.child, pos, (endPos) => {
					if (endPos === pos) {
						if (count + 1 >= node.min) {
							return this.matchSeqWithContinuation(seqNodes, seqIdx, pos, outerCont);
						}
						return null;
					}
					return this.matchQuantifierGreedyWithCont(
						node, endPos, count + 1, seqNodes, seqIdx, outerCont
					);
				});
				if (result !== null) return result;
				this.captures = savedCaptures;
			} else {
				const childResult = this.matchSingleNode(node.child, pos);
				if (childResult !== null && childResult !== pos) {
					const result = this.matchQuantifierGreedyWithCont(
						node, childResult, count + 1, seqNodes, seqIdx, outerCont
					);
					if (result !== null) return result;
					this.captures = savedCaptures;
					if (count + 1 >= node.min) {
						this.addStep(
							node, pos, pos, 'backtrack',
							`Backtracking quantifier from ${count + 1} to ${count} matches`
						);
					}
				} else {
					this.captures = savedCaptures;
				}
			}
		}

		if (count >= node.min) {
			return this.matchSeqWithContinuation(seqNodes, seqIdx, pos, outerCont);
		}

		return null;
	}

	private matchQuantifierLazyWithCont(
		node: ASTNode & { type: 'quantifier' },
		pos: number,
		count: number,
		seqNodes: ASTNode[],
		seqIdx: number,
		outerCont: (endPos: number) => number | null
	): number | null {
		if (this.truncated) return null;
		const maxIter = node.max !== null ? node.max : 1000;

		if (count >= node.min) {
			const result = this.matchSeqWithContinuation(seqNodes, seqIdx, pos, outerCont);
			if (result !== null) return result;
		}

		if (count < maxIter) {
			if (node.child.type === 'group') {
				return this.matchGroupWithContinuation(node.child, pos, (endPos) => {
					if (endPos === pos) return null;
					return this.matchQuantifierLazyWithCont(
						node, endPos, count + 1, seqNodes, seqIdx, outerCont
					);
				});
			}
			const childResult = this.matchSingleNode(node.child, pos);
			if (childResult !== null && childResult !== pos) {
				return this.matchQuantifierLazyWithCont(
					node, childResult, count + 1, seqNodes, seqIdx, outerCont
				);
			}
		}

		return null;
	}

	private matchQuantifierLazy(
		node: ASTNode & { type: 'quantifier' },
		pos: number,
		rest: ASTNode[],
		restIdx: number
	): number | null {
		return this.matchQuantifierLazyRec(node, pos, 0, rest, restIdx);
	}

	private matchQuantifierLazyRec(
		node: ASTNode & { type: 'quantifier' },
		pos: number,
		count: number,
		rest: ASTNode[],
		restIdx: number
	): number | null {
		if (this.truncated) return null;
		const maxIter = node.max !== null ? node.max : 1000;

		if (count >= node.min) {
			const restResult = this.tryMatchSeq(rest, restIdx, pos);
			if (restResult !== null) return restResult;
		}

		if (count < maxIter) {
			if (node.child.type === 'group') {
				return this.matchGroupWithContinuation(node.child, pos, (endPos) => {
					if (endPos === pos) return null;
					return this.matchQuantifierLazyRec(node, endPos, count + 1, rest, restIdx);
				});
			}
			const result = this.matchSingleNode(node.child, pos);
			if (result === null || result === pos) return null;
			return this.matchQuantifierLazyRec(node, result, count + 1, rest, restIdx);
		}

		return null;
	}

	private matchLookaround(node: ASTNode & { type: 'lookaround' }, pos: number): number | null {
		this.addStep(
			node,
			pos,
			pos,
			'lookaround-enter',
			`Entering ${node.positive ? 'positive' : 'negative'} ${node.direction === 'ahead' ? 'lookahead' : 'lookbehind'}`
		);

		if (node.direction === 'ahead') {
			const result = this.tryMatchSeq(node.children, 0, pos);
			const passed = node.positive ? result !== null : result === null;
			this.addStep(node, pos, pos, 'lookaround-exit', `Lookaround ${passed ? 'passed' : 'failed'}`);
			return passed ? pos : null;
		} else {
			for (let lookPos = 0; lookPos <= pos; lookPos++) {
				const result = this.tryMatchSeq(node.children, 0, lookPos);
				if (result === pos) {
					const passed = node.positive;
					this.addStep(
						node,
						pos,
						pos,
						'lookaround-exit',
						`Lookbehind ${passed ? 'passed' : 'failed'}`
					);
					return passed ? pos : null;
				}
			}
			const passed = !node.positive;
			this.addStep(node, pos, pos, 'lookaround-exit', `Lookbehind ${passed ? 'passed' : 'failed'}`);
			return passed ? pos : null;
		}
	}

	private matchBackreference(
		node: ASTNode & { type: 'backreference' },
		pos: number
	): number | null {
		const capture = this.captures.get(node.ref);
		if (!this.captures.has(node.ref)) {
			this.addStep(node, pos, pos, 'fail', `Backreference \\${node.ref} has no captured value`);
			return null;
		}
		if (capture === null) {
			this.addStep(node, pos, pos, 'match', `Backreference \\${node.ref} — group not participated, matches empty`);
			return pos;
		}
		const expected = capture!.value;
		const actual = this.input.slice(pos, pos + expected.length);
		const matches = this.flags.ignoreCase
			? actual.toLowerCase() === expected.toLowerCase()
			: actual === expected;
		if (matches) {
			this.addStep(
				node,
				pos,
				pos + expected.length,
				'match',
				`Backreference \\${node.ref} matched '${expected}'`
			);
			return pos + expected.length;
		}
		this.addStep(node, pos, pos, 'fail', `Backreference \\${node.ref} failed`);
		return null;
	}

	private matchUnicodeProperty(
		node: ASTNode & { type: 'unicodeProperty' },
		pos: number
	): number | null {
		if (pos >= this.input.length) {
			this.addStep(node, pos, pos, 'fail', 'No more characters for unicode property');
			return null;
		}
		try {
			const re = new RegExp(`\\p{${node.property}}`, 'u');
			const matches = re.test(this.input[pos]);
			const result = node.negated ? !matches : matches;
			if (result) {
				this.addStep(node, pos, pos + 1, 'match', `Unicode property matched at position ${pos}`);
				return pos + 1;
			}
		} catch {
			// Fall through
		}
		this.addStep(node, pos, pos, 'fail', `Unicode property failed at position ${pos}`);
		return null;
	}
}
