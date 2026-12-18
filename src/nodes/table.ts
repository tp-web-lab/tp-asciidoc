import {
	applyTableBorders,
	tableCellBorders,
	tableWidthMarkup,
} from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Apply column widths, layout and cell borders to the HTML table.
 * @param node The table with row, cell and column settings.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the table and its layout attributes.
 */
export async function convertTable(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	let html = await convertSemanticNode("table", node, base);
	const value = node.getAttribute?.("column-widths");
	if (typeof value === "string") {
		const result = tableWidthMarkup(
			value,
			String(node.getAttribute?.("table-width") || ""),
			String(node.getAttribute?.("table-layout") || ""),
		);
		html = html.replace(/<colgroup>[\s\S]*?<\/colgroup>/, "");
		html = html.replace(
			/<table([^>]*)>/,
			(_match, attrs: string) =>
				`<table${result.style ? `${attrs.replace(/\sstyle="[^"]*"/, "")} style="${result.style}"` : attrs}>${result.columns}`,
		);
	}
	const borders = node.getAttribute?.("cell-borders");
	if (typeof borders === "string") {
		tableCellBorders(borders);
		html = applyTableBorders(
			html.replace(/<table\b/, `<table data-tp-cell-borders="${borders}"`),
		);
	}
	return html;
}
