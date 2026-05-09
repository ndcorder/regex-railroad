export type Language = 'javascript' | 'python' | 'java' | 'go' | 'rust' | 'csharp' | 'php';

export function escapeForLanguage(regex: string, flags: string, language: Language): string {
	switch (language) {
		case 'javascript':
			return `/${regex}/${flags}`;

		case 'python':
			if (!regex.includes("'")) return `r'${regex}'`;
			if (!regex.includes('"')) return `r"${regex}"`;
			return `r'''${regex}'''`;

		case 'java':
			return '"' + regex.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';

		case 'go':
			if (!regex.includes('`')) return '`' + regex + '`';
			return '"' + regex.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';

		case 'rust': {
			let hashes = 0;
			const hashRegex = /"(#+)/g;
			let m;
			while ((m = hashRegex.exec(regex)) !== null) {
				hashes = Math.max(hashes, m[1].length + 1);
			}
			if (!regex.includes('"') && hashes === 0) {
				return `r"${regex}"`;
			}
			const h = '#'.repeat(hashes || 1);
			return `r${h}"${regex}"${h}`;
		}

		case 'csharp':
			return '@"' + regex.replace(/"/g, '""') + '"';

		case 'php':
			return "'/" + regex.replace(/'/g, "\\'") + '/' + flags + "'";

		default:
			return regex;
	}
}
