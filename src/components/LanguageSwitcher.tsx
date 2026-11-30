import { useTranslation } from "react-i18next";
import { currentLanguage, SUPPORTED_LANGUAGES } from "../i18n";
import { playSound } from "../sound/sound";

export function LanguageSwitcher() {
	const { t, i18n } = useTranslation();
	const active = currentLanguage(i18n.resolvedLanguage);
	return (
		<fieldset className="bank lang-switch" aria-label={t("app.language")}>
			{SUPPORTED_LANGUAGES.map((lng) => (
				<button
					key={lng}
					type="button"
					className="key"
					lang={lng}
					aria-pressed={lng === active}
					onClick={() => {
						if (lng !== active) playSound("key");
						void i18n.changeLanguage(lng);
					}}
				>
					{t(`languages.${lng}`)}
				</button>
			))}
		</fieldset>
	);
}
