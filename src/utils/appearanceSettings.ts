export interface AppearanceSettings {
  postTextSize: number; // px: general post text, arabic & translation scale (13..26)
  questionTextSize: number; // px: سوال ٹیکسٹ سائز (16..34)
  answerTextSize: number; // px: جواب ٹیکسٹ سائز (14..30)
  referenceTextSize: number; // px: حوالہ جات ٹیکسٹ سائز (11..24)
  authorWhatsappTextSize: number; // px: مصنف اور واٹس ایپ ٹیکسٹ سائز (11..24)
  postBgScale: number; // %: پوسٹ بیک گراؤنڈ سائز / کارڈ پھیلاؤ (80..120)
  buttonScale: number; // %: بٹن سائز (85..135)
  qaBackgroundColor: string; // hex: سوال جواب بیک کلر
}

export const APPEARANCE_STORAGE_KEY = 'islamic_qa_appearance_settings_v1';

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  postTextSize: 16,
  questionTextSize: 22,
  answerTextSize: 18,
  referenceTextSize: 15,
  authorWhatsappTextSize: 14,
  postBgScale: 100,
  buttonScale: 100,
  qaBackgroundColor: '#FFFFFF',
};

export interface BackgroundPreset {
  label: string;
  hex: string;
}

export const QA_BACKGROUND_PRESETS: BackgroundPreset[] = [
  { label: 'خالص سفید', hex: '#FFFFFF' },
  { label: 'کریمی کاغذ', hex: '#FBF9F5' },
  { label: 'ہلکا سبز', hex: '#F0FDF4' },
  { label: 'ہلکا سنہری', hex: '#FEFCE8' },
  { label: 'ہلکا آسمانی', hex: '#F0F9FF' },
  { label: 'قدیم مخطوطہ', hex: '#FDF6E3' },
  { label: 'گہرا سبز', hex: '#14532D' },
  { label: 'گہرا سرمئی', hex: '#1E293B' },
];

export function clampNumber(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function sanitizeHexColor(hex: string | undefined, fallback = '#FFFFFF'): string {
  if (!hex) return fallback;
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  return fallback;
}

export function isDarkHexColor(hex: string): boolean {
  const clean = sanitizeHexColor(hex, '#FFFFFF').slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 0.45;
}

export interface ContrastPalette {
  isDark: boolean;
  bgColor: string;
  questionColor: string;
  answerColor: string;
  mutedColor: string;
  borderColor: string;
  arabicBoxBg: string;
  authorColor: string;
  whatsappColor: string;
  badgeBtnBg: string;
  badgeBtnText: string;
}

export function getContrastPalette(bgHex: string): ContrastPalette {
  const bgColor = sanitizeHexColor(bgHex, '#FFFFFF');
  const dark = isDarkHexColor(bgColor);

  if (dark) {
    return {
      isDark: true,
      bgColor,
      questionColor: '#FDE68A',
      answerColor: '#F8FAFC',
      mutedColor: '#E2E8F0',
      borderColor: 'rgba(255, 255, 255, 0.22)',
      arabicBoxBg: 'rgba(255, 255, 255, 0.08)',
      authorColor: '#FDE68A',
      whatsappColor: '#86EFAC',
      badgeBtnBg: 'rgba(255, 255, 255, 0.14)',
      badgeBtnText: '#FFFFFF',
    };
  }

  return {
    isDark: false,
    bgColor,
    questionColor: '#14532D',
    answerColor: '#1C1917',
    mutedColor: '#44403C',
    borderColor: '#E4DFD3',
    arabicBoxBg: '#FBF9F5',
    authorColor: '#14532D',
    whatsappColor: '#15803D',
    badgeBtnBg: '#F5F2EB',
    badgeBtnText: '#14532D',
  };
}

export function normalizeAppearanceSettings(
  raw: Partial<AppearanceSettings> | null | undefined
): AppearanceSettings {
  if (!raw) return DEFAULT_APPEARANCE_SETTINGS;
  return {
    postTextSize: clampNumber(
      Number(raw.postTextSize),
      13,
      26,
      DEFAULT_APPEARANCE_SETTINGS.postTextSize
    ),
    questionTextSize: clampNumber(
      Number(raw.questionTextSize),
      16,
      34,
      DEFAULT_APPEARANCE_SETTINGS.questionTextSize
    ),
    answerTextSize: clampNumber(
      Number(raw.answerTextSize),
      14,
      30,
      DEFAULT_APPEARANCE_SETTINGS.answerTextSize
    ),
    referenceTextSize: clampNumber(
      Number(raw.referenceTextSize),
      11,
      24,
      DEFAULT_APPEARANCE_SETTINGS.referenceTextSize
    ),
    authorWhatsappTextSize: clampNumber(
      Number(raw.authorWhatsappTextSize),
      11,
      24,
      DEFAULT_APPEARANCE_SETTINGS.authorWhatsappTextSize
    ),
    postBgScale: clampNumber(
      Number(raw.postBgScale),
      80,
      120,
      DEFAULT_APPEARANCE_SETTINGS.postBgScale
    ),
    buttonScale: clampNumber(
      Number(raw.buttonScale),
      85,
      135,
      DEFAULT_APPEARANCE_SETTINGS.buttonScale
    ),
    qaBackgroundColor: sanitizeHexColor(
      raw.qaBackgroundColor,
      DEFAULT_APPEARANCE_SETTINGS.qaBackgroundColor
    ),
  };
}

export function loadAppearanceSettings(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE_SETTINGS;
    return normalizeAppearanceSettings(JSON.parse(raw) as Partial<AppearanceSettings>);
  } catch {
    return DEFAULT_APPEARANCE_SETTINGS;
  }
}

export function saveAppearanceSettings(settings: AppearanceSettings): AppearanceSettings {
  const normalized = normalizeAppearanceSettings(settings);
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota errors
  }
  return normalized;
}

export function applyAppearanceCssVariables(settings: AppearanceSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const palette = getContrastPalette(settings.qaBackgroundColor);
  const bgRatio = settings.postBgScale / 100;
  const btnRatio = settings.buttonScale / 100;

  root.style.setProperty('--qa-post-text-size', `${settings.postTextSize}px`);
  root.style.setProperty('--qa-arabic-text-size', `${Math.round(settings.postTextSize * 1.35)}px`);
  root.style.setProperty('--qa-question-size', `${settings.questionTextSize}px`);
  root.style.setProperty('--qa-answer-size', `${settings.answerTextSize}px`);
  root.style.setProperty('--qa-ref-size', `${settings.referenceTextSize}px`);
  root.style.setProperty('--qa-author-size', `${settings.authorWhatsappTextSize}px`);
  root.style.setProperty(
    '--qa-whatsapp-icon-size',
    `${Math.max(14, Math.round(settings.authorWhatsappTextSize * 1.15))}px`
  );

  root.style.setProperty('--qa-bg-color', palette.bgColor);
  root.style.setProperty('--qa-question-color', palette.questionColor);
  root.style.setProperty('--qa-answer-color', palette.answerColor);
  root.style.setProperty('--qa-muted-color', palette.mutedColor);
  root.style.setProperty('--qa-border-color', palette.borderColor);
  root.style.setProperty('--qa-arabic-box-bg', palette.arabicBoxBg);
  root.style.setProperty('--qa-author-color', palette.authorColor);
  root.style.setProperty('--qa-whatsapp-color', palette.whatsappColor);
  root.style.setProperty('--qa-subbtn-bg', palette.badgeBtnBg);
  root.style.setProperty('--qa-subbtn-text', palette.badgeBtnText);

  root.style.setProperty('--qa-card-pad', `${Math.round(28 * bgRatio)}px`);
  root.style.setProperty('--qa-card-gap', `${Math.round(16 * bgRatio)}px`);
  root.style.setProperty('--qa-card-max-w', `${Math.round(960 * bgRatio)}px`);

  root.style.setProperty('--qa-btn-py', `${Math.round(8 * btnRatio)}px`);
  root.style.setProperty('--qa-btn-px', `${Math.round(16 * btnRatio)}px`);
  root.style.setProperty('--qa-btn-font', `${Math.round(13 * btnRatio)}px`);
  root.style.setProperty('--qa-btn-sm-py', `${Math.round(5 * btnRatio)}px`);
  root.style.setProperty('--qa-btn-sm-px', `${Math.round(11 * btnRatio)}px`);
  root.style.setProperty('--qa-btn-sm-font', `${Math.round(12 * btnRatio)}px`);
}
