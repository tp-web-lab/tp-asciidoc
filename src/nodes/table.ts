import {
	applyTableBorders,
	tableCellBorders,
	tableWidthMarkup,
} from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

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
