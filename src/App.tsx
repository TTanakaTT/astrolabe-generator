import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AstrolabeCanvas, type DragTarget } from "./components/AstrolabeCanvas";
import type { ActionHandlers } from "./components/panel/ActionButtons";
import { ControlPanel } from "./components/panel/ControlPanel";
import { Readout } from "./components/Readout";
import { StageControls } from "./components/StageControls";
import { alidadeRotation } from "./drawing/back";
import { savePng, saveSvg } from "./export/exporters";
import { useChartLang } from "./hooks/useChartLang";
import { useDocumentMeta } from "./hooks/useDocumentMeta";
import { useExpanded } from "./hooks/useExpanded";
import { useMaterialImages } from "./hooks/useMaterialImages";
import { useMediaQuery } from "./hooks/useMediaQuery";
import { usePrintSheet } from "./hooks/usePrintSheet";
import { useScene } from "./hooks/useScene";
import { computeSun, effectiveObliquity, reteAngle } from "./state/derive";
import type {
	AstrolabeState,
	ResolvedChartLang,
	StateKey,
} from "./state/types";
import { useAstrolabeState } from "./state/useAstrolabeState";

/** Size of the throne's ring on a large screen, as a fraction of its full size. */
const RING_ON_LARGE_SCREEN = 0.8;

export function App() {
	const { t } = useTranslation();
	useDocumentMeta();

	const [state, dispatch] = useAstrolabeState();
	const [expanded, toggleExpanded] = useExpanded();
	const sun = useMemo(() => computeSun(state), [state]);
	const [chartLang, pickChartLang] = useChartLang(state.chartLang, (value) =>
		dispatch({ type: "set", key: "chartLang", value }),
	);
	// The coloured drawing waits for the metals' images. When the page opens
	// the coloured drawing is built at once but kept out of sight until they
	// are in, and then fades in. Later, while the drawing turns to colour, it
	// stays as it was and the page is covered in grey. If they cannot be
	// loaded the drawing is shown in black and white, not with bare metal.
	const metals = useMaterialImages(state.finish === "color");
	const images = metals.images;
	const loading = state.finish === "color" && images === null && !metals.failed;
	const drawnOnce = useRef(false);
	const opening = loading && !drawnOnce.current;
	if (!loading) drawnOnce.current = true;
	const keepAsWas = loading && !opening;
	const asMono = keepAsWas || metals.failed;
	const sceneState = useMemo(
		() => (asMono ? { ...state, finish: "mono" as const } : state),
		[asMono, state],
	);
	// The ring on the throne is drawn smaller on a large screen, where it
	// would look too big; the width is where the layout changes for phones.
	const compact = useMediaQuery("(max-width: 820px)");
	const scene = useScene(sceneState, chartLang, {
		ring: compact ? 1 : RING_ON_LARGE_SCREEN,
	});
	const back = state.view === "back";
	const rotation = {
		rete: reteAngle(state),
		arm: back ? alidadeRotation(state.alidadeAngle) : state.ruleAngle,
	};
	const svgLabel = t("app.svgLabel");
	usePrintSheet(state, scene, rotation);

	const separated = !back && state.separated;
	// On the back there is only the alidade to turn.
	let dragTarget: DragTarget | null = null;
	if (state.drag !== "none") {
		if (back) dragTarget = "arm";
		else if (state.drag === "rete") dragTarget = "rete";
		else if (state.rule) dragTarget = "arm";
	}

	// While the drawing is dragged the panel follows when there is time, so
	// that turning the rete or the rule is not held up by redrawing it.
	const [dragging, setDragging] = useState(false);
	const deferred = useDeferredValue(state);
	const panelSource = dragging ? deferred : state;
	const panelState = useMemo(
		() => ({ ...panelSource, chartLang }),
		[panelSource, chartLang],
	);
	const panelSun = useMemo(
		() => (panelSource === state ? sun : computeSun(panelSource)),
		[panelSource, state, sun],
	);

	const handlers = {
		onChange: (key: StateKey, value: AstrolabeState[StateKey]) =>
			key === "chartLang"
				? pickChartLang(value as ResolvedChartLang)
				: dispatch({ type: "set", key, value }),
		actions: {} as ActionHandlers,
	};
	handlers.actions = {
		now: () => {
			dispatch({ type: "now" });
		},
		svg: () => {
			saveSvg(state, scene, rotation, svgLabel);
		},
		png: async () => {
			try {
				await savePng(state, scene, rotation);
			} catch {
				alert(t("messages.pngFailed"));
			}
		},
		reset: () => {
			dispatch({ type: "reset" });
		},
	};
	// The panel is handed handlers that keep their identity and call the
	// latest ones, so that it draws again only when its settings change.
	const latest = useRef(handlers);
	latest.current = handlers;
	const stable = useMemo(
		() => ({
			onChange: (key: StateKey, value: AstrolabeState[StateKey]) =>
				latest.current.onChange(key, value),
			actions: {
				now: () => latest.current.actions.now(),
				svg: () => latest.current.actions.svg(),
				png: () => latest.current.actions.png(),
				reset: () => latest.current.actions.reset(),
			} satisfies ActionHandlers,
		}),
		[],
	);
	const footer = useMemo(
		() => <p className="colophon">{t("app.colophon")}</p>,
		[t],
	);

	return (
		<div className={expanded ? "app expanded" : "app"}>
			<header className="topbar">
				<h1>{t("app.title")}</h1>
			</header>
			<section
				className={opening ? "stage opening" : "stage"}
				aria-label={t("app.drawing")}
			>
				<StageControls
					view={state.view}
					separated={state.separated}
					expanded={expanded}
					onFlip={() =>
						dispatch({
							type: "set",
							key: "view",
							value: state.view === "front" ? "back" : "front",
						})
					}
					onSeparate={() =>
						dispatch({
							type: "set",
							key: "separated",
							value: !state.separated,
						})
					}
					onExpand={toggleExpanded}
				/>
				<AstrolabeCanvas
					// Turning the instrument over starts afresh rather than
					// animating the other face's layout.
					key={state.view}
					expanded={expanded}
					scene={scene}
					images={images}
					rotation={rotation}
					ariaLabel={svgLabel}
					separated={separated}
					dragTarget={dragTarget}
					onDragging={setDragging}
					onRotate={(target, delta) =>
						dispatch({
							type:
								target === "rete"
									? "rotateRete"
									: back
										? "rotateAlidade"
										: "rotateRule",
							delta,
						})
					}
				/>
				{metals.failed && (
					<p className="stage-notice" role="status">
						<span>{t("messages.metalsFailed")}</span>
						<button type="button" onClick={metals.retry}>
							{t("actions.retry")}
						</button>
					</p>
				)}
				{/* On a computer the app's name sits at the foot, right of the readout. */}
				<div className="stage-foot">
					<Readout lst={state.lst} eps={effectiveObliquity(state)} sun={sun} />
					{/* The page's heading on a computer; the bar's on a phone. */}
					<h1 className="app-name">{t("app.title")}</h1>
				</div>
			</section>
			<aside className="panel">
				<ControlPanel
					state={panelState}
					sun={panelSun}
					onChange={stable.onChange}
					actions={stable.actions}
					footer={footer}
				/>
			</aside>
			{/*
			 * While the metals load for a drawing already shown, the page is
			 * covered in grey. The cover is always there, so that it fades in
			 * only when the wait is long enough to notice and a short one
			 * shows nothing.
			 */}
			<div className={keepAsWas ? "veil shown" : "veil"} aria-hidden="true" />
		</div>
	);
}
