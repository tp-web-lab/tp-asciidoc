/**
 * Extend attributed native spans with distinct hash delimiters for deep nesting.
 * @param source AsciiDoc containing nested inline spans.
 * @param renderInline Callback for converting a nested AsciiDoc fragment to inline HTML.
 * @returns The prepared source and a function that restores protected fragments in the converted HTML.
 */
export async function prepareNestedSpans(
	source: string,
	renderInline: (source: string) => Promise<string>,
): Promise<{ source: string; restore: (html: string) => string }> {
	let prefix = "TPNESTEDSPAN";
	while (source.includes(prefix)) prefix += "X";
	const literalOutput: [string, string][] = [];
	/** Replace a literal fragment with a unique token before processing nested spans. */
	const literal = (value: string) => {
		const token = `${prefix}CODE${literalOutput.length}END`;
		literalOutput.push([
			token,
			value
				.replaceAll("&", "&amp;")
				.replaceAll("<", "&lt;")
				.replaceAll(">", "&gt;"),
		]);
		return token;
	};
	const protectedParts: string[] = [];
	// Code, passthroughs and comments must remain literal; ordinary example blocks remain parseable.
	let prepared = source.replace(
		/(^[ \t]*(-{4,}|\.{4,}|\+{4,}|\/{4,}|`{3,})[^\n]*\n[\s\S]*?^\s*\2\s*$)|(^[ \t]+[^\n]*$)/gm,
		(value) => {
			const key = `${prefix}LITERAL${protectedParts.length}END`;
			protectedParts.push(value);
			return key;
		},
	);
	prepared = prepared.replace(
		/`([^`\n]*\[[^`\n]*#{3,}[^`\n]*)`/g,
		(_all, body: string) => `\`${literal(body)}\``,
	);
	prepared = prepared.replace(
		/\\(\[[^\]\n]+\](#{3,})([^\n]*?)\2)/g,
		(_all, body: string) => literal(body),
	);
	const replacements: [string, string][] = [];
	const pattern = /(?<!\\)\[([^\]\n]+)\](#{3,})/g;
	while (true) {
		const match = pattern.exec(prepared);
		if (!match) break;
		const start = match.index + match[0].length;
		const hashes = match[2] || "###";
		const closing = new RegExp(`(?<!#)${hashes}(?!#)`, "g");
		closing.lastIndex = start;
		const end = closing.exec(prepared);
		if (!end) continue;
		const body = prepared.slice(start, end.index);
		const token = `${prefix}CONTENT${replacements.length}END`;
		const literalBody = protectedParts.reduce(
			(out, value, index) =>
				out.replaceAll(`${prefix}LITERAL${index}END`, () => value),
			body,
		);
		const content = await renderInline(literalBody);
		const shell = await renderInline(`[${match[1]}]#${token}#`);
		const html = shell.replace(token, () => content);
		replacements.push([token, html]);
		prepared =
			prepared.slice(0, match.index) +
			token +
			prepared.slice(end.index + hashes.length);
		pattern.lastIndex = match.index + token.length;
	}
	/** Substitute the original literal fragments for their tokens. */
	const restoreLiterals = (text: string) =>
		protectedParts.reduce(
			(out, value, index) =>
				out.replaceAll(`${prefix}LITERAL${index}END`, () => value),
			text,
		);
	return {
		source: restoreLiterals(prepared),
		restore: (html) =>
			literalOutput.reduce(
				(output, [token, value]) => output.replaceAll(token, () => value),
				restoreLiterals(
					replacements.reduce(
						(out, [key, value]) => out.replaceAll(key, () => value),
						html,
					),
				),
			),
	};
}
