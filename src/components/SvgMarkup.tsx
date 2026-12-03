import { useLayoutEffect, useRef } from "react";

const SVG_NS = "http://www.w3.org/2000/svg";

interface Props {
	/** Element that holds the markup. */
	tag?: "g" | "defs";
	/** SVG markup produced by the drawing code. */
	markup: string;
	id?: string;
	transform?: string;
	className?: string;
	filter?: string;
}

/**
 * Places SVG markup inside a `<g>` or `<defs>` element. The markup is parsed
 * as XML, not HTML, and the resulting nodes are inserted into the element, so
 * a malformed string fails loudly instead of being guessed at.
 */
export function SvgMarkup({
	tag: Tag = "g",
	markup,
	id,
	transform,
	className,
	filter,
}: Props) {
	const ref = useRef<SVGGElement & SVGDefsElement>(null);

	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const doc = new DOMParser().parseFromString(
			`<svg xmlns="${SVG_NS}">${markup}</svg>`,
			"image/svg+xml",
		);
		const error = doc.querySelector("parsererror");
		if (error) throw new Error(`Invalid SVG markup: ${error.textContent}`);
		el.replaceChildren(
			...Array.from(doc.documentElement.childNodes, (node) =>
				document.importNode(node, true),
			),
		);
	}, [markup]);

	return (
		<Tag
			ref={ref}
			id={id}
			transform={transform}
			className={className}
			filter={filter}
		/>
	);
}
