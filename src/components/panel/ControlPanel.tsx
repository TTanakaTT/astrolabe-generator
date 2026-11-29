import {
	type AnimationEvent,
	type KeyboardEvent,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";
import { ActionButtons, type ActionHandlers } from "./ActionButtons";
import { Control } from "./Control";
import {
	PANEL,
	type PanelItem,
	type PanelSection,
	type PanelTab,
	type TabId,
} from "./schema";

interface Props {
	state: AstrolabeState;
	sun: SunPosition | null;
	onChange: (key: StateKey, value: AstrolabeState[StateKey]) => void;
	actions: ActionHandlers;
}

const pageClass = (page: PanelTab, motion: string) =>
	["page", page.compact ? "compact" : "", motion].filter(Boolean).join(" ");

const TAB_STORAGE_KEY = "astrolabe.panelTab";

function loadTab(): TabId {
	try {
		const v = localStorage.getItem(TAB_STORAGE_KEY);
		if (PANEL.some((tab) => tab.id === v)) return v as TabId;
	} catch {
		// Storage can be unavailable (private mode, blocked site data).
	}
	return PANEL[0].id;
}

function saveTab(id: TabId) {
	try {
		localStorage.setItem(TAB_STORAGE_KEY, id);
	} catch {
		// Ignore: remembering the tab is only a convenience.
	}
}

/** Stage of changing plates: pulling the one on show out, putting the next in. */
type Turn = "out" | "in" | null;

/** Name of the keyframes that bring a pulled-out tab back into the rack. */
const TAB_BACK = "tab-back";

/**
 * The pages are metal plates in a rack, each with an index tab; the plate in
 * use stands raised. Choosing another tab pulls the plate on show, tab and
 * all, down out of the rack; the chosen plate then rises from below into
 * place, and towards the end the pulled-out plate's tab comes back up into
 * the rack behind. The plates move rigidly and stop dead, as metal would.
 */
export function ControlPanel({ state, sun, onChange, actions }: Props) {
	const { t } = useTranslation();
	// The tab chosen, and the plate on show; they differ while plates change.
	const [tabId, setTabId] = useState<TabId>(loadTab);
	const [pageId, setPageId] = useState<TabId>(tabId);
	const [turn, setTurn] = useState<Turn>(null);
	// The tab pulled out with its plate, until it is back in the rack.
	const [pulled, setPulled] = useState<TabId | null>(null);
	const tab = PANEL.find((x) => x.id === tabId) ?? PANEL[0];
	const page = PANEL.find((x) => x.id === pageId) ?? PANEL[0];
	const target = useRef(tabId);

	const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

	const pullOut = () => {
		setPulled(pageId);
		setTurn("out");
	};

	const selectTab = (id: TabId) => {
		setTabId(id);
		saveTab(id);
		target.current = id;
		if (prefersReducedMotion()) setPageId(id);
		else if (id !== pageId && turn === null) pullOut();
	};

	const onTurnEnd = (e: AnimationEvent<HTMLDivElement>) => {
		if (e.target !== e.currentTarget) return;
		if (turn === "out") {
			setPageId(target.current);
			setTurn("in");
		} else if (target.current === pageId) {
			setTurn(null);
		} else {
			// Another tab was chosen while the plate was going in.
			pullOut();
		}
	};

	const onTabAnimationEnd = (e: AnimationEvent<HTMLButtonElement>) => {
		if (e.animationName === TAB_BACK) setPulled(null);
	};

	const tabClass = (id: TabId) => {
		if (id !== pulled) return "ptab";
		return turn === "out" ? "ptab out" : "ptab back";
	};

	// Arrow keys, Home and End move between tabs, as in the WAI-ARIA tabs pattern.
	const onTabKeyDown = (e: KeyboardEvent) => {
		const i = PANEL.findIndex((x) => x.id === tab.id);
		const next =
			e.key === "ArrowRight"
				? (i + 1) % PANEL.length
				: e.key === "ArrowLeft"
					? (i - 1 + PANEL.length) % PANEL.length
					: e.key === "Home"
						? 0
						: e.key === "End"
							? PANEL.length - 1
							: -1;
		if (next < 0) return;
		e.preventDefault();
		const id = PANEL[next].id;
		selectTab(id);
		tabRefs.current[id]?.focus();
	};

	const renderItem = (item: PanelItem, index: number) => {
		switch (item.type) {
			case "actions":
				return <ActionButtons key={index} item={item} handlers={actions} />;
			case "note":
				return (
					<p key={index} className="note">
						{t(item.textKey)}
					</p>
				);
			default:
				return (
					<Control
						key={item.key}
						field={item}
						state={state}
						sun={sun}
						onChange={onChange}
						onNow={() => void actions.now()}
					/>
				);
		}
	};

	// Section texts belong to the part, so they read the same on every tab.
	const renderSection = (section: PanelSection) => {
		const base = `sections.${section.id}`;
		return (
			<section key={section.id} className="psec">
				<h2>
					{t(`${base}.title`)}
					{section.sub && <span className="psec-sub">{t(`${base}.sub`)}</span>}
				</h2>
				<div className="sec">{section.items.map(renderItem)}</div>
			</section>
		);
	};

	return (
		<div className="rack">
			<div
				className="ptabs"
				role="tablist"
				aria-label={t("tabs.label")}
				onKeyDown={onTabKeyDown}
			>
				{PANEL.map((x) => (
					<button
						key={x.id}
						ref={(el) => {
							tabRefs.current[x.id] = el;
						}}
						type="button"
						className={tabClass(x.id)}
						data-raised={x.id === pageId}
						role="tab"
						id={`ptab-${x.id}`}
						tabIndex={x.id === tab.id ? 0 : -1}
						aria-selected={x.id === tab.id}
						aria-controls="ptabpanel"
						onClick={() => selectTab(x.id)}
						onAnimationEnd={onTabAnimationEnd}
					>
						{t(`tabs.${x.id}`)}
					</button>
				))}
			</div>
			<div
				id="ptabpanel"
				role="tabpanel"
				aria-labelledby={`ptab-${page.id}`}
				className={pageClass(page, turn ?? "")}
				onAnimationEnd={onTurnEnd}
			>
				{page.sections.map(renderSection)}
			</div>
		</div>
	);
}
