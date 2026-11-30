import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { currentLanguage, SUPPORTED_LANGUAGES } from "../../i18n";

/**
 * The language of the interface, chosen with a bank of keys like any other
 * choice on the panel. It is kept by the browser rather than in the drawing's
 * settings, so it is not part of the shared link.
 */
export function LanguageChoice() {
	const { t, i18n } = useTranslation();
	const active = currentLanguage(i18n.resolvedLanguage);
	const id = "c-uiLang";
	return (
		<div className="row choice">
			<span className="lab" id={`${id}-label`}>
				{t("app.language")}
			</span>
			<div
				className="bank chips"
				style={{ "--cols": SUPPORTED_LANGUAGES.length } as CSSProperties}
				role="radiogroup"
				aria-labelledby={`${id}-label`}
			>
				{SUPPORTED_LANGUAGES.map((lng) => (
					<label
						key={lng}
						className="key chip"
						lang={lng}
						data-checked={lng === active}
					>
						<input
							type="radio"
							name={id}
							value={lng}
							checked={lng === active}
							onChange={() => void i18n.changeLanguage(lng)}
						/>
						{t(`languages.${lng}`)}
					</label>
				))}
			</div>
		</div>
	);
}
