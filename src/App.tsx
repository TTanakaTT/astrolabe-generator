import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AstrolabeCanvas } from "./components/AstrolabeCanvas";
import { LanguageSwitcher } from "./components/LanguageSwitcher";
import type { ActionHandlers } from "./components/panel/ActionButtons";
import { ControlPanel } from "./components/panel/ControlPanel";
import { Readout } from "./components/Readout";
import { StageControls } from "./components/StageControls";
import { savePng, saveSvg } from "./export/exporters";
import { useDocumentMeta } from "./hooks/useDocumentMeta";
import { useExpanded } from "./hooks/useExpanded";
import { usePrintSheet } from "./hooks/usePrintSheet";
import { useScene } from "./hooks/useScene";
import { currentLanguage } from "./i18n";
import { chartLangChoice, resolveChartLang } from "./state/chartLang";
import { computeSun, effectiveObliquity, reteAngle } from "./state/derive";
import { writeHash } from "./state/hash";
import type { ResolvedChartLang } from "./state/types";
import { useAstrolabeState } from "./state/useAstrolabeState";

export function App() {
	const { t, i18n } = useTranslation();
	useDocumentMeta();

	const [state, dispatch] = useAstrolabeState();
	const [expanded, toggleExpanded] = useExpanded();
	const sun = useMemo(() => computeSun(state), [state]);
	const uiLang = currentLanguage(i18n.resolvedLanguage);
	const chartLang = resolveChartLang(state.chartLang, uiLang);

	// When the interface switches language, a chart in the old interface
	// language follows it (for example English chosen while the interface
	// was Japanese, then the interface switched to English and back).
	const prevUiLang = useRef(uiLang);
	useEffect(() => {
		const prev = prevUiLang.current;
		prevUiLang.current = uiLang;
		if (prev !== uiLang && state.chartLang === prev)
			dispatch({ type: "set", key: "chartLang", value: "auto" });
	}, [uiLang, state.chartLang, dispatch]);
	const scene = useScene(state, chartLang, sun);
	const rotation = { rete: reteAngle(state), rule: state.ruleAngle };
	const svgLabel = t("app.svgLabel");
	usePrintSheet(state, scene, rotation);

	const separated = state.view === "front" && state.separated;
	let dragTarget: "rete" | "rule" | null = null;
	if (separated) {
		if (state.drag === "rete") dragTarget = "rete";
	} else if (state.view === "front") {
		if (state.drag === "rete" && state.rete) dragTarget = "rete";
		if (state.drag === "rule" && state.rule) dragTarget = "rule";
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
		print: () => {
			window.print();
		},
		link: async () => {
			writeHash(state);
			if (!navigator.clipboard) return "messages.copyManual";
			try {
				await navigator.clipboard.writeText(location.href);
				return "messages.copied";
			} catch {
				return "messages.copyFailed";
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
				<LanguageSwitcher />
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
					reteOnPlate={state.rete}
					dragTarget={dragTarget}
					onRotate={(target, delta) =>
						dispatch({
							type: target === "rete" ? "rotateRete" : "rotateRule",
							delta,
						})
					}
				/>
				<Readout lst={state.lst} eps={effectiveObliquity(state)} sun={sun} />
			</section>
			<aside className="panel">
				<ControlPanel
					state={{ ...state, chartLang }}
					sun={sun}
					onChange={(key, value) =>
						dispatch({
							type: "set",
							key,
							value:
								key === "chartLang"
									? chartLangChoice(value as ResolvedChartLang, uiLang)
									: value,
						})
					}
					actions={actions}
				/>
				<p className="colophon">{t("app.colophon")}</p>
			</aside>
		</div>
	);
}
