import {
	type AnimationEvent,
	type CSSProperties,
	type KeyboardEvent,
	type ReactNode,
	useRef,
	useState,
	type WheelEvent,
} from "react";
import { useTranslation } from "react-i18next";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";
import { ActionButtons, type ActionHandlers } from "./ActionButtons";
import { Control } from "./Control";
import { panelMaterials, plateShift } from "./materials";
import { ScrollGauge } from "./ScrollGauge";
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
	/** Counts the changes, so that each one starts its own pull. */
	n: number;
	/** How far the plate had been scrolled, so it leaves from where it was. */
	from: number;
}

/** Name of the keyframes that bring a pulled-out tab back into the rack. */
const TAB_BACK = "tab-back";

/**
 * The pages are metal plates stacked in a rack, each with an index tab; the
 * plate on top stands raised. Choosing another tab pulls the top plate, tab
 * and all, down out of the rack, uncovering the chosen plate lying under it,
 * whose tab rises; then the pulled-out plate's tab comes back up into the
 * rack behind. The plates move rigidly, as metal would.
 *
 * The rack is a heavy frame: the plate shows through its opening and slides
 * behind it as it scrolls, and a slider in a slot on the frame stands in for
 * a scroll bar.
 */
export function ControlPanel({ state, sun, onChange, actions, footer }: Props) {
	const { t } = useTranslation();
	const [tabId, setTabId] = useState<TabId>(loadTab);
	const [leaving, setLeaving] = useState<Leaving | null>(null);
	// The tab pulled out with its plate, until it is back in the rack.
	const [pulled, setPulled] = useState<TabId | null>(null);
	const tab = PANEL.find((x) => x.id === tabId) ?? PANEL[0];
	const leavingPage = leaving && PANEL.find((x) => x.id === leaving.id);
	const turns = useRef(0);

	const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
	const opening = useRef<HTMLDivElement>(null);

	const selectTab = (id: TabId) => {
		if (id === tabId) return;
		setTabId(id);
		saveTab(id);
		// The plate uncovered is seen from its top.
		const box = opening.current;
		const from = box?.scrollTop ?? 0;
		if (box) box.scrollTop = 0;
		if (prefersReducedMotion()) return;
		turns.current += 1;
		setLeaving({ id: tabId, n: turns.current, from });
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

	// Turning the wheel over the frame moves the plate as well.
	const onFrameWheel = (e: WheelEvent) => {
		const box = opening.current;
		if (!box || box.contains(e.target as Node)) return;
		const line =
			e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? box.clientHeight : 1;
		box.scrollBy({ top: e.deltaY * line });
	};

	const shift = (id: TabId) => plateShift(PANEL.findIndex((x) => x.id === id));

	return (
		<div className="mount" style={panelMaterials}>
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
							style={shift(x.id)}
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
				<div className="plate" onWheel={onFrameWheel}>
					<div ref={opening} className="opening">
						<div className="pages">
							<div
								key={tab.id}
								id="ptabpanel"
								role="tabpanel"
								aria-labelledby={`ptab-${tab.id}`}
								className={pageClass(tab, "")}
								style={shift(tab.id)}
							>
								{tab.sections.map(renderSection)}
								{footer}
							</div>
							{leavingPage && leaving && (
								<div
									key={leaving.n}
									className={pageClass(leavingPage, "out")}
									style={
										{
											...shift(leavingPage.id),
											"--from": `${-leaving.from}px`,
										} as CSSProperties
									}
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
					<div className="bezel" aria-hidden="true">
						<span className="screw" />
						<span className="screw" />
						<span className="screw" />
						<span className="screw" />
					</div>
					<ScrollGauge target={opening} />
				</div>
			</div>
		</div>
	);
}
