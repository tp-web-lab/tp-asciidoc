import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL(
	"../tests/fixtures/syntax-quick-reference/upstream/",
	import.meta.url,
);

/** Resolve the pinned Antora includes without fetching files or executing sample directives. */
export function quickReferenceSource(): string {
	const source = readFileSync(
		new URL("docs/modules/ROOT/pages/syntax-quick-reference.adoc", root),
		"utf8",
	);
	return source.replace(
		/^include::([^:]+):(example|partial)\$([^[]+)\[(?:tag=([^\]]+))?\]$/gm,
		(
			_directive,
			module: string,
			family: string,
			file: string,
			tag: string | undefined,
		) => {
			if (!/^[\w-]+$/.test(module) || !/^[\w.-]+$/.test(file))
				throw new Error("Invalid fixture include");
			const path = new URL(`docs/modules/${module}/${family}s/${file}`, root);
			const lines = readFileSync(path, "utf8").split("\n");
			let active = false;
			let found = false;
			const selected: string[] = [];
			for (const line of lines) {
				const marker = /\b(tag|end)::([^[]+)\[\]/.exec(line);
				if (marker) {
					if (marker[2] === tag) {
						active = marker[1] === "tag";
						found = true;
					}
					continue;
				}
				if (!tag || active) selected.push(line);
			}
			if (tag && !found)
				throw new Error(`Missing tag ${tag} in ${fileURLToPath(path)}`);
			if (active) throw new Error(`Unclosed tag ${tag}`);
			return selected.join("\n").trimEnd();
		},
	);
}
