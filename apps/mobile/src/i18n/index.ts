import { formatMessage } from "@seorilabs/product-core";
import { detectDeviceLocale } from "../platform/runtime";
import type { SupportedLocale, TranslationCatalog } from "@seorilabs/product-core";

import en from "./locales/en.json";
import ko from "./locales/ko.json";
import ja from "./locales/ja.json";
import de from "./locales/de.json";
import fr from "./locales/fr.json";
import es from "./locales/es.json";
import ptBR from "./locales/pt-BR.json";
import it from "./locales/it.json";
import nl from "./locales/nl.json";
import pl from "./locales/pl.json";
import tr from "./locales/tr.json";
import id from "./locales/id.json";
import vi from "./locales/vi.json";
import zhHans from "./locales/zh-Hans.json";
import zhHant from "./locales/zh-Hant.json";

export const APP_TRANSLATIONS: TranslationCatalog = {
  en,
  ko,
  ja,
  de,
  fr,
  es,
  "pt-BR": ptBR,
  it,
  nl,
  pl,
  tr,
  id,
  vi,
  "zh-Hans": zhHans,
  "zh-Hant": zhHant,
};

export function createTranslator(locale: SupportedLocale = detectDeviceLocale()) {
  return (key: string, params?: Record<string, string | number>) => formatMessage(APP_TRANSLATIONS, locale, key, params);
}

export { detectDeviceLocale };
