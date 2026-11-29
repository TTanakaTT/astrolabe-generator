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

const tabIndex = (id: TabId) => PANEL.findIndex((tab) => tab.id === id);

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

/** A page sliding out as another tab is chosen. */
interface Leaving {
	id: TabId;
	/** Counts the changes, so that each one starts its own slide. */
	n: number;
	/** "next" when the chosen tab lies to the right of the one left. */
	to: "next" | "prev";
}

/**
 * Choosing another tab slides the pages sideways, following the order of the
 * tabs: the page on show slides out away from the chosen tab, and the chosen
 * page slides in from its side.
 */
export function ControlPanel({ state, sun, onChange, actions }: Props) {
	const { t } = useTranslation();
	const [tabId, setTabId] = useState<TabId>(loadTab);
	const [leaving, setLeaving] = useState<Leaving | null>(null);
	const tab = PANEL.find((x) => x.id === tabId) ?? PANEL[0];
	const leavingPage = leaving && PANEL.find((x) => x.id === leaving.id);
	const turns = useRef(0);

	const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

	const selectTab = (id: TabId) => {
		if (id === tabId) return;
		setTabId(id);
		saveTab(id);
		if (prefersReducedMotion()) return;
		turns.current += 1;
		setLeaving({
			id: tabId,
			n: turns.current,
			to: tabIndex(id) > tabIndex(tabId) ? "next" : "prev",
		});
	};

	const onLeft = (e: AnimationEvent<HTMLDivElement>) => {
		if (e.target === e.currentTarget) setLeaving(null);
	};

	// Arrow keys, Home and End move between tabs, as in the WAI-ARIA tabs pattern.
	const onTabKeyDown = (e: KeyboardEvent) => {
		const i = tabIndex(tab.id);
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
		<div>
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
						className="ptab"
						role="tab"
						id={`ptab-${x.id}`}
						tabIndex={x.id === tab.id ? 0 : -1}
						aria-selected={x.id === tab.id}
						aria-controls="ptabpanel"
						onClick={() => selectTab(x.id)}
					>
						{t(`tabs.${x.id}`)}
					</button>
				))}
			</div>
			<div className="pages">
				<div
					// A fresh page each time, so that it slides in.
					key={tab.id}
					id="ptabpanel"
					role="tabpanel"
					aria-labelledby={`ptab-${tab.id}`}
					className={pageClass(tab, leaving ? `enter ${leaving.to}` : "")}
				>
					{tab.sections.map(renderSection)}
				</div>
				{leavingPage && leaving && (
					<div
						key={leaving.n}
						className={pageClass(leavingPage, `leave ${leaving.to}`)}
						aria-hidden="true"
						inert
						onAnimationEnd={onLeft}
					>
						{leavingPage.sections.map(renderSection)}
					</div>
				)}
			</div>
		</div>
	);
}
