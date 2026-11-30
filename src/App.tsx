import { useMemo } from "react";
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
import { usePrintSheet } from "./hooks/usePrintSheet";
import { useScene } from "./hooks/useScene";
import { computeSun, effectiveObliquity, reteAngle } from "./state/derive";
import type { ResolvedChartLang } from "./state/types";
import { useAstrolabeState } from "./state/useAstrolabeState";

export function App() {
	const { t } = useTranslation();
	useDocumentMeta();

	const [state, dispatch] = useAstrolabeState();
	const [expanded, toggleExpanded] = useExpanded();
	const sun = useMemo(() => computeSun(state), [state]);
	const [chartLang, pickChartLang] = useChartLang(state.chartLang, (value) =>
		dispatch({ type: "set", key: "chartLang", value }),
	);
	const scene = useScene(state, chartLang);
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

	const actions: ActionHandlers = {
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

	return (
		<div className={expanded ? "app expanded" : "app"}>
			<header className="topbar">
				<h1>{t("app.title")}</h1>
			</header>
			<section className="stage" aria-label={t("app.drawing")}>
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
					scene={scene}
					rotation={rotation}
					ariaLabel={svgLabel}
					separated={separated}
					dragTarget={dragTarget}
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
				{/* On a computer the app's name sits at the foot, right of the readout. */}
				<div className="stage-foot">
					<Readout lst={state.lst} eps={effectiveObliquity(state)} sun={sun} />
					{/* The page's heading on a computer; the bar's on a phone. */}
					<h1 className="app-name">{t("app.title")}</h1>
				</div>
			</section>
			<aside className="panel">
				<ControlPanel
					state={{ ...state, chartLang }}
					sun={sun}
					onChange={(key, value) =>
						key === "chartLang"
							? pickChartLang(value as ResolvedChartLang)
							: dispatch({ type: "set", key, value })
					}
					actions={actions}
					footer={<p className="colophon">{t("app.colophon")}</p>}
				/>
			</aside>
		</div>
	);
}
