import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { GeneratorValues } from "../_lib/dial-config";
import { preferredTheme, storeTheme, THEME_COLORS, themeOfColors, type Theme } from "../_lib/theme";
import { createShareUrl, readGeneratorQuery } from "../_lib/url-state";

export function useGenerator() {
  const query = useSearchParams().toString();
  const lastQuery = useRef<string | null>(null);
  const [values, setValues] = useState<GeneratorValues | null>(null);
  const [preference, setPreference] = useState<Theme>("dark");

  useEffect(() => {
    // Navigation restores a complete snapshot. Only explicit editor actions derive new geometry.
    if (lastQuery.current === query) return;
    lastQuery.current = query;
    const preferred = preferredTheme();
    setPreference(preferred);
    setValues(readGeneratorQuery(new URLSearchParams(query), THEME_COLORS[preferred]));
  }, [query]);

  useEffect(() => {
    if (!values) return;

    const timeout = window.setTimeout(() => {
      if (new URLSearchParams(window.location.search).toString() !== query) return;
      const url = createShareUrl(window.location.href, values);
      const nextQuery = url.searchParams.toString();
      if (nextQuery === query) return;
      lastQuery.current = nextQuery;
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [query, values]);

  // Com as cores padrão, o tema é o do desenho. Com cores próprias, vale a preferência.
  const colorsTheme = values ? themeOfColors(values.finish.color, values.finish.background) : null;
  const theme = colorsTheme ?? preference;

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    storeTheme(next);
    setPreference(next);
    if (values && colorsTheme) setValues({ ...values, finish: { ...values.finish, ...THEME_COLORS[next] } });
  }

  useEffect(() => {
    if (values) document.documentElement.dataset.theme = theme;
  }, [theme, values]);

  return { values, setValues, theme, toggleTheme };
}
