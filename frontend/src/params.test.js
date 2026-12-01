import { describe, expect, it } from 'vitest';
import { isHandleParam } from './params.js';

describe('handle param matcher', () => {
	it.each([
		'@abc',
		'@planetcheck',
		'@a1c',
		'@user_name',
		'@user-name',
		'@0startsWithDigit',
		'@twentycharacters123' // 19 chars after @ — inside the 3-20 window
	])('accepts %s', (param) => {
		expect(isHandleParam(param)).toBe(true);
	});

	it.each([
		['@ab', 'too short (2 chars)'],
		['@a', 'too short (1 char)'],
		['@', 'no handle at all'],
		['@abcdefghijklmnopqrstu', 'too long (21 chars)'],
		['abc', 'missing the leading @'],
		['@-abc', 'leading dash'],
		['@_abc', 'leading underscore'],
		['@ab cd', 'contains a space'],
		['@ab.cd', 'contains a dot'],
		['profile', 'plain route segment'],
		['', 'empty string']
	])('rejects %s (%s)', (param) => {
		expect(isHandleParam(param)).toBe(false);
	});
});
