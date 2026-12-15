import { BOOK_METADATA } from '../data/categories';
import { CorrectOptionKey, IslamicQuestionRecord } from '../types/islamicDb';
import { isDarkHexColor, sanitizeHexColor } from './appearanceSettings';
import { segmentUrduAndArabic } from './arabicTextFormatter';
import { loadEmbeddedFontFacesCss } from './bookExporter';

export const MCQ_TEMPLATE_IMAGE_PATH = '/assets/aistudio/1797277125067_6b7a7116.jpg';
export const MCQ_TEMPLATE_STORAGE_KEY = 'islamic_qa_mcq_social_template_v1';

export type McqTemplateMode = 'given-template' | 'custom-color-card';

export interface McqSocialTemplateSettings {
  templateMode: McqTemplateMode;
  backgroundColor: string;
  tintTemplateBackground: boolean;
  topReferenceSize: number; // 14..30
  questionTextSize: number; // 22..46
  optionTextSize: number; // 18..36
  metaTextSize: number; // 13..24
  ctaTextSize: number; // 14..28
  footerTextSize: number; // 16..30
  showTopReferences: boolean;
  showQuestionIdAndCategory: boolean;
  showHeaderBanner: boolean;
  showCtaBanner: boolean;
  showAuthorFooter: boolean;
  highlightCorrectOption: boolean;
  customCtaText: string;
  customFollowText: string;
}

export const DEFAULT_MCQ_TEMPLATE_SETTINGS: McqSocialTemplateSettings = {
  templateMode: 'given-template',
  backgroundColor: '#0A224D',
  tintTemplateBackground: true,
  topReferenceSize: 18,
  questionTextSize: 32,
  optionTextSize: 25,
  metaTextSize: 17,
  ctaTextSize: 20,
  footerTextSize: 22,
  showTopReferences: true,
  showQuestionIdAndCategory: true,
  showHeaderBanner: true,
  showCtaBanner: true,
  showAuthorFooter: true,
  highlightCorrectOption: false,
  customCtaText: 'اپنا جواب نیچے کمنٹس میں بتائیں اور شیئر کریں! 👇',
  customFollowText: '✨ اس طرح کے دلچسپ سوالات کے لیے ہمیں فالو کیجئے! ✨',
};

export interface McqBackgroundPreset {
  label: string;
  hex: string;
}

export const MCQ_BACKGROUND_PRESETS: McqBackgroundPreset[] = [
  { label: 'ٹیمپلیٹ نیوی', hex: '#0A224D' },
  { label: 'گہرا زمرد سبز', hex: '#064E3B' },
  { label: 'اسلامی سبز', hex: '#14532D' },
  { label: 'شاہی سلیٹی', hex: '#1E293B' },
  { label: 'گہرا عنابی', hex: '#4C0519' },
  { label: 'کریمی کاغذ', hex: '#FBF9F5' },
  { label: 'قدیم مخطوطہ', hex: '#FDF6E3' },
  { label: 'خالص سفید', hex: '#FFFFFF' },
];

export function hasFourMcqOptions(record: Partial<IslamicQuestionRecord> | null | undefined): boolean {
  if (!record) return false;
  const qText = (record.mcqQuestion || '').trim();
  const a = (record.optionA || '').trim();
  const b = (record.optionB || '').trim();
  const c = (record.optionC || '').trim();
  const d = (record.optionD || '').trim();
  return Boolean(qText && a && b && c && d);
}

export function formatTopReferencesText(record: IslamicQuestionRecord): string {
  const parts: string[] = [];
  if (record.quranReference?.trim()) parts.push(`قرآن: ${record.quranReference.trim()}`);
  if (record.hadithReference?.trim()) parts.push(`حدیث: ${record.hadithReference.trim()}`);
  if (record.hanafiFiqhReference?.trim()) parts.push(`فقہ: ${record.hanafiFiqhReference.trim()}`);
  if (parts.length === 0) {
    parts.push(`ماخذ: ${record.rulingBasis || 'مستند اسلامی کتب'}`);
  }
  return parts.join('  ·  ');
}

function clampNum(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function normalizeMcqTemplateSettings(
  raw: Partial<McqSocialTemplateSettings> | null | undefined
): McqSocialTemplateSettings {
  if (!raw) return DEFAULT_MCQ_TEMPLATE_SETTINGS;
  return {
    templateMode:
      raw.templateMode === 'custom-color-card' ? 'custom-color-card' : 'given-template',
    backgroundColor: sanitizeHexColor(
      raw.backgroundColor,
      DEFAULT_MCQ_TEMPLATE_SETTINGS.backgroundColor
    ),
    tintTemplateBackground:
      raw.tintTemplateBackground !== undefined
        ? Boolean(raw.tintTemplateBackground)
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.tintTemplateBackground,
    topReferenceSize: clampNum(
      Number(raw.topReferenceSize),
      14,
      30,
      DEFAULT_MCQ_TEMPLATE_SETTINGS.topReferenceSize
    ),
    questionTextSize: clampNum(
      Number(raw.questionTextSize),
      22,
      46,
      DEFAULT_MCQ_TEMPLATE_SETTINGS.questionTextSize
    ),
    optionTextSize: clampNum(
      Number(raw.optionTextSize),
      18,
      36,
      DEFAULT_MCQ_TEMPLATE_SETTINGS.optionTextSize
    ),
    metaTextSize: clampNum(
      Number(raw.metaTextSize),
      13,
      24,
      DEFAULT_MCQ_TEMPLATE_SETTINGS.metaTextSize
    ),
    ctaTextSize: clampNum(
      Number(raw.ctaTextSize),
      14,
      28,
      DEFAULT_MCQ_TEMPLATE_SETTINGS.ctaTextSize
    ),
    footerTextSize: clampNum(
      Number(raw.footerTextSize),
      16,
      30,
      DEFAULT_MCQ_TEMPLATE_SETTINGS.footerTextSize
    ),
    showTopReferences:
      raw.showTopReferences !== undefined
        ? Boolean(raw.showTopReferences)
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.showTopReferences,
    showQuestionIdAndCategory:
      raw.showQuestionIdAndCategory !== undefined
        ? Boolean(raw.showQuestionIdAndCategory)
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.showQuestionIdAndCategory,
    showHeaderBanner:
      raw.showHeaderBanner !== undefined
        ? Boolean(raw.showHeaderBanner)
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.showHeaderBanner,
    showCtaBanner:
      raw.showCtaBanner !== undefined
        ? Boolean(raw.showCtaBanner)
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.showCtaBanner,
    showAuthorFooter:
      raw.showAuthorFooter !== undefined
        ? Boolean(raw.showAuthorFooter)
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.showAuthorFooter,
    highlightCorrectOption:
      raw.highlightCorrectOption !== undefined
        ? Boolean(raw.highlightCorrectOption)
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.highlightCorrectOption,
    customCtaText:
      typeof raw.customCtaText === 'string' && raw.customCtaText.trim()
        ? raw.customCtaText
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.customCtaText,
    customFollowText:
      typeof raw.customFollowText === 'string' && raw.customFollowText.trim()
        ? raw.customFollowText
        : DEFAULT_MCQ_TEMPLATE_SETTINGS.customFollowText,
  };
}

export function loadMcqTemplateSettings(): McqSocialTemplateSettings {
  try {
    const raw = localStorage.getItem(MCQ_TEMPLATE_STORAGE_KEY);
    if (!raw) return DEFAULT_MCQ_TEMPLATE_SETTINGS;
    return normalizeMcqTemplateSettings(JSON.parse(raw) as Partial<McqSocialTemplateSettings>);
  } catch {
    return DEFAULT_MCQ_TEMPLATE_SETTINGS;
  }
}

export function saveMcqTemplateSettings(
  settings: McqSocialTemplateSettings
): McqSocialTemplateSettings {
  const normalized = normalizeMcqTemplateSettings(settings);
  try {
    localStorage.setItem(MCQ_TEMPLATE_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }
  return normalized;
}

// =============================================================================
// Canvas Mixed Urdu + Arabic Typography Helpers
// =============================================================================

interface StyledRun {
  text: string;
  isArabic: boolean;
  width: number;
}
type StyledLine = StyledRun[];

function mergeRuns(
  ctx: CanvasRenderingContext2D,
  tokens: Array<{ text: string; isArabic: boolean; width: number }>,
  urduFont: string,
  arabicFont: string
): StyledLine {
  const runs: StyledRun[] = [];
  for (const tok of tokens) {
    const prev = runs[runs.length - 1];
    if (prev && prev.isArabic === tok.isArabic) {
      prev.text += tok.text;
    } else {
      runs.push({ text: tok.text, isArabic: tok.isArabic, width: 0 });
    }
  }
  for (const r of runs) {
    ctx.font = r.isArabic ? arabicFont : urduFont;
    r.width = ctx.measureText(r.text).width;
  }
  return runs;
}

function wrapMixedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  urduFont: string,
  arabicFont: string
): StyledLine[] {
  const segments = segmentUrduAndArabic(text);
  const rawTokens: Array<{ text: string; isArabic: boolean; width: number }> = [];

  for (const seg of segments) {
    ctx.font = seg.isArabic ? arabicFont : urduFont;
    const parts = seg.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      rawTokens.push({
        text: part,
        isArabic: seg.isArabic,
        width: ctx.measureText(part).width,
      });
    }
  }

  const lines: StyledLine[] = [];
  let curTokens: Array<{ text: string; isArabic: boolean; width: number }> = [];
  let curWidth = 0;

  for (const tok of rawTokens) {
    const isSpace = /^\s+$/.test(tok.text);
    if (curTokens.length === 0 && isSpace) continue;

    if (curWidth + tok.width <= maxWidth || curTokens.length === 0) {
      curTokens.push(tok);
      curWidth += tok.width;
    } else {
      while (curTokens.length > 0 && /^\s+$/.test(curTokens[curTokens.length - 1].text)) {
        curTokens.pop();
      }
      if (curTokens.length > 0) {
        lines.push(mergeRuns(ctx, curTokens, urduFont, arabicFont));
      }
      curTokens = isSpace ? [] : [tok];
      curWidth = isSpace ? 0 : tok.width;
    }
  }

  while (curTokens.length > 0 && /^\s+$/.test(curTokens[curTokens.length - 1].text)) {
    curTokens.pop();
  }
  if (curTokens.length > 0) {
    lines.push(mergeRuns(ctx, curTokens, urduFont, arabicFont));
  }
  return lines;
}

function drawCenteredMixedLines(
  ctx: CanvasRenderingContext2D,
  lines: StyledLine[],
  centerX: number,
  centerY: number,
  lineHeight: number,
  urduFont: string,
  arabicFont: string,
  color: string
): void {
  if (lines.length === 0) return;
  ctx.fillStyle = color;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  const totalH = (lines.length - 1) * lineHeight;
  let y = centerY - totalH / 2;

  for (const line of lines) {
    const totalW = line.reduce((acc, r) => acc + r.width, 0);
    let cursorX = centerX + totalW / 2;
    for (const run of line) {
      ctx.font = run.isArabic ? arabicFont : urduFont;
      ctx.fillText(run.text, cursorX, y);
      cursorX -= run.width;
    }
    y += lineHeight;
  }
}

function fitAndDrawMixedInBox(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  boxWidth: number,
  boxHeight: number,
  preferredPx: number,
  minPx: number,
  color: string,
  urduFamily: string,
  arabicFamily: string,
  weight: '400' | '700' = '700',
  lineMult = 1.48
): void {
  let chosenLines: StyledLine[] = [];
  let chosenUrduFont = `${weight} ${preferredPx}px ${urduFamily}`;
  let chosenArabicFont = `400 ${Math.round(preferredPx * 0.92)}px ${arabicFamily}`;
  let chosenLineH = Math.round(preferredPx * lineMult);

  for (let px = preferredPx; px >= minPx; px -= 1) {
    const uFont = `${weight} ${px}px ${urduFamily}`;
    const aFont = `400 ${Math.round(px * 0.92)}px ${arabicFamily}`;
    const lH = Math.round(px * lineMult);
    const lines = wrapMixedLines(ctx, text, boxWidth, uFont, aFont);
    chosenLines = lines;
    chosenUrduFont = uFont;
    chosenArabicFont = aFont;
    chosenLineH = lH;

    if (lines.length * lH <= boxHeight) {
      break;
    }
  }

  drawCenteredMixedLines(
    ctx,
    chosenLines,
    centerX,
    centerY,
    chosenLineH,
    chosenUrduFont,
    chosenArabicFont,
    color
  );
}

// =============================================================================
// Template Image Cache & Smart Backdrop Recoloring
// =============================================================================

let cachedTemplateImgPromise: Promise<HTMLImageElement | null> | null = null;

function loadTemplateImage(): Promise<HTMLImageElement | null> {
  if (!cachedTemplateImgPromise) {
    cachedTemplateImgPromise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = MCQ_TEMPLATE_IMAGE_PATH;
    });
  }
  return cachedTemplateImgPromise;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = sanitizeHexColor(hex, '#0A224D').slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function createRecoloredTemplateCanvas(
  img: HTMLImageElement,
  targetHex: string
): HTMLCanvasElement {
  const w = img.naturalWidth || 736;
  const h = img.naturalHeight || 1317;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const oCtx = off.getContext('2d');
  if (!oCtx) return off;
  oCtx.drawImage(img, 0, 0, w, h);

  const normalizedHex = sanitizeHexColor(targetHex, '#0A224D');
  if (normalizedHex === '#0A224D') {
    return off;
  }

  const [tr, tg, tb] = hexToRgb(normalizedHex);
  const imgData = oCtx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Compute subtle shade ratio relative to original navy (~12, 34, 77 -> lum ~ 0.13)
  const targetLum = (0.2126 * tr + 0.7152 * tg + 0.0722 * tb) / 255;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);

    // Target navy-blue backdrop pixels while preserving warm gold, sky stars, Kaaba, Quran, Madinah dome
    const isNavyBackdrop = b > r + 12 && b >= g + 4 && maxC < 155 && minC < 95;
    if (isNavyBackdrop) {
      const origLum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      // Preserve starry radial highlight / subtle vignette around target background color
      const rel = Math.max(0.55, Math.min(1.45, origLum / 0.13));
      if (targetLum > 0.55) {
        // Light custom background: lift gently while keeping clean contrast with gold borders
        const shade = Math.max(0.84, Math.min(1.04, 0.9 + (origLum - 0.13) * 0.5));
        d[i] = Math.min(255, Math.round(tr * shade));
        d[i + 1] = Math.min(255, Math.round(tg * shade));
        d[i + 2] = Math.min(255, Math.round(tb * shade));
      } else {
        d[i] = Math.min(255, Math.round(tr * rel));
        d[i + 1] = Math.min(255, Math.round(tg * rel));
        d[i + 2] = Math.min(255, Math.round(tb * rel));
      }
    }
  }

  oCtx.putImageData(imgData, 0, 0);
  return off;
}

async function ensureCanvasFonts(): Promise<void> {
  if (!('fonts' in document)) return;
  await Promise.allSettled([
    document.fonts.load('400 32px "Jameel Noori Nastaleeq Regular"'),
    document.fonts.load('400 32px "Uthmani Taha Naskh"'),
  ]);
  await document.fonts.ready;
}

function drawWhatsappBadge(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number
): void {
  ctx.save();
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, radius * 0.14);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.62, 0.35 * Math.PI, 2.15 * Math.PI);
  ctx.stroke();

  // Phone handset arc inside circle
  ctx.lineWidth = Math.max(2.2, radius * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(centerX + radius * 0.1, centerY - radius * 0.1, radius * 0.34, Math.PI * 0.2, Math.PI * 1.12);
  ctx.stroke();
  ctx.restore();
}

// =============================================================================
// Main 4-Option Social Media Post Canvas Renderer (HD 1104 x 1976)
// =============================================================================

export async function renderMcqTemplateCanvasDataUrl(
  question: IslamicQuestionRecord,
  settings: McqSocialTemplateSettings
): Promise<string | null> {
  if (!hasFourMcqOptions(question)) return null;
  await ensureCanvasFonts();

  const W = 1104; // 1.5x of 736
  const H = 1976; // 1.5x of 1317
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const urduFamily = `'Jameel Noori Nastaleeq Regular', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', serif`;
  const arabicFamily = `'Uthmani Taha Naskh', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif`;
  const uiFamily = `'Plus Jakarta Sans', 'IBM Plex Mono', sans-serif`;

  const bgHex = sanitizeHexColor(settings.backgroundColor, '#0A224D');
  const isBgDark = isDarkHexColor(bgHex);
  const panelTextColor = isBgDark ? '#FFFFFF' : '#0F172A';
  const refLabelGold = isBgDark ? '#FDE68A' : '#14532D';

  const templateImg =
    settings.templateMode === 'given-template' ? await loadTemplateImage() : null;

  if (templateImg) {
    // 1. Draw given template (with optional navy backdrop recoloring)
    const sourceCanvas = settings.tintTemplateBackground
      ? createRecoloredTemplateCanvas(templateImg, bgHex)
      : templateImg;
    ctx.drawImage(sourceCanvas, 0, 0, W, H);

    // 2. Mask Top Left ID pill (0..17.6%, 0..3.6%) & Top Right Category pill (70.8%..100%, 0..3.6%)
    const [tr, tg, tb] = hexToRgb(settings.tintTemplateBackground ? bgHex : '#0A224D');
    const darkPillFill = isBgDark ? `rgba(${Math.max(4, tr - 8)}, ${Math.max(10, tg - 8)}, ${Math.max(18, tb - 8)}, 0.96)` : 'rgba(255, 255, 255, 0.94)';
    const pillText = isBgDark ? '#F8FAFC' : '#14532D';

    if (settings.showQuestionIdAndCategory) {
      // Mask left pill interior
      ctx.fillStyle = darkPillFill;
      ctx.beginPath();
      ctx.roundRect(0, 0, W * 0.168, H * 0.0325, [0, 0, 18, 0]);
      ctx.fill();

      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pillText;
      ctx.font = `700 ${Math.round(settings.metaTextSize * 1.28)}px ${uiFamily}`;
      ctx.fillText(question.id, W * 0.084, H * 0.017);

      // Mask right pill interior
      ctx.fillStyle = darkPillFill;
      ctx.beginPath();
      ctx.roundRect(W * 0.716, 0, W * 0.284, H * 0.0325, [0, 0, 0, 18]);
      ctx.fill();

      const catLabel = `${question.subcategory} · درجہ: ${question.difficultyLevel}`;
      fitAndDrawMixedInBox(
        ctx,
        catLabel,
        W * 0.858,
        H * 0.017,
        W * 0.258,
        H * 0.028,
        Math.round(settings.metaTextSize * 1.25),
        13,
        pillText,
        urduFamily,
        arabicFamily,
        '700',
        1.25
      );
    } else {
      // Cleanly cover the baked pills if user disables ID & Category
      ctx.fillStyle = darkPillFill;
      ctx.fillRect(0, 0, W * 0.175, H * 0.036);
      ctx.fillRect(W * 0.71, 0, W * 0.29, H * 0.036);
    }

    // 3. TOP REFERENCES BANNER (Prominent at Top of Every Post!)
    if (settings.showTopReferences) {
      const refText = formatTopReferencesText(question);
      const refBoxX = W * 0.188;
      const refBoxW = W * 0.624;
      const refBoxY = H * 0.008;
      const refBoxH = Math.max(H * 0.062, Math.round(settings.topReferenceSize * 4.4));

      ctx.save();
      ctx.fillStyle = isBgDark
        ? `rgba(${Math.max(5, tr - 6)}, ${Math.max(14, tg - 6)}, ${Math.max(28, tb - 6)}, 0.88)`
        : 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(refBoxX, refBoxY, refBoxW, refBoxH, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      fitAndDrawMixedInBox(
        ctx,
        `حوالہ جات: ${refText}`,
        W * 0.5,
        refBoxY + refBoxH / 2,
        refBoxW - 28,
        refBoxH - 12,
        Math.round(settings.topReferenceSize * 1.28),
        14,
        refLabelGold,
        urduFamily,
        arabicFamily,
        '700',
        1.38
      );
    }

    // 4. Mask & Fill Central Ornate Question Box Interior (0.168..0.832, 0.264..0.428)
    const qBoxX = W * 0.168;
    const qBoxY = H * 0.264;
    const qBoxW = W * 0.664;
    const qBoxH = H * 0.164;

    ctx.save();
    if (settings.backgroundColor === '#0A224D') {
      const qGrad = ctx.createLinearGradient(0, qBoxY, 0, qBoxY + qBoxH);
      qGrad.addColorStop(0, '#0B2351');
      qGrad.addColorStop(0.5, '#0F2E66');
      qGrad.addColorStop(1, '#091E46');
      ctx.fillStyle = qGrad;
    } else {
      ctx.fillStyle = bgHex;
    }
    ctx.beginPath();
    ctx.roundRect(qBoxX, qBoxY, qBoxW, qBoxH, 14);
    ctx.fill();

    // Subtle crisp inner hairline frame for clean polish
    ctx.strokeStyle = isBgDark ? 'rgba(212, 175, 55, 0.35)' : 'rgba(20, 83, 45, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    if (!settings.showHeaderBanner) {
      // Optional mask if user hides "آج کا سوال" header pill
      ctx.fillStyle = isBgDark ? bgHex : '#0A224D';
      ctx.beginPath();
      ctx.roundRect(W * 0.365, H * 0.203, W * 0.27, H * 0.044, 16);
      ctx.fill();
    }

    // Draw Dynamic Question inside Central Box
    fitAndDrawMixedInBox(
      ctx,
      question.mcqQuestion.trim(),
      W * 0.5,
      qBoxY + qBoxH / 2,
      qBoxW - 44,
      qBoxH - 26,
      Math.round(settings.questionTextSize * 1.48),
      20,
      panelTextColor,
      urduFamily,
      arabicFamily,
      '700',
      1.5
    );

    // 5. Render the 4 Options in the 4 Gold Plaques (preserving numbers 1..4 & borders)
    const optionKeys: CorrectOptionKey[] = ['A', 'B', 'C', 'D'];
    const optionTexts = [question.optionA, question.optionB, question.optionC, question.optionD];
    const optionCentersY = [H * 0.511, H * 0.606, H * 0.702, H * 0.798];
    const optX = W * 0.302;
    const optW = W * 0.484;
    const optH = H * 0.055;

    for (let i = 0; i < 4; i++) {
      const cy = optionCentersY[i];
      const oy = cy - optH / 2;
      const isCorrect =
        settings.highlightCorrectOption && question.correctOption === optionKeys[i];

      ctx.save();
      const barGrad = ctx.createLinearGradient(optX, 0, optX + optW, 0);
      if (isCorrect) {
        barGrad.addColorStop(0, '#15803D');
        barGrad.addColorStop(0.5, '#16A34A');
        barGrad.addColorStop(1, '#14532D');
      } else {
        barGrad.addColorStop(0, '#DAA44E');
        barGrad.addColorStop(0.45, '#F6CE66');
        barGrad.addColorStop(1, '#CD943A');
      }
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(optX, oy, optW, optH, 10);
      ctx.fill();
      ctx.restore();

      const optTextColor = isCorrect ? '#FFFFFF' : '#111827';
      const label = isCorrect ? `${optionTexts[i].trim()}  ✓` : optionTexts[i].trim();

      fitAndDrawMixedInBox(
        ctx,
        label,
        optX + optW / 2,
        cy,
        optW - 28,
        optH - 10,
        Math.round(settings.optionTextSize * 1.44),
        18,
        optTextColor,
        urduFamily,
        arabicFamily,
        '700',
        1.35
      );
    }

    // 6. CTA Pill & Follow Line (0.862..0.946)
    const ctaPillFill = isBgDark
      ? settings.tintTemplateBackground && settings.backgroundColor !== '#0A224D'
        ? bgHex
        : '#081D45'
      : '#FFFFFF';
    if (settings.showCtaBanner) {
      ctx.save();
      ctx.fillStyle = ctaPillFill;
      ctx.beginPath();
      ctx.roundRect(W * 0.175, H * 0.864, W * 0.65, H * 0.038, 12);
      ctx.fill();
      ctx.restore();

      fitAndDrawMixedInBox(
        ctx,
        settings.customCtaText,
        W * 0.5,
        H * 0.883,
        W * 0.62,
        H * 0.032,
        Math.round(settings.ctaTextSize * 1.32),
        14,
        isBgDark ? '#FFFFFF' : '#14532D',
        urduFamily,
        arabicFamily,
        '700',
        1.25
      );

      ctx.save();
      ctx.fillStyle = settings.tintTemplateBackground ? bgHex : '#081D45';
      ctx.fillRect(W * 0.18, H * 0.916, W * 0.64, H * 0.034);
      ctx.restore();

      fitAndDrawMixedInBox(
        ctx,
        settings.customFollowText,
        W * 0.5,
        H * 0.933,
        W * 0.62,
        H * 0.03,
        Math.round(settings.ctaTextSize * 1.15),
        13,
        isBgDark ? '#FDE68A' : '#14532D',
        urduFamily,
        arabicFamily,
        '700',
        1.25
      );
    } else {
      ctx.fillStyle = settings.tintTemplateBackground ? bgHex : '#081D45';
      ctx.fillRect(W * 0.11, H * 0.85, W * 0.78, H * 0.1);
    }

    // 7. Bottom Footer: Author (Right) + WhatsApp Icon & Number (Left)
    ctx.save();
    ctx.fillStyle = isBgDark
      ? settings.tintTemplateBackground && settings.backgroundColor !== '#0A224D'
        ? bgHex
        : '#061533'
      : '#FFFFFF';
    ctx.fillRect(0, H * 0.961, W, H * 0.039);
    ctx.restore();

    if (settings.showAuthorFooter) {
      const fY = H * 0.9805;
      const authorPx = Math.round(settings.footerTextSize * 1.38);
      const waPx = Math.round(settings.footerTextSize * 1.24);
      const waRadius = Math.max(16, Math.round(settings.footerTextSize * 0.88));

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isBgDark ? '#F8FAFC' : '#14532D';
      ctx.font = `700 ${authorPx}px ${urduFamily}`;
      ctx.fillText(BOOK_METADATA.author, W * 0.968, fY);

      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = isBgDark ? '#FFFFFF' : '#14532D';
      ctx.font = `700 ${waPx}px ${uiFamily}`;
      ctx.fillText(BOOK_METADATA.whatsapp, W * 0.036, fY + 1);

      const numWidth = ctx.measureText(BOOK_METADATA.whatsapp).width;
      drawWhatsappBadge(ctx, W * 0.036 + numWidth + waRadius + 14, fY, waRadius);
    }

    return canvas.toDataURL('image/png');
  }

  // ===========================================================================
  // Fallback / Custom Solid Background Color Card Mode (1104 x 1976)
  // ===========================================================================
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, W, H);

  if (isBgDark) {
    const rad = ctx.createRadialGradient(W / 2, H * 0.38, 60, W / 2, H * 0.45, H * 0.6);
    rad.addColorStop(0, 'rgba(255,255,255,0.07)');
    rad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);
  }

  // Ornamental Double Frame
  const framePrimary = isBgDark ? '#D4AF37' : '#14532D';
  const frameGold = '#B48A3E';
  ctx.strokeStyle = framePrimary;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = frameGold;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Top ID & Category Row
  if (settings.showQuestionIdAndCategory) {
    ctx.fillStyle = isBgDark ? 'rgba(255,255,255,0.09)' : '#F3F7F4';
    ctx.strokeStyle = frameGold;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(54, 52, W - 108, 64, 12);
    ctx.fill();
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isBgDark ? '#FDE68A' : '#14532D';
    ctx.font = `700 ${Math.round(settings.metaTextSize * 1.32)}px ${uiFamily}`;
    ctx.fillText(question.id, 80, 84);

    fitAndDrawMixedInBox(
      ctx,
      `${question.mainCategory} · ${question.subcategory} · درجہ: ${question.difficultyLevel}`,
      W * 0.58,
      84,
      W * 0.66,
      50,
      Math.round(settings.metaTextSize * 1.25),
      13,
      isBgDark ? '#F8FAFC' : '#1C1917',
      urduFamily,
      arabicFamily,
      '700',
      1.25
    );
  }

  // Top References Block (Always at the Top!)
  let nextTopY = settings.showQuestionIdAndCategory ? 136 : 56;
  if (settings.showTopReferences) {
    const refH = Math.max(122, Math.round(settings.topReferenceSize * 6.2));
    ctx.fillStyle = isBgDark ? 'rgba(212, 175, 55, 0.13)' : '#FDF6E3';
    ctx.strokeStyle = frameGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(54, nextTopY, W - 108, refH, 14);
    ctx.fill();
    ctx.stroke();

    fitAndDrawMixedInBox(
      ctx,
      `مستند حوالہ جات: ${formatTopReferencesText(question)}`,
      W / 2,
      nextTopY + refH / 2,
      W - 156,
      refH - 22,
      Math.round(settings.topReferenceSize * 1.35),
      15,
      refLabelGold,
      urduFamily,
      arabicFamily,
      '700',
      1.42
    );
    nextTopY += refH + 28;
  }

  // "آج کا سوال" Banner
  if (settings.showHeaderBanner) {
    ctx.fillStyle = isBgDark ? '#0B2351' : '#14532D';
    ctx.strokeStyle = frameGold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(W * 0.31, nextTopY, W * 0.38, 78, 39);
    ctx.fill();
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 38px ${urduFamily}`;
    ctx.fillText('آج کا سوال', W / 2, nextTopY + 39);
    nextTopY += 102;
  }

  // Question Panel
  const qPanelH = 340;
  ctx.fillStyle = isBgDark ? 'rgba(255,255,255,0.06)' : '#F8FAF8';
  ctx.strokeStyle = frameGold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(54, nextTopY, W - 108, qPanelH, 20);
  ctx.fill();
  ctx.stroke();

  fitAndDrawMixedInBox(
    ctx,
    question.mcqQuestion.trim(),
    W / 2,
    nextTopY + qPanelH / 2,
    W - 172,
    qPanelH - 44,
    Math.round(settings.questionTextSize * 1.52),
    20,
    panelTextColor,
    urduFamily,
    arabicFamily,
    '700',
    1.5
  );

  nextTopY += qPanelH + 44;

  // 4 Numbered Gold Option Plaques
  const optionKeys: CorrectOptionKey[] = ['A', 'B', 'C', 'D'];
  const optionTexts = [question.optionA, question.optionB, question.optionC, question.optionD];
  const optH = 128;
  const optGap = 32;

  for (let i = 0; i < 4; i++) {
    const oy = nextTopY + i * (optH + optGap);
    const isCorrect =
      settings.highlightCorrectOption && question.correctOption === optionKeys[i];

    const grad = ctx.createLinearGradient(88, 0, W - 88, 0);
    if (isCorrect) {
      grad.addColorStop(0, '#15803D');
      grad.addColorStop(0.5, '#16A34A');
      grad.addColorStop(1, '#14532D');
    } else {
      grad.addColorStop(0, '#DAA44E');
      grad.addColorStop(0.5, '#F6CE66');
      grad.addColorStop(1, '#CD943A');
    }

    ctx.fillStyle = grad;
    ctx.strokeStyle = isBgDark ? '#FDE68A' : '#14532D';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(88, oy, W - 176, optH, 24);
    ctx.fill();
    ctx.stroke();

    // Number badge 1..4 on left
    const badgeX = 160;
    const badgeY = oy + optH / 2;
    ctx.fillStyle = isCorrect ? '#064E3B' : '#0A224D';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 44px ${uiFamily}`;
    ctx.fillText(String(i + 1), badgeX, badgeY + 2);

    const optTextColor = isCorrect ? '#FFFFFF' : '#111827';
    const optLabel = isCorrect ? `${optionTexts[i].trim()}  ✓` : optionTexts[i].trim();

    fitAndDrawMixedInBox(
      ctx,
      optLabel,
      W * 0.56,
      badgeY,
      W * 0.64,
      optH - 22,
      Math.round(settings.optionTextSize * 1.46),
      18,
      optTextColor,
      urduFamily,
      arabicFamily,
      '700',
      1.35
    );
  }

  // CTA Area
  if (settings.showCtaBanner) {
    const ctaY = H - 295;
    ctx.fillStyle = isBgDark ? 'rgba(255,255,255,0.08)' : '#F3F7F4';
    ctx.strokeStyle = frameGold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(120, ctaY, W - 240, 86, 43);
    ctx.fill();
    ctx.stroke();

    fitAndDrawMixedInBox(
      ctx,
      settings.customCtaText,
      W / 2,
      ctaY + 43,
      W - 300,
      68,
      Math.round(settings.ctaTextSize * 1.32),
      14,
      isBgDark ? '#FFFFFF' : '#14532D',
      urduFamily,
      arabicFamily,
      '700',
      1.25
    );

    fitAndDrawMixedInBox(
      ctx,
      settings.customFollowText,
      W / 2,
      ctaY + 124,
      W - 200,
      46,
      Math.round(settings.ctaTextSize * 1.15),
      13,
      refLabelGold,
      urduFamily,
      arabicFamily,
      '700',
      1.25
    );
  }

  // Bottom Author + WhatsApp Footer
  if (settings.showAuthorFooter) {
    const footerTop = H - 104;
    ctx.strokeStyle = frameGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, footerTop);
    ctx.lineTo(W - 48, footerTop);
    ctx.stroke();

    const fY = H - 62;
    const authorPx = Math.round(settings.footerTextSize * 1.38);
    const waPx = Math.round(settings.footerTextSize * 1.24);
    const waRadius = Math.max(16, Math.round(settings.footerTextSize * 0.88));

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isBgDark ? '#F8FAFC' : '#14532D';
    ctx.font = `700 ${authorPx}px ${urduFamily}`;
    ctx.fillText(BOOK_METADATA.author, W - 56, fY);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = isBgDark ? '#FFFFFF' : '#15803D';
    ctx.font = `700 ${waPx}px ${uiFamily}`;
    ctx.fillText(BOOK_METADATA.whatsapp, 56, fY + 1);

    const numWidth = ctx.measureText(BOOK_METADATA.whatsapp).width;
    drawWhatsappBadge(ctx, 56 + numWidth + waRadius + 14, fY, waRadius);
  }

  return canvas.toDataURL('image/png');
}

export function triggerMcqImageDownload(dataUrl: string, questionId: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${questionId}-4option-social-post.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// =============================================================================
// Self-Contained HTML Template Export (with Embedded Nastaliq/Arabic Fonts)
// =============================================================================

export async function exportMcqTemplatesAsHtml(
  questions: IslamicQuestionRecord[],
  settings: McqSocialTemplateSettings,
  filenameSlug: string
): Promise<void> {
  const eligible = questions.filter(hasFourMcqOptions);
  if (eligible.length === 0) return;

  const embeddedFontsCss = await loadEmbeddedFontFacesCss();
  const renderedDataUrls: Array<{ id: string; url: string }> = [];

  for (const q of eligible) {
    const url = await renderMcqTemplateCanvasDataUrl(q, settings);
    if (url) {
      renderedDataUrls.push({ id: q.id, url });
    }
  }

  const cardsHtml = renderedDataUrls
    .map(
      (item, idx) => `
      <section class="post-sheet">
        <div class="post-caption no-print">#${idx + 1} · ${item.id}</div>
        <img src="${item.url}" alt="${item.id} 4-Option Social Media Post" />
      </section>
    `
    )
    .join('\n');

  const html = `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${BOOK_METADATA.title} - 4 آپشن سوشل میڈیا پوسٹس (${renderedDataUrls.length})</title>
  <style>
    ${embeddedFontsCss}
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px 12px;
      background: #EFECE4;
      font-family: 'Jameel Noori Nastaleeq Regular', 'Jameel Noori Nastaleeq', sans-serif;
      direction: rtl;
    }
    .toolbar {
      max-width: 780px;
      margin: 0 auto 20px;
      padding: 12px 18px;
      background: #FFFFFF;
      border: 1px solid #D6D0C4;
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .print-btn {
      background: #14532D;
      color: #FFFFFF;
      border: none;
      border-radius: 8px;
      padding: 8px 18px;
      font-family: inherit;
      font-size: 16px;
      cursor: pointer;
    }
    .grid {
      max-width: 1120px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 20px;
    }
    .post-sheet {
      background: #FFFFFF;
      border: 1px solid #D6D0C4;
      border-radius: 12px;
      padding: 10px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .post-caption {
      font-family: monospace;
      font-size: 12px;
      color: #57534E;
      margin-bottom: 6px;
      text-align: left;
    }
    .post-sheet img {
      width: 100%;
      height: auto;
      display: block;
      border-radius: 8px;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .no-print { display: none !important; }
      .grid { display: block; }
      .post-sheet {
        border: none;
        padding: 0;
        margin: 0 auto;
        max-width: 158mm;
        page-break-after: always;
        break-after: page;
      }
      .post-sheet:last-child { page-break-after: auto; break-after: auto; }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <span>کل 4 آپشن سوشل میڈیا پوسٹس: ${renderedDataUrls.length} · ${BOOK_METADATA.author}</span>
    <button class="print-btn" onclick="window.print()">پرنٹ / PDF محفوظ کریں</button>
  </div>
  <main class="grid">
    ${cardsHtml}
  </main>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameSlug}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
