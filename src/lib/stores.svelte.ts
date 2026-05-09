import { parse } from './parser/parser';
import type { Flavor } from './parser/flavors';
import { explain } from './explain/explainer';
import { analyzeBacktracking } from './engine/backtrack-detect';
import { simulate } from './engine/simulator';
import { parseFlags } from './engine/steps';

class AppStateClass {
	regex = $state('');
	testString = $state('');
	flavor = $state<Flavor>('js');
	flags = $state('g');
	currentStepIndex = $state(0);
	isPlaying = $state(false);
	darkMode = $state(false);

	ast = $derived(parse(this.regex, this.flavor));
	explanation = $derived(explain(this.ast.nodes));
	backtrackAnalysis = $derived(analyzeBacktracking(this.ast.nodes));
	simulation = $derived(
		this.testString ? simulate(this.ast.nodes, this.testString, parseFlags(this.flags)) : null
	);
	currentStep = $derived(this.simulation?.steps[this.currentStepIndex] ?? null);
}

export const appState = new AppStateClass();
