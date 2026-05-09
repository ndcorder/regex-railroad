export interface AppState {
	regex: string;
	testString: string;
	flavor: 'js' | 'python' | 'pcre';
	flags: string;
}

function toBase64Url(str: string): string {
	const b64 = btoa(unescape(encodeURIComponent(str)));
	return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): string {
	let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
	while (b64.length % 4) b64 += '=';
	return decodeURIComponent(escape(atob(b64)));
}

export function encodeState(state: AppState): string {
	const parts: string[] = [];
	parts.push(`r=${toBase64Url(state.regex)}`);
	parts.push(`t=${toBase64Url(state.testString)}`);
	parts.push(`f=${state.flavor}`);
	parts.push(`fl=${state.flags}`);
	return '#' + parts.join('&');
}

export function decodeState(hash: string): AppState | null {
	if (!hash.startsWith('#')) return null;
	const params = new URLSearchParams(hash.slice(1));
	const r = params.get('r');
	const f = params.get('f');

	if (r === null || f === null) return null;
	if (!['js', 'python', 'pcre'].includes(f)) return null;

	try {
		return {
			regex: fromBase64Url(r),
			testString: fromBase64Url(params.get('t') || ''),
			flavor: f as 'js' | 'python' | 'pcre',
			flags: params.get('fl') || ''
		};
	} catch {
		return null;
	}
}
