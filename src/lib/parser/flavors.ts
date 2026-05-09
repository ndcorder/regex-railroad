export type Flavor = 'js' | 'python' | 'pcre';

export interface FlavorConfig {
	namedGroupSyntax: string[];
	namedBackreferenceSyntax: string[];
	possessiveQuantifiers: boolean;
	atomicGroups: boolean;
	unicodeProperties: boolean;
	inlineFlags: boolean;
}

const jsConfig: FlavorConfig = {
	namedGroupSyntax: ['(?<'],
	namedBackreferenceSyntax: ['\\k<'],
	possessiveQuantifiers: false,
	atomicGroups: false,
	unicodeProperties: true,
	inlineFlags: false
};

const pythonConfig: FlavorConfig = {
	namedGroupSyntax: ['(?P<'],
	namedBackreferenceSyntax: ['(?P='],
	possessiveQuantifiers: false,
	atomicGroups: false,
	unicodeProperties: false,
	inlineFlags: true
};

const pcreConfig: FlavorConfig = {
	namedGroupSyntax: ['(?<', "(?'", '(?P<'],
	namedBackreferenceSyntax: ['\\k<', "\\k'", '(?P='],
	possessiveQuantifiers: true,
	atomicGroups: true,
	unicodeProperties: true,
	inlineFlags: true
};

export function getFlavorConfig(flavor: Flavor): FlavorConfig {
	switch (flavor) {
		case 'js':
			return jsConfig;
		case 'python':
			return pythonConfig;
		case 'pcre':
			return pcreConfig;
	}
}
