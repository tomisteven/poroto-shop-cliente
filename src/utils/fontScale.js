const STORAGE_KEY = 'poroto-font-scale';

export const FONT_SCALES = [0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2];
export const DEFAULT_FONT_SCALE = 1;

const clampScale = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return DEFAULT_FONT_SCALE;
  return Math.min(FONT_SCALES[FONT_SCALES.length - 1], Math.max(FONT_SCALES[0], num));
};

export const getFontScale = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return DEFAULT_FONT_SCALE;
    return clampScale(raw);
  } catch {
    return DEFAULT_FONT_SCALE;
  }
};

export const applyFontScale = (scale) => {
  const safe = clampScale(scale);
  document.documentElement.style.fontSize = `${(16 * safe).toFixed(3)}px`;
};

export const saveFontScale = (scale) => {
  const safe = clampScale(scale);
  applyFontScale(safe);
  try {
    localStorage.setItem(STORAGE_KEY, String(safe));
  } catch {
    /* noop */
  }
  return safe;
};

export const stepFontScale = (current, direction) => {
  const safe = clampScale(current);
  const idx = FONT_SCALES.findIndex((s) => Math.abs(s - safe) < 0.001);
  const base = idx === -1 ? FONT_SCALES.indexOf(DEFAULT_FONT_SCALE) : idx;
  const nextIdx = Math.min(FONT_SCALES.length - 1, Math.max(0, base + (direction > 0 ? 1 : -1)));
  return FONT_SCALES[nextIdx];
};
