import {
	type AnimationEvent,
	type CSSProperties,
	type KeyboardEvent,
	memo,
	type ReactNode,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";
import { ActionButtons, type ActionHandlers } from "./ActionButtons";
import { Control } from "./Control";
import { LanguageChoice } from "./LanguageChoice";
import { rackTopHidden } from "./rack";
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
	/** Printed at the foot of every plate. */
	footer?: ReactNode;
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

/** A plate being pulled out as another tab is chosen. */
interface Leaving {
	id: TabId;
	/**
	 * How far the page was scrolled back to show the rack's top, so that the
	 * plate leaves from where it was.
	 */
	from: number;
}

/**
 * Where each plate's texture starts, so that the plates in the stack do not
 * look cut from one sheet; a plate's tab shows the same piece of metal.
 */
const plateShift = (id: TabId) => {
	const i = PANEL.findIndex((x) => x.id === id);
	return { "--plate-shift": `${-i * 157}px ${-i * 263}px` } as CSSProperties;
};

/**
 * Scrolls the page back, if need be, until the top of the rack is in view, so
 * that a plate uncovered is seen from its top. Returns how far it went.
 */
function showRackTop(rack: HTMLElement | null): number {
	if (!rack) return 0;
	const margin = Number.parseFloat(getComputedStyle(rack).scrollMarginTop);
	if (!rackTopHidden(rack.getBoundingClientRect().top, margin)) return 0;
	const y = window.scrollY;
	// "auto" rather than "instant", which older browsers refuse; the page
	// does not scroll smoothly, so it is just as quick.
	rack.scrollIntoView({ block: "start", behavior: "auto" });
	return y - window.scrollY;
}

/** Name of the keyframes that bring a pulled-out tab back into the rack. */
const TAB_BACK = "tab-back";

/**
 * The pages are metal plates stacked in a rack, each with an index tab; the
 * plate on top stands raised. Choosing another tab pulls the top plate, tab
 * and all, down out of the rack, uncovering the chosen plate lying under it,
 * whose tab rises; then the pulled-out plate's tab comes back up into the
 * rack behind. The plates move rigidly, as metal would.
 */
/**
 * The control panel. It draws again only when what it is given changes, so
 * that its handlers and footer should keep their identity between renders.
 */
export const ControlPanel = memo(function ControlPanel({
	state,
	sun,
	onChange,
	actions,
	footer,
}: Props) {
	const { t } = useTranslation();
	const [tabId, setTabId] = useState<TabId>(loadTab);
	const [leaving, setLeaving] = useState<Leaving | null>(null);
	// The tab pulled out with its plate, until it is back in the rack.
	const [pulled, setPulled] = useState<TabId | null>(null);
	const tab = PANEL.find((x) => x.id === tabId) ?? PANEL[0];
	const leavingPage = leaving && PANEL.find((x) => x.id === leaving.id);

	const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
	const rack = useRef<HTMLDivElement>(null);

	const selectTab = (id: TabId) => {
		if (id === tabId) return;
		setTabId(id);
		saveTab(id);
		const from = showRackTop(rack.current);
		if (prefersReducedMotion()) return;
		setLeaving({ id: tabId, from });
		setPulled(tabId);
	};

	const onPulledOut = (e: AnimationEvent<HTMLDivElement>) => {
		if (e.target === e.currentTarget) setLeaving(null);
	};

	const onTabAnimationEnd = (e: AnimationEvent<HTMLButtonElement>) => {
		if (e.animationName === TAB_BACK) setPulled(null);
	};

	const tabClass = (id: TabId) => {
		if (id !== pulled) return "ptab";
		return leaving?.id === id ? "ptab out" : "ptab back";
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
			case "uiLang":
				return <LanguageChoice key={index} />;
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

	// A plate being pulled out leaves, with its tab, from where it was.
	const plateStyle = (id: TabId) =>
		({
			...plateShift(id),
			...(leaving?.id === id && { "--from": `${-leaving.from}px` }),
		}) as CSSProperties;

	return (
		<div ref={rack} className="rack">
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
						style={plateStyle(x.id)}
						data-raised={x.id === tab.id || x.id === leaving?.id}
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
			<div className="pages">
				<div
					key={tab.id}
					id="ptabpanel"
					role="tabpanel"
					aria-labelledby={`ptab-${tab.id}`}
					className={pageClass(tab, "")}
					style={plateShift(tab.id)}
				>
					{tab.sections.map(renderSection)}
					{footer}
				</div>
				{leavingPage && leaving && (
					<div
						// The plate that was on show, kept as it is rather than drawn
						// afresh, so the pull starts at once.
						key={leaving.id}
						className={pageClass(leavingPage, "out")}
						style={plateStyle(leavingPage.id)}
						aria-hidden="true"
						inert
						onAnimationEnd={onPulledOut}
					>
						{leavingPage.sections.map(renderSection)}
						{footer}
					</div>
				)}
			</div>
		</div>
	);
});
