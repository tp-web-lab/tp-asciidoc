import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/** Escape author and revision fields before inserting them into the document header. */
function escapeHtml(value: unknown): string {
	return String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

/**
 * Include document metadata when the embedded output displays its title.
 * @param node The document root.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns An embeddable HTML fragment without the document shell.
 */
export async function convertEmbedded(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const html = await convertSemanticNode("document", node, base);
	if (!html.startsWith("<h1")) return html;
	const attributes = node.getAttributes?.() ?? {};
	const details: string[] = [];
	const count = Number(attributes.authorcount) || (attributes.author ? 1 : 0);
	for (let index = 1; index <= count; index++) {
		const suffix = index === 1 ? "" : `_${index}`;
		const author = escapeHtml(attributes[`author${suffix}`]);
		const email = escapeHtml(attributes[`email${suffix}`]);
		details.push(
			`<p class="author">${author}${email ? ` &lt;<a href="mailto:${email}">${email}</a>&gt;` : ""}</p>`,
		);
	}
	const revision = [
		attributes.revnumber
			? `${escapeHtml(attributes["version-label"] ?? "Version")} ${escapeHtml(attributes.revnumber)}`
			: "",
		escapeHtml(attributes.revdate),
		escapeHtml(attributes.revremark),
	]
		.filter(Boolean)
		.join(" — ");
	if (revision) details.push(`<p class="revision">${revision}</p>`);
	if (!details.length) return html;
	return html.replace(
		/^(<h1\b[^>]*>[\s\S]*?<\/h1>)/,
		(heading) =>
			`${heading}\n<header class="document-details">\n${details.join("\n")}\n</header>`,
	);
}
