export interface RegexPattern {
	id: string;
	name: string;
	category: string;
	pattern: string;
	flags: string;
	flavor: 'js' | 'python' | 'pcre';
	description: string;
	examples: { input: string; matches: boolean }[];
}

export const patterns: RegexPattern[] = [
	// Email
	{
		id: 'email-simple',
		name: 'Simple Email',
		category: 'Email',
		pattern: '[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}',
		flags: '',
		flavor: 'js',
		description: 'Matches most common email address formats',
		examples: [
			{ input: 'user@example.com', matches: true },
			{ input: 'not-an-email', matches: false }
		]
	},
	{
		id: 'email-rfc5322',
		name: 'RFC 5322 Email',
		category: 'Email',
		pattern:
			"[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*",
		flags: '',
		flavor: 'js',
		description: 'Matches email addresses per RFC 5322 simplified',
		examples: [{ input: 'test+tag@sub.example.co.uk', matches: true }]
	},

	// URL
	{
		id: 'url-http',
		name: 'HTTP/HTTPS URL',
		category: 'URL',
		pattern: 'https?://[\\w.-]+(?:\\.[a-zA-Z]{2,})(?:/[\\w./-]*)*(?:\\?[\\w=&]*)?',
		flags: '',
		flavor: 'js',
		description: 'Matches HTTP and HTTPS URLs',
		examples: [
			{ input: 'https://example.com/path?q=1', matches: true },
			{ input: 'ftp://files.example.com', matches: false }
		]
	},
	{
		id: 'url-slug',
		name: 'URL Slug',
		category: 'URL',
		pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
		flags: '',
		flavor: 'js',
		description: 'Matches URL-friendly slugs',
		examples: [
			{ input: 'my-blog-post', matches: true },
			{ input: 'Not A Slug', matches: false }
		]
	},

	// IP Address
	{
		id: 'ipv4',
		name: 'IPv4 Address',
		category: 'IP Address',
		pattern:
			'(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)',
		flags: '',
		flavor: 'js',
		description: 'Matches valid IPv4 addresses',
		examples: [
			{ input: '192.168.1.1', matches: true },
			{ input: '256.1.1.1', matches: false }
		]
	},
	{
		id: 'ipv6',
		name: 'IPv6 Address (simplified)',
		category: 'IP Address',
		pattern: '(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}',
		flags: '',
		flavor: 'js',
		description: 'Matches full IPv6 addresses (no shorthand)',
		examples: [{ input: '2001:0db8:85a3:0000:0000:8a2e:0370:7334', matches: true }]
	},

	// Date
	{
		id: 'date-iso',
		name: 'ISO Date (YYYY-MM-DD)',
		category: 'Date',
		pattern: '\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])',
		flags: '',
		flavor: 'js',
		description: 'Matches ISO 8601 date format',
		examples: [
			{ input: '2024-01-15', matches: true },
			{ input: '2024-13-01', matches: false }
		]
	},
	{
		id: 'date-us',
		name: 'US Date (MM/DD/YYYY)',
		category: 'Date',
		pattern: '(?:0[1-9]|1[0-2])/(?:0[1-9]|[12]\\d|3[01])/\\d{4}',
		flags: '',
		flavor: 'js',
		description: 'Matches US date format MM/DD/YYYY',
		examples: [{ input: '01/15/2024', matches: true }]
	},
	{
		id: 'time-24h',
		name: '24-Hour Time',
		category: 'Date',
		pattern: '(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?',
		flags: '',
		flavor: 'js',
		description: 'Matches 24-hour time format HH:MM or HH:MM:SS',
		examples: [{ input: '14:30:00', matches: true }]
	},

	// Phone Number
	{
		id: 'phone-us',
		name: 'US Phone Number',
		category: 'Phone Number',
		pattern: '(?:\\+1[-.\\s]?)?\\(?\\d{3}\\)?[-.\\s]?\\d{3}[-.\\s]?\\d{4}',
		flags: '',
		flavor: 'js',
		description: 'Matches US phone numbers in various formats',
		examples: [
			{ input: '(555) 123-4567', matches: true },
			{ input: '+1-555-123-4567', matches: true }
		]
	},
	{
		id: 'phone-international',
		name: 'International Phone',
		category: 'Phone Number',
		pattern: '\\+\\d{1,3}[-.\\s]?\\d{1,14}(?:[-.\\s]?\\d{1,13})*',
		flags: '',
		flavor: 'js',
		description: 'Matches international phone numbers starting with +',
		examples: [{ input: '+44 20 7946 0958', matches: true }]
	},

	// Numbers
	{
		id: 'integer',
		name: 'Integer',
		category: 'Numbers',
		pattern: '-?\\d+',
		flags: '',
		flavor: 'js',
		description: 'Matches positive and negative integers',
		examples: [
			{ input: '42', matches: true },
			{ input: '-7', matches: true }
		]
	},
	{
		id: 'decimal',
		name: 'Decimal Number',
		category: 'Numbers',
		pattern: '-?\\d+\\.\\d+',
		flags: '',
		flavor: 'js',
		description: 'Matches decimal numbers',
		examples: [{ input: '3.14', matches: true }]
	},
	{
		id: 'hex-color',
		name: 'Hex Color Code',
		category: 'Numbers',
		pattern: '#(?:[0-9a-fA-F]{3}){1,2}',
		flags: '',
		flavor: 'js',
		description: 'Matches 3 or 6 digit hex color codes',
		examples: [
			{ input: '#fff', matches: true },
			{ input: '#1a2b3c', matches: true }
		]
	},

	// Web/HTML
	{
		id: 'html-tag',
		name: 'HTML Tag',
		category: 'Web/HTML',
		pattern: '<([a-zA-Z][a-zA-Z0-9]*)\\b[^>]*>',
		flags: '',
		flavor: 'js',
		description: 'Matches opening HTML tags with attributes',
		examples: [{ input: '<div class="test">', matches: true }]
	},
	{
		id: 'css-hex',
		name: 'CSS Class Selector',
		category: 'Web/HTML',
		pattern: '\\.[a-zA-Z_][a-zA-Z0-9_-]*',
		flags: '',
		flavor: 'js',
		description: 'Matches CSS class selectors',
		examples: [{ input: '.my-class', matches: true }]
	},

	// Security/Passwords
	{
		id: 'password-strong',
		name: 'Strong Password',
		category: 'Security/Passwords',
		pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$',
		flags: '',
		flavor: 'js',
		description: 'Requires lowercase, uppercase, digit, special char, min 8 chars',
		examples: [
			{ input: 'MyP@ss1word', matches: true },
			{ input: 'weak', matches: false }
		]
	},
	{
		id: 'uuid',
		name: 'UUID v4',
		category: 'Security/Passwords',
		pattern: '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}',
		flags: 'i',
		flavor: 'js',
		description: 'Matches UUID version 4 format',
		examples: [{ input: '550e8400-e29b-41d4-a716-446655440000', matches: true }]
	},
	{
		id: 'jwt',
		name: 'JWT Token',
		category: 'Security/Passwords',
		pattern: '[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+',
		flags: '',
		flavor: 'js',
		description: 'Matches JWT token format (header.payload.signature)',
		examples: [
			{ input: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123', matches: true }
		]
	},
	{
		id: 'ssn',
		name: 'US Social Security Number',
		category: 'Numbers',
		pattern: '\\d{3}-\\d{2}-\\d{4}',
		flags: '',
		flavor: 'js',
		description: 'Matches US Social Security Number format XXX-XX-XXXX',
		examples: [
			{ input: '123-45-6789', matches: true },
			{ input: '12-345-6789', matches: false }
		]
	}
];
