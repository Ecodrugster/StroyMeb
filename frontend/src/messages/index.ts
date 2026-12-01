import ru from "./ru.json";
import kk from "./kk.json";
import type { Locale } from "@/types";

export type Dictionary = typeof ru;

const dictionaries: Record<Locale, Dictionary> = {
  ru,
  kk,
};

export function isValidLocale(value: string): value is Locale {
  return value === "ru" || value === "kk";
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.ru;
}
