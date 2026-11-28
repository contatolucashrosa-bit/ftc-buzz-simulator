// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Tema das páginas do site (Início e Conheça a FIRST): segue o aparelho e pode ser forçado em Claro ou Escuro.

export type ThemePref = "auto" | "light" | "dark";

const KEY = "buzz-simulator:theme";
const ORDER: ThemePref[] = ["auto", "light", "dark"];

export const THEME_LABEL: Record<ThemePref, string> = { auto: "Sistema", light: "Claro", dark: "Escuro" };

export function loadTheme(): ThemePref {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "auto";
  } catch {
    return "auto";
  }
}

export function applyTheme(pref: ThemePref): void {
  const root = document.documentElement;
  if (pref === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", pref);
}

export function nextTheme(pref: ThemePref): ThemePref {
  const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length]!;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // sem armazenamento: o tema vale só nesta visita
  }
  applyTheme(next);
  return next;
}

/** Só as páginas de conteúdo usam o tema claro; o jogo e as ferramentas continuam escuros. */
export function setSurface(themed: boolean): void {
  document.documentElement.setAttribute("data-surface", themed ? "themed" : "dark");
}
