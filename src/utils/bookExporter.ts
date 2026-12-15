import { AUTHOR_FOREWORD_PAGES } from '../data/authorForewordPages';
import { AUTHENTIC_SOURCES, BOOK_METADATA, CATEGORIES } from '../data/categories';
import { IslamicQuestionRecord } from '../types/islamicDb';
import {
  AppearanceSettings,
  getContrastPalette,
  loadAppearanceSettings,
} from './appearanceSettings';
import { segmentUrduAndArabic } from './arabicTextFormatter';

import {
  BookPage,
  getMarginMm,
  paginateBookForA4,
} from './bookPagination';

export type BookQuestionsPerPageMode = 'auto-3-4' | '3' | '4';
export type BookMarginPreset = 'compact' | 'standard' | 'wide';
export type SocialPostRatio = 'auto' | '4:5' | '9:16';

export interface PageExportSettings {
  includeChapterHeader: boolean;
  includeArabicAndTranslation: boolean;
  includeReferences: boolean;
  includeExplanation: boolean;
  includeAuthorWhatsappFooter: boolean;
  oneQuestionPerPageInPrint: boolean;
  templateTextAlign: 'right' | 'center';
  templateContentScale: number; // 80..125
  templateLineSpacing: 'compact' | 'normal' | 'relaxed';
  socialPostRatio: SocialPostRatio;
  bookQuestionsPerPage: BookQuestionsPerPageMode;
  bookMarginPreset: BookMarginPreset;
  bookPrintFontScale: number; // 80..115
  bookPrintLineSpacing: 'compact' | 'normal';
  bookIncludeCover: boolean;
  bookIncludePreface: boolean;
  bookIncludeToc: boolean;
  bookIncludeSources: boolean;
  bookStartChapterOnNewPage: boolean;
}

const EXPORT_SETTINGS_STORAGE_KEY = 'islamic_qa_export_settings_v2';

export const DEFAULT_EXPORT_SETTINGS: PageExportSettings = {
  includeChapterHeader: true,
  includeArabicAndTranslation: true,
  includeReferences: true,
  includeExplanation: true,
  includeAuthorWhatsappFooter: true,
  oneQuestionPerPageInPrint: false,
  templateTextAlign: 'right',
  templateContentScale: 100,
  templateLineSpacing: 'normal',
  socialPostRatio: 'auto',
  bookQuestionsPerPage: 'auto-3-4',
  bookMarginPreset: 'standard',
  bookPrintFontScale: 100,
  bookPrintLineSpacing: 'normal',
  bookIncludeCover: true,
  bookIncludePreface: true,
  bookIncludeToc: true,
  bookIncludeSources: true,
  bookStartChapterOnNewPage: true,
};

export function loadExportSettings(): PageExportSettings {
  try {
    const raw =
      localStorage.getItem(EXPORT_SETTINGS_STORAGE_KEY) ||
      localStorage.getItem('islamic_qa_export_settings_v1');
    if (!raw) return DEFAULT_EXPORT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PageExportSettings>;
    return {
      ...DEFAULT_EXPORT_SETTINGS,
      ...parsed,
      oneQuestionPerPageInPrint: false,
      socialPostRatio: parsed.socialPostRatio || 'auto',
      bookStartChapterOnNewPage:
        parsed.bookStartChapterOnNewPage !== undefined
          ? parsed.bookStartChapterOnNewPage
          : true,
    };
  } catch {
    return DEFAULT_EXPORT_SETTINGS;
  }
}

export function saveExportSettings(settings: PageExportSettings): void {
  try {
    localStorage.setItem(EXPORT_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineArabicHtml(text: string): string {
  const segments = segmentUrduAndArabic(text);
  return segments
    .map((seg) =>
      seg.isArabic
        ? `<span class="inline-arabic" dir="rtl" lang="ar">${escapeHtml(seg.text)}</span>`
        : escapeHtml(seg.text)
    )
    .join('');
}

function formatInlineArabicWordHtml(text: string): string {
  const segments = segmentUrduAndArabic(text);
  return segments
    .map((seg) =>
      seg.isArabic
        ? `<span dir="rtl" lang="ar" style="font-family:'Uthmani Taha Naskh','KFGQPC Uthmanic Script HAFS','Amiri',serif;">${escapeHtml(seg.text)}</span>`
        : escapeHtml(seg.text)
    )
    .join('');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function triggerDataUrlDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

async function fetchAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('read failed'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

let cachedFontFacesPromise: Promise<string> | null = null;

export async function loadEmbeddedFontFacesCss(): Promise<string> {
  if (!cachedFontFacesPromise) {
    cachedFontFacesPromise = (async () => {
      const [jameelDataUrl, uthmaniDataUrl] = await Promise.all([
        fetchAsDataUrl('/fonts/JameelNooriNastaleeq.woff2'),
        fetchAsDataUrl('/fonts/UthmanicHafs.woff2'),
      ]);

      const blocks: string[] = [];
      if (jameelDataUrl) {
        blocks.push(`
@font-face {
  font-family: 'Jameel Noori Nastaleeq Regular';
  src: url('${jameelDataUrl}') format('woff2'), local('Jameel Noori Nastaleeq Regular'), local('Jameel Noori Nastaleeq');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}`);
      }
      if (uthmaniDataUrl) {
        blocks.push(`
@font-face {
  font-family: 'Uthmani Taha Naskh';
  src: url('${uthmaniDataUrl}') format('woff2'), local('Uthmani Taha Naskh'), local('KFGQPC Uthmanic Script HAFS');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}`);
      }
      return blocks.join('\n');
    })();
  }
  return cachedFontFacesPromise;
}

const WHATSAPP_SVG_INLINE = `<svg width="16" height="16" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="vertical-align:middle;flex-shrink:0;"><circle cx="16" cy="16" r="15" fill="#16A34A"/><path d="M22.36 18.88c-.34-.17-2.02-1-2.34-1.11-.31-.12-.54-.17-.77.17-.23.34-.88 1.11-1.08 1.34-.2.23-.4.26-.74.09-.34-.17-1.45-.53-2.76-1.7-1.02-.91-1.71-2.04-1.91-2.38-.2-.34-.02-.52.15-.69.15-.15.34-.4.51-.6.17-.2.23-.34.34-.57.11-.23.06-.43-.03-.6-.09-.17-.77-1.85-1.05-2.54-.28-.67-.56-.58-.77-.59h-.66c-.23 0-.6.08-.91.43-.31.34-1.2 1.17-1.2 2.86 0 1.69 1.23 3.32 1.4 3.55.17.23 2.42 3.7 5.87 5.19.82.35 1.46.57 1.96.73.82.26 1.57.22 2.16.13.66-.1 2.02-.83 2.31-1.63.28-.8.28-1.48.2-1.63-.09-.15-.31-.23-.66-.4z" fill="#FFFFFF"/></svg>`;

function buildCompactBookQuestionHtml(
  q: IslamicQuestionRecord,
  questionNumber: number,
  settings: PageExportSettings,
  chapterBannerHtml = ''
): string {
  const arabicBlock =
    settings.includeArabicAndTranslation && q.arabicText
      ? `
        <div class="arabic-block">
          <div class="arabic-text" dir="rtl" lang="ar">${escapeHtml(q.arabicText)}</div>
          ${
            q.urduTranslation
              ? `<div class="translation-text"><strong>ترجمہ:</strong> ${formatInlineArabicHtml(q.urduTranslation)}</div>`
              : ''
          }
        </div>
      `
      : '';

  const refsList: string[] = [];
  if (settings.includeReferences) {
    if (q.quranReference) {
      refsList.push(`<span><strong>قرآن:</strong> ${formatInlineArabicHtml(q.quranReference)}</span>`);
    }
    if (q.hadithReference) {
      refsList.push(`<span><strong>حدیث:</strong> ${formatInlineArabicHtml(q.hadithReference)}</span>`);
    }
    if (q.hanafiFiqhReference) {
      refsList.push(`<span><strong>فقہ:</strong> ${formatInlineArabicHtml(q.hanafiFiqhReference)}</span>`);
    }
  }

  const explanationBlock =
    settings.includeExplanation && q.explanationNote
      ? `<div class="explanation-text"><strong>وضاحت:</strong> ${formatInlineArabicHtml(q.explanationNote)}</div>`
      : '';

  const referencesSection =
    refsList.length > 0 || explanationBlock
      ? `<div class="refs-block">${refsList.length > 0 ? `<div class="refs-inline">${refsList.join(' · ')}</div>` : ''}${explanationBlock}</div>`
      : '';

  const headerMeta = settings.includeChapterHeader
    ? `<div class="qa-meta"><span>سوال ${questionNumber} (${escapeHtml(q.id)}) · ${escapeHtml(q.subcategory)}</span><span>${escapeHtml(q.rulingClassification)} · ${escapeHtml(q.rulingBasis)}</span></div>`
    : '';

  return `
    ${chapterBannerHtml}
    <article class="qa-entry">
      ${headerMeta}
      <div class="qa-row qa-question-row">
        <span class="qa-label">سوال:</span>
        <h3 class="qa-question">${formatInlineArabicHtml(q.bookQuestion)}</h3>
      </div>
      <div class="qa-row qa-answer-row">
        <span class="qa-label">جواب:</span>
        <div class="qa-answer">${formatInlineArabicHtml(q.bookAnswer)}</div>
      </div>
      ${arabicBlock}
      ${referencesSection}
    </article>
  `;
}

function buildDynamicBookExportCss(
  settings: PageExportSettings,
  _appearance: AppearanceSettings,
  embeddedFontsCss: string
): string {
  const margins = getMarginMm(settings.bookMarginPreset);
  const modeFactor = settings.bookQuestionsPerPage === '4' ? 0.94 : 1.0;
  const scale = ((settings.bookPrintFontScale || 100) / 100) * modeFactor;
  const lineH = settings.bookPrintLineSpacing === 'compact' ? 1.72 : 1.88;

  const qSize = Math.round(15.6 * scale * 10) / 10;
  const aSize = Math.round(14.6 * scale * 10) / 10;
  const arSize = Math.round(16.8 * scale * 10) / 10;
  const refSize = Math.round(11.8 * scale * 10) / 10;
  const metaSize = Math.round(10.6 * scale * 10) / 10;

  return `
  ${embeddedFontsCss}
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 18px 10px;
    background: #F4F4F4;
    color: #000000;
    font-family: 'Jameel Noori Nastaleeq Regular', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', serif;
    line-height: ${lineH};
    direction: rtl;
  }
  .inline-arabic {
    font-family: 'Uthmani Taha Naskh', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif;
    font-weight: 400;
    line-height: 1.75;
    padding-inline: 2px;
  }
  .print-toolbar {
    max-width: 210mm;
    margin: 0 auto 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 12px 18px;
    background: #FFFFFF;
    border: 1px solid #D4D4D4;
    border-radius: 10px;
  }
  .print-btn {
    background: #14532D;
    color: #FFFFFF;
    border: none;
    border-radius: 8px;
    padding: 8px 18px;
    font-family: inherit;
    font-size: 15px;
    cursor: pointer;
  }
  .a4-page {
    width: 210mm;
    min-height: 297mm;
    height: 297mm;
    margin: 0 auto 16px;
    padding: ${margins.topBottom}mm ${margins.leftRight}mm;
    background: #FFFFFF;
    color: #000000;
    box-shadow: 0 6px 24px rgba(0,0,0,0.08);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .a4-page:last-of-type {
    page-break-after: auto;
    break-after: auto;
  }
  .page-running-header {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: baseline;
    gap: 8px;
    font-size: 12.5px;
    color: #000000;
    border-bottom: 1px solid #000000;
    padding-bottom: 4px;
    margin-bottom: 10px;
    flex-shrink: 0;
  }
  .page-running-header-double {
    border-bottom: 3px double #000000;
    padding-bottom: 5px;
    margin-bottom: 8px;
  }
  .hdr-right { text-align: right; }
  .hdr-center { text-align: center; font-weight: 700; font-size: 13px; }
  .hdr-left { text-align: left; }
  .page-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
    overflow: hidden;
    color: #000000;
  }
  .page-body-qa {
    gap: 10px;
  }
  .page-body-qa-balanced {
    justify-content: space-between;
  }
  .page-body-qa-trailing {
    justify-content: flex-start;
    gap: 20px;
  }
  .page-running-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    color: #000000;
    border-top: 1px solid #000000;
    padding-top: 5px;
    margin-top: 6px;
    flex-shrink: 0;
  }
  .section-heading {
    color: #000000;
    margin: 0 0 8px;
    font-size: 19px;
    font-weight: 700;
    text-align: center;
    border-bottom: 1px solid #000000;
    padding-bottom: 4px;
  }
  .cover-page-inner {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 6mm 6mm;
    background: #FFFFFF;
    color: #000000;
  }
  .book-cover {
    max-height: 192mm;
    width: auto;
    object-fit: contain;
    border-radius: 6px;
    margin-bottom: 12px;
  }
  .book-title { color: #000000; font-size: 25px; margin: 0 0 4px; font-weight: 700; }
  .book-subtitle { color: #000000; font-size: 16px; margin: 0 0 6px; }
  .book-meta { color: #000000; font-size: 12.5px; }
  .chapter-banner {
    color: #000000;
    padding: 0 0 4px;
    margin: 0;
    text-align: center;
  }
  .chapter-banner h2 { margin: 0; font-size: ${Math.round(17.5 * scale)}px; font-weight: 700; color: #000000; }
  .chapter-banner span { display: block; margin-top: 1px; font-size: ${Math.round(11.5 * scale)}px; color: #000000; }
  .qa-entry {
    padding: 0;
    margin: 0;
    background: transparent;
    border: none;
    color: #000000;
  }
  .qa-meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: ${metaSize}px;
    color: #000000;
    opacity: 0.72;
    padding-right: 48px;
    margin-bottom: 1px;
  }
  .qa-row {
    display: grid;
    grid-template-columns: 42px 1fr;
    column-gap: 6px;
    align-items: baseline;
  }
  .qa-question-row { margin-bottom: 2px; }
  .qa-label { font-weight: 700; color: #000000; font-size: ${qSize}px; white-space: nowrap; }
  .qa-question { color: #000000; font-size: ${qSize}px; margin: 0; font-weight: 700; line-height: ${lineH}; }
  .qa-answer { font-size: ${aSize}px; color: #000000; line-height: ${lineH}; text-align: justify; }
  .arabic-block {
    padding: 3px 48px 2px 0;
    margin-top: 2px;
    background: transparent;
    border: none;
    color: #000000;
  }
  .arabic-text {
    font-family: 'Uthmani Taha Naskh', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif;
    font-size: ${arSize}px;
    line-height: 1.76;
    color: #000000;
  }
  .translation-text {
    font-size: ${Math.max(10.5, aSize - 0.5)}px;
    color: #000000;
    margin-top: 1px;
  }
  .refs-block {
    padding-right: 48px;
    margin-top: 2px;
    font-size: ${refSize}px;
    color: #000000;
    line-height: 1.55;
  }
  .explanation-text { color: #000000; margin-top: 1px; }
  .toc-body { display: flex; flex-direction: column; justify-content: flex-start; gap: 6px; }
  .toc-main-title { font-size: 20px; font-weight: 700; color: #000000; text-align: center; margin: 0 0 2px; line-height: 1.4; }
  .toc-table-wrap { flex: 1; display: flex; flex-direction: column; }
  .toc-table {
    width: 100%;
    height: 100%;
    border-collapse: collapse;
    border: 1.5px solid #000000;
    background: #FFFFFF;
    color: #000000;
    direction: rtl;
  }
  .toc-table th, .toc-table td {
    border: 1px solid #000000;
    padding: 5px 8px;
    vertical-align: middle;
    color: #000000;
  }
  .toc-table thead th {
    font-size: 13px;
    font-weight: 700;
    text-align: center;
    border-bottom: 1.5px solid #000000;
    padding: 5px 6px;
  }
  .toc-col-num { width: 15%; text-align: center; }
  .toc-col-subject { width: 74%; }
  .toc-col-page { width: 11%; text-align: center; }
  .toc-cell-num { text-align: center; font-weight: 700; font-size: 13px; white-space: nowrap; }
  .toc-cell-subject { text-align: right; }
  .toc-row-title { font-size: 13.5px; font-weight: 700; line-height: 1.55; color: #000000; }
  .toc-row-count { font-size: 11px; font-weight: 400; }
  .toc-row-subs { font-size: 10.6px; line-height: 1.55; color: #000000; margin-top: 1px; }
  .toc-cell-page { text-align: center; font-weight: 700; font-size: 13px; white-space: nowrap; }
  .end-stars { text-align: center; font-size: 16px; letter-spacing: 6px; color: #000000; padding: 4px 0 0; flex-shrink: 0; }
  .foreword-wrap {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    gap: 10px;
    padding: 4mm 2mm;
    background: #FFFFFF;
    color: #000000;
  }
  .foreword-bismillah {
    font-family: 'Uthmani Taha Naskh', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif;
    font-size: 20px;
    text-align: center;
    color: #000000;
    margin: 0 0 2px;
  }
  .foreword-heading {
    font-size: 20px;
    font-weight: 700;
    color: #000000;
    text-align: center;
    margin: 0 0 4px;
    padding-bottom: 4px;
  }
  .foreword-subheading { font-size: 16.5px; font-weight: 700; color: #000000; margin: 4px 0 2px; }
  .foreword-para { font-size: 14.5px; line-height: 1.95; color: #000000; margin: 0; text-align: justify; }
  .foreword-subpara { font-size: 15.5px; font-weight: 700; color: #000000; margin: 4px 0 0; }
  .foreword-signature {
    margin-top: auto;
    padding-top: 10px;
    text-align: center;
    font-size: 16px;
    font-weight: 700;
    color: #000000;
    line-height: 2;
  }
  .index-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 3px 18px;
    align-content: start;
  }
  .index-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    padding: 2px 2px;
    font-size: 11.5px;
    color: #000000;
  }
  .author-whatsapp {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: #000000;
    text-decoration: none;
    font-weight: 700;
    font-family: monospace;
    font-size: 11px;
  }
  @media print {
    body { background: #FFFFFF; padding: 0; color: #000000; }
    .no-print { display: none !important; }
    .a4-page { margin: 0; box-shadow: none; }
  }
`;
}

function renderBookPageHtml(
  page: BookPage,
  totalPages: number,
  settings: PageExportSettings,
  coverDataUrl: string | null
): string {
  const renderRunningHeaderHtml = (sectionLabel: string, isDouble = false) => `
    <header class="page-running-header${isDouble ? ' page-running-header-double' : ''}">
      <span class="hdr-right">${escapeHtml(BOOK_METADATA.title)}</span>
      <span class="hdr-center">صفحہ ${page.pageNumber}</span>
      <span class="hdr-left">${escapeHtml(sectionLabel)}</span>
    </header>
  `;

  const runningFooter = `
    <footer class="page-running-footer">
      <span>${
        settings.includeAuthorWhatsappFooter
          ? `<span>${escapeHtml(BOOK_METADATA.author)}</span> &nbsp;·&nbsp; <a class="author-whatsapp" href="https://wa.me/${BOOK_METADATA.whatsappIntl}">${WHATSAPP_SVG_INLINE}<span dir="ltr">${escapeHtml(BOOK_METADATA.whatsapp)}</span></a>`
          : escapeHtml(BOOK_METADATA.title)
      }</span>
      <span>صفحہ ${page.pageNumber} از ${totalPages} (A4)</span>
    </footer>
  `;

  if (page.type === 'cover') {
    return `
      <section class="a4-page">
        <div class="cover-page-inner">
          ${coverDataUrl ? `<img class="book-cover" src="${coverDataUrl}" alt="${escapeHtml(BOOK_METADATA.title)}" />` : ''}
          <h1 class="book-title">${escapeHtml(BOOK_METADATA.title)}: ${escapeHtml(BOOK_METADATA.subtitle)}</h1>
          <p class="book-subtitle">${escapeHtml(page.scopeLabel)}</p>
          <div class="book-meta">
            ${escapeHtml(BOOK_METADATA.edition)} · مجموعی مصدقہ سوالات: ${page.totalQuestions} · کل صفحات (A4): ${totalPages}
          </div>
        </div>
        ${runningFooter}
      </section>
    `;
  }

  if (page.type === 'toc') {
    const isFinalTocPage = page.partIndex === page.totalParts;
    return `
      <section class="a4-page">
        ${renderRunningHeaderHtml(`فہرستِ مضامین (${page.partIndex}/${page.totalParts})`, true)}
        <div class="page-body toc-body">
          <h2 class="toc-main-title">فہرستِ مضامین</h2>
          <div class="toc-table-wrap">
            <table class="toc-table">
              <thead>
                <tr>
                  <th class="toc-col-num">باب نمبر</th>
                  <th class="toc-col-subject">مضمون (کیٹیگری اور ذیلی موضوعات)</th>
                  <th class="toc-col-page">صفحہ</th>
                </tr>
              </thead>
              <tbody>
                ${page.entries
                  .map(
                    (e) => `
                  <tr>
                    <td class="toc-cell-num">${escapeHtml(e.rowLabel)}</td>
                    <td class="toc-cell-subject">
                      <div class="toc-row-title">
                        ${escapeHtml(e.title)}
                        ${
                          e.kind === 'chapter'
                            ? `<span class="toc-row-count"> (${e.count} سوالات)</span>`
                            : ''
                        }
                      </div>
                      ${
                        e.subcategories.length > 0
                          ? `<div class="toc-row-subs">${e.subcategories.map((s) => escapeHtml(s.name)).join(' ، ')}</div>`
                          : ''
                      }
                    </td>
                    <td class="toc-cell-page">${e.startPage}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          ${isFinalTocPage ? '<div class="end-stars" aria-hidden="true">☆☆☆</div>' : ''}
        </div>
        ${runningFooter}
      </section>
    `;
  }

  if (page.type === 'uploaded-foreword') {
    return `
      <section class="a4-page">
        ${renderRunningHeaderHtml(`${page.foreword.headerLabel} (${page.forewordIndex}/${page.totalForewordPages})`)}
        <div class="foreword-wrap">
          ${page.foreword.sections
            .map(
              (sec) => `
            <div>
              ${sec.bismillah ? `<div class="foreword-bismillah" dir="rtl" lang="ar">${escapeHtml(sec.bismillah)}</div>` : ''}
              ${sec.heading ? `<h2 class="foreword-heading">${escapeHtml(sec.heading)}</h2>` : ''}
              ${sec.subheading ? `<h3 class="foreword-subheading">${escapeHtml(sec.subheading)}</h3>` : ''}
              ${sec.paragraphs.map((p) => `<p class="foreword-para">${formatInlineArabicHtml(p)}</p>`).join('')}
              ${
                sec.subParagraphs
                  ? sec.subParagraphs.map((sp) => `<p class="foreword-subpara">${escapeHtml(sp)}</p>`).join('')
                  : ''
              }
              ${
                sec.signatureLines && sec.signatureLines.length > 0
                  ? `<div class="foreword-signature">${sec.signatureLines.map((l) => `<div>${escapeHtml(l)}</div>`).join('')}</div>`
                  : ''
              }
            </div>
          `
            )
            .join('')}
        </div>
        ${runningFooter}
      </section>
    `;
  }

  if (page.type === 'subject-index') {
    return `
      <section class="a4-page">
        ${renderRunningHeaderHtml(`اشاریہ مضامین (${page.partIndex}/${page.totalParts})`)}
        <div class="page-body">
          <h2 class="section-heading">اشاریہ مضامین (موضوعاتی فہرست)</h2>
          <div class="index-grid">
            ${page.entries
              .map(
                (entry) => `
              <div class="index-row">
                <span><strong>${escapeHtml(entry.subcategory)}</strong> (${escapeHtml(entry.categoryTitle)} · ${entry.count})</span>
                <span style="font-weight:700;">صفحہ ${entry.pageNumber}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
        ${runningFooter}
      </section>
    `;
  }

  if (page.type === 'sources') {
    return `
      <section class="a4-page">
        ${renderRunningHeaderHtml(`مصادر و مراجع (${page.partIndex}/${page.totalParts})`)}
        <div class="page-body">
          <h2 class="section-heading">مستند مصادر و مراجع</h2>
          ${page.sources
            .map(
              (s) => `
            <div style="padding:4px 0;color:#000000;">
              <div style="font-size:13.5px;font-weight:700;">${s.index}. ${escapeHtml(s.title)} <span style="font-weight:400;">(${escapeHtml(s.author)})</span></div>
              <div style="font-size:11.5px;">${escapeHtml(s.description)}</div>
            </div>
          `
            )
            .join('')}
        </div>
        ${runningFooter}
      </section>
    `;
  }

  // Questions page (open white page, black text, hanging سوال/جواب layout, 3-4 questions per A4 page)
  const isFullBalancedPage = page.items.length >= 3;
  const cardsHtml = page.items
    .map((item) => {
      const banner = item.isFirstInChapter
        ? `<div class="chapter-banner"><h2>باب ${item.chapterId}: ${escapeHtml(item.chapterTitle)}</h2><span>${escapeHtml(item.chapterDescription)}</span></div>`
        : '';
      return buildCompactBookQuestionHtml(item.question, item.questionNumber, settings, banner);
    })
    .join('\n');

  return `
    <section class="a4-page">
      ${renderRunningHeaderHtml(`باب ${page.chapterId}: ${page.chapterTitle}`)}
      <div class="page-body page-body-qa ${isFullBalancedPage ? 'page-body-qa-balanced' : 'page-body-qa-trailing'}">
        ${cardsHtml}
        ${!isFullBalancedPage ? '<div class="end-stars" aria-hidden="true">☆☆☆</div>' : ''}
      </div>
      ${runningFooter}
    </section>
  `;
}

export async function exportBookAsHtml(
  questions: IslamicQuestionRecord[],
  scopeLabel: string,
  filenameSlug: string,
  settings: PageExportSettings,
  appearance: AppearanceSettings = loadAppearanceSettings()
): Promise<void> {
  const [embeddedFontsCss, coverDataUrl] = await Promise.all([
    loadEmbeddedFontFacesCss(),
    fetchAsDataUrl(BOOK_METADATA.coverImage),
  ]);

  const paginated = paginateBookForA4(questions, scopeLabel, settings);
  const pagesHtml = paginated.pages
    .map((page) => renderBookPageHtml(page, paginated.totalPages, settings, coverDataUrl))
    .join('\n');

  const html = `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(BOOK_METADATA.title)} - ${escapeHtml(scopeLabel)}</title>
  <style>${buildDynamicBookExportCss(settings, appearance, embeddedFontsCss)}</style>
</head>
<body>
  <div class="print-toolbar no-print">
    <span>A4 کتابی فارمیٹ · کل صفحات: ${paginated.totalPages} · فی صفحہ اوسط ${paginated.averageQuestionsPerPage} سوالات · اصل فونٹس شامل ہیں</span>
    <button class="print-btn" onclick="window.print()">A4 پرنٹ / PDF محفوظ کریں</button>
  </div>
  ${pagesHtml}
</body>
</html>`;

  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${filenameSlug}.html`);
}

export function exportBookAsWord(
  questions: IslamicQuestionRecord[],
  scopeLabel: string,
  filenameSlug: string,
  settings: PageExportSettings
): void {
  const paginated = paginateBookForA4(questions, scopeLabel, settings);
  const margins = getMarginMm(settings.bookMarginPreset);
  const blocks: string[] = [];

  for (const page of paginated.pages) {
    if (page.type === 'toc') {
      const tocRows = page.entries
        .map(
          (e) => `
          <tr>
            <td style="border:1px solid #000000;padding:5px 8px;text-align:center;font-weight:bold;color:#000000;width:15%;">${escapeHtml(e.rowLabel)}</td>
            <td style="border:1px solid #000000;padding:5px 8px;text-align:right;color:#000000;width:74%;">
              <div style="font-weight:bold;">${escapeHtml(e.title)}${e.kind === 'chapter' ? ` (${e.count} سوالات)` : ''}</div>
              ${
                e.subcategories.length > 0
                  ? `<div style="font-size:9.5pt;">${e.subcategories.map((s) => escapeHtml(s.name)).join(' ، ')}</div>`
                  : ''
              }
            </td>
            <td style="border:1px solid #000000;padding:5px 8px;text-align:center;font-weight:bold;color:#000000;width:11%;">${e.startPage}</td>
          </tr>
        `
        )
        .join('\n');
      blocks.push(`
        <div style="page-break-after:always;color:#000000;">
          <h2 style="text-align:center;color:#000000;margin:0 0 8px;">فہرستِ مضامین</h2>
          <table width="100%" style="border-collapse:collapse;border:1.5px solid #000000;color:#000000;">
            <thead>
              <tr>
                <th style="border:1px solid #000000;padding:5px;text-align:center;">باب نمبر</th>
                <th style="border:1px solid #000000;padding:5px;text-align:center;">مضمون (کیٹیگری اور ذیلی موضوعات)</th>
                <th style="border:1px solid #000000;padding:5px;text-align:center;">صفحہ</th>
              </tr>
            </thead>
            <tbody>${tocRows}</tbody>
          </table>
        </div>
      `);
    } else if (page.type === 'uploaded-foreword') {
      const secHtml = page.foreword.sections
        .map(
          (sec) => `
          ${sec.bismillah ? `<p style="text-align:center;font-family:'Uthmani Taha Naskh',serif;font-size:16pt;color:#000000;">${escapeHtml(sec.bismillah)}</p>` : ''}
          ${sec.heading ? `<h2 style="text-align:center;color:#000000;">${escapeHtml(sec.heading)}</h2>` : ''}
          ${sec.subheading ? `<h3 style="color:#000000;">${escapeHtml(sec.subheading)}</h3>` : ''}
          ${sec.paragraphs.map((p) => `<p style="font-size:12pt;line-height:1.8;color:#000000;">${formatInlineArabicWordHtml(p)}</p>`).join('')}
          ${sec.subParagraphs ? sec.subParagraphs.map((sp) => `<p style="font-weight:bold;color:#000000;">${escapeHtml(sp)}</p>`).join('') : ''}
          ${sec.signatureLines ? `<p style="text-align:center;font-weight:bold;color:#000000;margin-top:16px;">${sec.signatureLines.map(escapeHtml).join('<br/>')}</p>` : ''}
        `
        )
        .join('');
      blocks.push(`<div style="page-break-after:always;">${secHtml}</div>`);
    } else if (page.type === 'questions') {
      const headerHtml = `<table width="100%" style="border-bottom:1px solid #000000;margin-bottom:8px;color:#000000;font-size:9.5pt;"><tr><td align="right">${escapeHtml(BOOK_METADATA.title)}</td><td align="center"><b>صفحہ ${page.pageNumber}</b></td><td align="left">باب ${page.chapterId}: ${escapeHtml(page.chapterTitle)}</td></tr></table>`;
      const itemsHtml = page.items
        .map((item) => {
          const q = item.question;
          const refs: string[] = [];
          if (settings.includeReferences) {
            if (q.quranReference) refs.push(`قرآن: ${formatInlineArabicWordHtml(q.quranReference)}`);
            if (q.hadithReference) refs.push(`حدیث: ${formatInlineArabicWordHtml(q.hadithReference)}`);
            if (q.hanafiFiqhReference) refs.push(`فقہ: ${formatInlineArabicWordHtml(q.hanafiFiqhReference)}`);
          }
          const banner = item.isFirstInChapter
            ? `<h2 style="text-align:center;color:#000000;margin:4px 0 8px;font-size:14pt;">باب ${item.chapterId}: ${escapeHtml(item.chapterTitle)}</h2>`
            : '';
          return `
            ${banner}
            <div style="margin-bottom:10px;color:#000000;">
              ${
                settings.includeChapterHeader
                  ? `<p style="font-size:8.5pt;color:#000000;margin:0 0 1px;padding-right:42px;">سوال ${item.questionNumber} (${escapeHtml(q.id)}) — ${escapeHtml(q.subcategory)}</p>`
                  : ''
              }
              <table width="100%" style="border-collapse:collapse;color:#000000;">
                <tr>
                  <td style="width:42px;vertical-align:top;font-weight:bold;font-size:12.5pt;">سوال:</td>
                  <td style="vertical-align:top;font-weight:bold;font-size:12.5pt;">${formatInlineArabicWordHtml(q.bookQuestion)}</td>
                </tr>
                <tr>
                  <td style="width:42px;vertical-align:top;font-weight:bold;font-size:11.5pt;">جواب:</td>
                  <td style="vertical-align:top;font-size:11.5pt;">${formatInlineArabicWordHtml(q.bookAnswer)}</td>
                </tr>
              </table>
              ${
                settings.includeArabicAndTranslation && q.arabicText
                  ? `<p style="font-family:'Uthmani Taha Naskh','KFGQPC Uthmanic Script HAFS','Amiri',serif;font-size:13pt;color:#000000;margin:2px 42px 2px 0;" dir="rtl" lang="ar">${escapeHtml(q.arabicText)}</p>`
                  : ''
              }
              ${
                settings.includeArabicAndTranslation && q.urduTranslation
                  ? `<p style="font-size:10.5pt;color:#000000;margin:0 42px 2px 0;"><strong>ترجمہ:</strong> ${formatInlineArabicWordHtml(q.urduTranslation)}</p>`
                  : ''
              }
              ${
                refs.length > 0
                  ? `<p style="font-size:9.5pt;color:#000000;margin:0 42px 0 0;"><strong>حوالہ:</strong> ${refs.join(' · ')}</p>`
                  : ''
              }
              ${
                settings.includeExplanation && q.explanationNote
                  ? `<p style="font-size:9.5pt;color:#000000;margin:2px 42px 0 0;"><strong>وضاحت:</strong> ${formatInlineArabicWordHtml(q.explanationNote)}</p>`
                  : ''
              }
            </div>
          `;
        })
        .join('\n');

      blocks.push(`
        <div style="page-break-after:always;color:#000000;">
          ${headerHtml}
          ${itemsHtml}
          ${
            settings.includeAuthorWhatsappFooter
              ? `<p style="font-size:9pt;color:#000000;border-top:1px solid #000000;padding-top:4px;margin:6px 0 0;text-align:center;">${escapeHtml(BOOK_METADATA.author)} | WhatsApp: ${escapeHtml(BOOK_METADATA.whatsapp)} | صفحہ ${page.pageNumber} از ${paginated.totalPages}</p>`
              : ''
          }
        </div>
      `);
    }
  }

  const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" dir="rtl" lang="ur">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(BOOK_METADATA.title)}</title>
  <style>
    @page Section1 { size: 210mm 297mm; margin: ${margins.topBottom}mm ${margins.leftRight}mm; mso-page-orientation: portrait; }
    div.Section1 { page: Section1; }
  </style>
</head>
<body dir="rtl" style="background:#FFFFFF;color:#000000;font-family:'Jameel Noori Nastaleeq Regular','Noto Nastaliq Urdu',serif;direction:rtl;text-align:right;">
  <div class="Section1">
    <h1 style="text-align:center;color:#000000;">${escapeHtml(BOOK_METADATA.title)}: ${escapeHtml(BOOK_METADATA.subtitle)}</h1>
    <p style="text-align:center;color:#000000;">${escapeHtml(scopeLabel)} · مجموعی سوالات: ${questions.length} · کل A4 صفحات: ${paginated.totalPages}</p>
    <p style="text-align:center;color:#000000;font-weight:bold;">مصنف: ${escapeHtml(BOOK_METADATA.author)} · WhatsApp: ${escapeHtml(BOOK_METADATA.whatsapp)}</p>
    <div style="page-break-after:always;"></div>
    ${blocks.join('\n')}
  </div>
</body>
</html>`;

  triggerBlobDownload(
    new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' }),
    `${filenameSlug}.doc`
  );
}

export function exportBookAsMarkdown(
  questions: IslamicQuestionRecord[],
  scopeLabel: string,
  filenameSlug: string,
  settings: PageExportSettings
): void {
  const lines: string[] = [];
  lines.push(`# ${BOOK_METADATA.title}: ${BOOK_METADATA.subtitle}`);
  lines.push(`${scopeLabel} · ${BOOK_METADATA.edition}`);
  lines.push(`مصنف: ${BOOK_METADATA.author} | WhatsApp: ${BOOK_METADATA.whatsapp}`);
  lines.push(`مجموعی مصدقہ سوالات: ${questions.length}`);
  lines.push('');
  lines.push('---');

  let qNum = 1;
  for (const cat of CATEGORIES) {
    const catQs = questions.filter((q) => q.mainCategoryId === cat.id);
    if (catQs.length === 0) continue;
    lines.push(`\n## باب ${cat.id}: ${cat.title}`);
    lines.push(`${cat.description}\n`);

    for (const q of catQs) {
      lines.push(`### سوال ${qNum} (${q.id}) — ${q.subcategory}`);
      lines.push(`**سوال:** ${q.bookQuestion}`);
      lines.push(`**جواب:** ${q.bookAnswer}`);
      if (settings.includeArabicAndTranslation && q.arabicText) {
        lines.push(`**عربی متن:** ${q.arabicText}`);
      }
      if (settings.includeArabicAndTranslation && q.urduTranslation) {
        lines.push(`**ترجمہ:** ${q.urduTranslation}`);
      }
      if (settings.includeReferences) {
        const refs = [
          q.quranReference ? `قرآن: ${q.quranReference}` : '',
          q.hadithReference ? `حدیث: ${q.hadithReference}` : '',
          q.hanafiFiqhReference ? `فقہی حوالہ: ${q.hanafiFiqhReference}` : '',
        ]
          .filter(Boolean)
          .join(' | ');
        if (refs) lines.push(`**حوالہ جات:** ${refs}`);
      }
      if (settings.includeExplanation && q.explanationNote) {
        lines.push(`**مختصر وضاحت:** ${q.explanationNote}`);
      }
      if (settings.includeAuthorWhatsappFooter) {
        lines.push(`— *${BOOK_METADATA.author} | WhatsApp: ${BOOK_METADATA.whatsapp}*`);
      }
      lines.push('');
      qNum += 1;
    }
  }

  lines.push('\n## فہرستِ مصادر و مراجع');
  for (const src of AUTHENTIC_SOURCES) {
    lines.push(`- ${src.title} (${src.author})`);
  }

  triggerBlobDownload(
    new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' }),
    `${filenameSlug}.md`
  );
}

export function exportBookAsText(
  questions: IslamicQuestionRecord[],
  scopeLabel: string,
  filenameSlug: string,
  settings: PageExportSettings
): void {
  const lines: string[] = [];
  lines.push(`${BOOK_METADATA.title}: ${BOOK_METADATA.subtitle}`);
  lines.push(`${scopeLabel} | مجموعی سوالات: ${questions.length}`);
  lines.push(`مصنف: ${BOOK_METADATA.author} | WhatsApp: ${BOOK_METADATA.whatsapp}`);
  lines.push('==================================================\n');

  let qNum = 1;
  for (const cat of CATEGORIES) {
    const catQs = questions.filter((q) => q.mainCategoryId === cat.id);
    if (catQs.length === 0) continue;
    lines.push(`باب ${cat.id}: ${cat.title}`);
    lines.push('--------------------------------------------------');
    for (const q of catQs) {
      lines.push(`سوال ${qNum} (${q.id}) — ${q.subcategory}`);
      lines.push(`سوال: ${q.bookQuestion}`);
      lines.push(`جواب: ${q.bookAnswer}`);
      if (settings.includeArabicAndTranslation && q.arabicText) lines.push(`عربی: ${q.arabicText}`);
      if (settings.includeArabicAndTranslation && q.urduTranslation) lines.push(`ترجمہ: ${q.urduTranslation}`);
      if (settings.includeReferences) {
        if (q.quranReference) lines.push(`قرآنی حوالہ: ${q.quranReference}`);
        if (q.hadithReference) lines.push(`حدیث حوالہ: ${q.hadithReference}`);
        if (q.hanafiFiqhReference) lines.push(`فقہی حوالہ: ${q.hanafiFiqhReference}`);
      }
      if (settings.includeExplanation && q.explanationNote) {
        lines.push(`وضاحت: ${q.explanationNote}`);
      }
      if (settings.includeAuthorWhatsappFooter) {
        lines.push(`${BOOK_METADATA.author} | WhatsApp: ${BOOK_METADATA.whatsapp}`);
      }
      lines.push('');
      qNum += 1;
    }
  }

  triggerBlobDownload(
    new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
    `${filenameSlug}.txt`
  );
}

export async function exportSingleQuestionAsHtml(
  question: IslamicQuestionRecord,
  questionNumber: number,
  settings: PageExportSettings,
  appearance: AppearanceSettings = loadAppearanceSettings()
): Promise<void> {
  const embeddedFontsCss = await loadEmbeddedFontFacesCss();
  const palette = getContrastPalette(appearance.qaBackgroundColor);
  const bgPageColor = palette.bgColor === '#FFFFFF' ? '#FCFBF7' : palette.bgColor;
  const contentRatio = (settings.templateContentScale || 100) / 100;
  const lineH =
    settings.templateLineSpacing === 'compact'
      ? 1.65
      : settings.templateLineSpacing === 'relaxed'
        ? 2.05
        : 1.85;
  const textAlignCss = settings.templateTextAlign === 'center' ? 'center' : 'right';

  const refs: string[] = [];
  if (settings.includeReferences) {
    if (question.quranReference) {
      refs.push(`<div><strong>قرآنی حوالہ:</strong> ${formatInlineArabicHtml(question.quranReference)}</div>`);
    }
    if (question.hadithReference) {
      refs.push(`<div><strong>حدیث حوالہ:</strong> ${formatInlineArabicHtml(question.hadithReference)}</div>`);
    }
    if (question.hanafiFiqhReference) {
      refs.push(`<div><strong>فقہی حوالہ:</strong> ${formatInlineArabicHtml(question.hanafiFiqhReference)}</div>`);
    }
  }

  const ratioHeight =
    settings.socialPostRatio === '4:5'
      ? 'min-height: 1350px;'
      : settings.socialPostRatio === '9:16'
        ? 'min-height: 1920px;'
        : 'min-height: 1200px;';

  const html = `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(question.id)} - ${escapeHtml(BOOK_METADATA.title)}</title>
  <style>
    ${embeddedFontsCss}
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 12px;
      background: #EFECE4;
      font-family: 'Jameel Noori Nastaleeq Regular', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', serif;
      direction: rtl;
      display: flex;
      justify-content: center;
    }
    .inline-arabic {
      font-family: 'Uthmani Taha Naskh', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif;
      font-weight: 400;
      padding-inline: 3px;
    }
    .social-post-sheet {
      width: 780px;
      ${ratioHeight}
      background: ${bgPageColor};
      color: ${palette.answerColor};
      border: 4px double #14532D;
      outline: 1.5px solid #B48A3E;
      outline-offset: -12px;
      border-radius: 14px;
      padding: 44px 48px 36px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 24px;
      box-shadow: 0 14px 38px rgba(0,0,0,0.12);
    }
    .post-header {
      text-align: center;
      border-bottom: 2px solid #B48A3E;
      padding-bottom: 16px;
    }
    .post-brand {
      font-size: 28px;
      font-weight: 700;
      color: ${palette.questionColor};
      margin: 0 0 4px;
    }
    .post-meta {
      font-size: 17px;
      color: ${palette.mutedColor};
    }
    .post-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 20px;
      text-align: ${textAlignCss};
    }
    .q-block {
      background: ${palette.isDark ? 'rgba(255,255,255,0.08)' : '#F3F7F4'};
      border-right: 6px solid #14532D;
      border-radius: 8px;
      padding: 18px 22px;
    }
    .q-title {
      font-size: ${Math.round(30 * (appearance.questionTextSize / 22) * contentRatio)}px;
      font-weight: 700;
      color: ${palette.questionColor};
      margin: 0;
      line-height: ${lineH};
    }
    .a-text {
      font-size: ${Math.round(25 * (appearance.answerTextSize / 18) * contentRatio)}px;
      color: ${palette.answerColor};
      margin: 0;
      line-height: ${lineH};
    }
    .ar-box {
      background: ${palette.arabicBoxBg};
      border: 1.5px solid #B48A3E;
      border-radius: 10px;
      padding: 16px 20px;
    }
    .ar-text {
      font-family: 'Uthmani Taha Naskh', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif;
      font-size: ${Math.round(27 * (appearance.postTextSize / 16) * contentRatio)}px;
      line-height: ${lineH};
      color: ${palette.answerColor};
      margin: 0;
    }
    .tr-text {
      font-size: ${Math.round(20 * (appearance.postTextSize / 16) * contentRatio)}px;
      line-height: ${lineH};
      color: ${palette.mutedColor};
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed ${palette.borderColor};
    }
    .refs-wrap {
      border-top: 1.5px solid ${palette.borderColor};
      padding-top: 14px;
      font-size: ${Math.round(19 * (appearance.referenceTextSize / 15) * contentRatio)}px;
      line-height: ${lineH};
      color: ${palette.mutedColor};
      text-align: ${textAlignCss};
    }
    .wa-footer {
      border-top: 2px solid #14532D;
      padding-top: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: ${Math.max(17, Math.round(appearance.authorWhatsappTextSize * 1.25))}px;
      color: ${palette.authorColor};
      font-weight: 700;
    }
    .wa-link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: ${palette.whatsappColor};
      font-family: monospace;
      text-decoration: none;
    }
    @media print {
      body { padding: 0; background: #FFFFFF; }
      .social-post-sheet { box-shadow: none; width: 100%; max-width: 186mm; min-height: 274mm; }
    }
  </style>
</head>
<body>
  <article class="social-post-sheet">
    <header class="post-header">
      <h1 class="post-brand">${escapeHtml(BOOK_METADATA.title)} · ${escapeHtml(BOOK_METADATA.subtitle)}</h1>
      ${
        settings.includeChapterHeader
          ? `<div class="post-meta">${escapeHtml(question.mainCategory)} — ${escapeHtml(question.subcategory)} · سوال نمبر ${questionNumber} (${escapeHtml(question.id)})</div>`
          : `<div class="post-meta">سوال نمبر ${questionNumber} (${escapeHtml(question.id)})</div>`
      }
    </header>
    <main class="post-main">
      <div class="q-block">
        <h2 class="q-title">سوال: ${formatInlineArabicHtml(question.bookQuestion)}</h2>
      </div>
      <div class="a-text"><strong>جواب:</strong> ${formatInlineArabicHtml(question.bookAnswer)}</div>
      ${
        settings.includeArabicAndTranslation && question.arabicText
          ? `<div class="ar-box"><div class="ar-text" dir="rtl" lang="ar">${escapeHtml(question.arabicText)}</div>${
              question.urduTranslation
                ? `<div class="tr-text"><strong>ترجمہ:</strong> ${formatInlineArabicHtml(question.urduTranslation)}</div>`
                : ''
            }</div>`
          : ''
      }
    </main>
    <div>
      ${
        refs.length > 0 || (settings.includeExplanation && question.explanationNote)
          ? `<div class="refs-wrap">${refs.join('')}${
              settings.includeExplanation && question.explanationNote
                ? `<div><strong>مختصر وضاحت:</strong> ${formatInlineArabicHtml(question.explanationNote)}</div>`
                : ''
            }</div>`
          : ''
      }
      ${
        settings.includeAuthorWhatsappFooter
          ? `<footer class="wa-footer"><span>${escapeHtml(BOOK_METADATA.author)}</span><a class="wa-link" href="https://wa.me/${BOOK_METADATA.whatsappIntl}">${WHATSAPP_SVG_INLINE}<span dir="ltr">${escapeHtml(BOOK_METADATA.whatsapp)}</span></a></footer>`
          : ''
      }
    </div>
  </article>
</body>
</html>`;

  triggerBlobDownload(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    `${question.id}-social-post.html`
  );
}

export function exportSingleQuestionAsWord(
  question: IslamicQuestionRecord,
  questionNumber: number,
  settings: PageExportSettings
): void {
  const refs: string[] = [];
  if (settings.includeReferences) {
    if (question.quranReference) refs.push(`قرآنی حوالہ: ${formatInlineArabicWordHtml(question.quranReference)}`);
    if (question.hadithReference) refs.push(`حدیث حوالہ: ${formatInlineArabicWordHtml(question.hadithReference)}`);
    if (question.hanafiFiqhReference) refs.push(`فقہی حوالہ: ${formatInlineArabicWordHtml(question.hanafiFiqhReference)}`);
  }

  const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" dir="rtl" lang="ur">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(question.id)}</title>
  <style>@page Section1 { size: 210mm 297mm; margin: 14mm; mso-page-orientation: portrait; } div.Section1 { page: Section1; }</style>
</head>
<body dir="rtl" style="font-family:'Jameel Noori Nastaleeq Regular','Noto Nastaliq Urdu',serif;direction:rtl;text-align:right;padding:12px;">
<div class="Section1">
  <h2 style="color:#14532D;text-align:center;margin-bottom:4px;">${escapeHtml(BOOK_METADATA.title)}: ${escapeHtml(BOOK_METADATA.subtitle)}</h2>
  ${
    settings.includeChapterHeader
      ? `<p style="text-align:center;color:#666;margin-top:0;">${escapeHtml(question.mainCategory)} — ${escapeHtml(question.subcategory)} (سوال نمبر ${questionNumber} · ${escapeHtml(question.id)})</p>`
      : ''
  }
  <hr/>
  <div style="border:1px solid #D6D0C4;padding:18px;background:#FFFFFF;">
    <p style="font-size:17pt;color:#14532D;font-weight:bold;">سوال: ${formatInlineArabicWordHtml(question.bookQuestion)}</p>
    <p style="font-size:14pt;"><strong>جواب:</strong> ${formatInlineArabicWordHtml(question.bookAnswer)}</p>
    ${
      settings.includeArabicAndTranslation && question.arabicText
        ? `<p style="font-family:'Uthmani Taha Naskh','KFGQPC Uthmanic Script HAFS','Amiri',serif;font-size:16pt;background:#FBF9F5;padding:10px;border:1px solid #E4DFD3;" dir="rtl" lang="ar">${escapeHtml(question.arabicText)}</p>`
        : ''
    }
    ${
      settings.includeArabicAndTranslation && question.urduTranslation
        ? `<p style="font-size:13pt;"><strong>ترجمہ:</strong> ${formatInlineArabicWordHtml(question.urduTranslation)}</p>`
        : ''
    }
    ${
      refs.length > 0
        ? `<div style="margin-top:12px;border-top:1px solid #EEE;padding-top:8px;font-size:12pt;">${refs
            .map((r) => `<p style="margin:3px 0;">${r}</p>`)
            .join('')}</div>`
        : ''
    }
    ${
      settings.includeExplanation && question.explanationNote
        ? `<p style="font-size:12pt;color:#555;"><strong>مختصر وضاحت:</strong> ${formatInlineArabicWordHtml(question.explanationNote)}</p>`
        : ''
    }
    ${
      settings.includeAuthorWhatsappFooter
        ? `<p style="margin-top:14px;border-top:1px solid #EEE;padding-top:8px;font-size:11pt;color:#14532D;font-weight:bold;">${escapeHtml(BOOK_METADATA.author)} | WhatsApp: ${escapeHtml(BOOK_METADATA.whatsapp)}</p>`
        : ''
    }
  </div>
</div>
</body>
</html>`;

  triggerBlobDownload(
    new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' }),
    `${question.id}-page.doc`
  );
}

export function exportSingleQuestionAsText(
  question: IslamicQuestionRecord,
  questionNumber: number,
  settings: PageExportSettings
): void {
  const lines: string[] = [];
  lines.push(`${BOOK_METADATA.title}: ${BOOK_METADATA.subtitle}`);
  if (settings.includeChapterHeader) {
    lines.push(`${question.mainCategory} — ${question.subcategory} | سوال ${questionNumber} (${question.id})`);
  }
  lines.push('----------------------------------------');
  lines.push(`سوال: ${question.bookQuestion}`);
  lines.push(`جواب: ${question.bookAnswer}`);
  if (settings.includeArabicAndTranslation && question.arabicText) {
    lines.push(`عربی متن: ${question.arabicText}`);
  }
  if (settings.includeArabicAndTranslation && question.urduTranslation) {
    lines.push(`ترجمہ: ${question.urduTranslation}`);
  }
  if (settings.includeReferences) {
    if (question.quranReference) lines.push(`قرآنی حوالہ: ${question.quranReference}`);
    if (question.hadithReference) lines.push(`حدیث حوالہ: ${question.hadithReference}`);
    if (question.hanafiFiqhReference) lines.push(`فقہی حوالہ: ${question.hanafiFiqhReference}`);
  }
  if (settings.includeExplanation && question.explanationNote) {
    lines.push(`مختصر وضاحت: ${question.explanationNote}`);
  }
  if (settings.includeAuthorWhatsappFooter) {
    lines.push('----------------------------------------');
    lines.push(`${BOOK_METADATA.author} | WhatsApp: ${BOOK_METADATA.whatsapp}`);
  }

  triggerBlobDownload(
    new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
    `${question.id}-page.txt`
  );
}

// Word and plain-text single Q&A exports preserved cleanly above; blank image template removed in favor of clean vertical social media post designer.

interface StyledRun {
  text: string;
  isArabic: boolean;
  width: number;
}

type StyledLine = StyledRun[];

function wrapMixedTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  urduFontSpec: string,
  arabicFontSpec: string
): StyledLine[] {
  const segments = segmentUrduAndArabic(text);
  const rawTokens: Array<{ text: string; isArabic: boolean; width: number }> = [];

  for (const seg of segments) {
    ctx.font = seg.isArabic ? arabicFontSpec : urduFontSpec;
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
  let currentTokens: Array<{ text: string; isArabic: boolean; width: number }> = [];
  let currentWidth = 0;

  for (const tok of rawTokens) {
    const isSpace = /^\s+$/.test(tok.text);
    if (currentTokens.length === 0 && isSpace) continue;

    if (currentWidth + tok.width <= maxWidth || currentTokens.length === 0) {
      currentTokens.push(tok);
      currentWidth += tok.width;
    } else {
      // Trim trailing whitespace from finished line
      while (
        currentTokens.length > 0 &&
        /^\s+$/.test(currentTokens[currentTokens.length - 1].text)
      ) {
        currentTokens.pop();
      }
      if (currentTokens.length > 0) {
        lines.push(mergeStyledLineRuns(ctx, currentTokens, urduFontSpec, arabicFontSpec));
      }
      currentTokens = isSpace ? [] : [tok];
      currentWidth = isSpace ? 0 : tok.width;
    }
  }

  while (
    currentTokens.length > 0 &&
    /^\s+$/.test(currentTokens[currentTokens.length - 1].text)
  ) {
    currentTokens.pop();
  }
  if (currentTokens.length > 0) {
    lines.push(mergeStyledLineRuns(ctx, currentTokens, urduFontSpec, arabicFontSpec));
  }

  return lines;
}

function mergeStyledLineRuns(
  ctx: CanvasRenderingContext2D,
  tokens: Array<{ text: string; isArabic: boolean; width: number }>,
  urduFontSpec: string,
  arabicFontSpec: string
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
    ctx.font = r.isArabic ? arabicFontSpec : urduFontSpec;
    r.width = ctx.measureText(r.text).width;
  }
  return runs;
}

function drawStyledRtlLine(
  ctx: CanvasRenderingContext2D,
  line: StyledLine,
  boxLeft: number,
  boxRight: number,
  y: number,
  align: 'right' | 'center',
  urduFontSpec: string,
  arabicFontSpec: string
): void {
  const totalWidth = line.reduce((acc, r) => acc + r.width, 0);
  let cursorX =
    align === 'center' ? (boxLeft + boxRight) / 2 + totalWidth / 2 : boxRight;

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  for (const run of line) {
    ctx.font = run.isArabic ? arabicFontSpec : urduFontSpec;
    ctx.fillText(run.text, cursorX, y);
    cursorX -= run.width;
  }
}

async function ensureFontsReadyForCanvas(): Promise<void> {
  if (!('fonts' in document)) return;
  await Promise.allSettled([
    document.fonts.load('400 28px "Jameel Noori Nastaleeq Regular"'),
    document.fonts.load('400 28px "Uthmani Taha Naskh"'),
  ]);
  await document.fonts.ready;
}

export async function renderSingleQuestionCanvasDataUrl(
  question: IslamicQuestionRecord,
  questionNumber: number,
  settings: PageExportSettings,
  appearance: AppearanceSettings = loadAppearanceSettings()
): Promise<string | null> {
  await ensureFontsReadyForCanvas();

  const palette = getContrastPalette(appearance.qaBackgroundColor);
  const bgPageColor = palette.bgColor === '#FFFFFF' ? '#FCFBF7' : palette.bgColor;
  const urduFont = `'Jameel Noori Nastaleeq Regular', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', serif`;
  const arabicFont = `'Uthmani Taha Naskh', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif`;

  // Clean vertical social media post at crisp 1080px logical width (rendered at 1.5x = 1620px HD)
  const logicalW = 1080;
  const dpr = 1.5;
  const ratio = settings.socialPostRatio || 'auto';
  const targetH = ratio === '4:5' ? 1350 : ratio === '9:16' ? 1920 : null;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return null;

  const padScale = 110 / Math.max(80, appearance.postBgScale);
  const marginX = Math.round(Math.max(54, Math.min(96, 72 * padScale)));
  const boxLeft = marginX;
  const boxRight = logicalW - marginX;
  const contentWidth = boxRight - boxLeft;

  const contentScale = (settings.templateContentScale || 100) / 100;
  const lineFactor =
    settings.templateLineSpacing === 'compact'
      ? 0.9
      : settings.templateLineSpacing === 'relaxed'
        ? 1.15
        : 1.02;
  const align = settings.templateTextAlign === 'center' ? 'center' : 'right';

  const baseQ = Math.round(35 * (appearance.questionTextSize / 22) * contentScale);
  const baseA = Math.round(29 * (appearance.answerTextSize / 18) * contentScale);
  const baseAr = Math.round(31 * (appearance.postTextSize / 16) * contentScale);
  const baseTr = Math.round(24 * (appearance.postTextSize / 16) * contentScale);
  const baseSub = Math.round(22 * (appearance.referenceTextSize / 15) * contentScale);

  const headerAreaH = settings.includeChapterHeader ? 168 : 132;
  const footerAreaH = settings.includeAuthorWhatsappFooter ? 102 : 44;
  const verticalPad = 56;
  const maxContentH = targetH ? targetH - headerAreaH - footerAreaH - verticalPad * 2 : 99999;

  interface SocialPostFit {
    qUrduFont: string;
    qArabicFont: string;
    aUrduFont: string;
    aArabicFont: string;
    arFontSpec: string;
    trUrduFont: string;
    trArabicFont: string;
    subUrduFont: string;
    subArabicFont: string;
    qLineH: number;
    aLineH: number;
    arLineH: number;
    trLineH: number;
    subLineH: number;
    qLines: StyledLine[];
    aLines: StyledLine[];
    arLines: StyledLine[];
    trLines: StyledLine[];
    refLines: StyledLine[];
    qBoxH: number;
    aBlockH: number;
    arBoxH: number;
    refBlockH: number;
    mainH: number;
  }

  let chosen: SocialPostFit | null = null;
  const minFitScale = targetH ? 0.52 : 1.0;

  for (let s = 1.0; s >= minFitScale; s -= 0.04) {
    const qPx = Math.round(baseQ * s);
    const aPx = Math.round(baseA * s);
    const arPx = Math.round(baseAr * s);
    const trPx = Math.round(baseTr * s);
    const subPx = Math.round(baseSub * s);

    const qUrduFont = `700 ${qPx}px ${urduFont}`;
    const qArabicFont = `400 ${Math.round(qPx * 0.94)}px ${arabicFont}`;
    const aUrduFont = `400 ${aPx}px ${urduFont}`;
    const aArabicFont = `400 ${Math.round(aPx * 0.94)}px ${arabicFont}`;
    const arFontSpec = `400 ${arPx}px ${arabicFont}`;
    const trUrduFont = `400 ${trPx}px ${urduFont}`;
    const trArabicFont = `400 ${Math.round(trPx * 0.94)}px ${arabicFont}`;
    const subUrduFont = `400 ${subPx}px ${urduFont}`;
    const subArabicFont = `400 ${Math.round(subPx * 0.94)}px ${arabicFont}`;

    const qLineH = Math.round(qPx * 1.72 * lineFactor);
    const aLineH = Math.round(aPx * 1.82 * lineFactor);
    const arLineH = Math.round(arPx * 1.82 * lineFactor);
    const trLineH = Math.round(trPx * 1.78 * lineFactor);
    const subLineH = Math.round(subPx * 1.76 * lineFactor);

    const qLines = wrapMixedTextLines(
      mCtx,
      `سوال: ${question.bookQuestion}`,
      contentWidth - 48,
      qUrduFont,
      qArabicFont
    );
    const aLines = wrapMixedTextLines(
      mCtx,
      `جواب: ${question.bookAnswer}`,
      contentWidth - 8,
      aUrduFont,
      aArabicFont
    );

    let arLines: StyledLine[] = [];
    let trLines: StyledLine[] = [];
    if (settings.includeArabicAndTranslation && question.arabicText) {
      arLines = wrapMixedTextLines(
        mCtx,
        question.arabicText,
        contentWidth - 48,
        arFontSpec,
        arFontSpec
      );
      if (question.urduTranslation) {
        trLines = wrapMixedTextLines(
          mCtx,
          `ترجمہ: ${question.urduTranslation}`,
          contentWidth - 48,
          trUrduFont,
          trArabicFont
        );
      }
    }

    const refLines: StyledLine[] = [];
    if (settings.includeReferences) {
      if (question.quranReference) {
        refLines.push(
          ...wrapMixedTextLines(
            mCtx,
            `قرآنی حوالہ: ${question.quranReference}`,
            contentWidth,
            subUrduFont,
            subArabicFont
          )
        );
      }
      if (question.hadithReference) {
        refLines.push(
          ...wrapMixedTextLines(
            mCtx,
            `حدیث حوالہ: ${question.hadithReference}`,
            contentWidth,
            subUrduFont,
            subArabicFont
          )
        );
      }
      if (question.hanafiFiqhReference) {
        refLines.push(
          ...wrapMixedTextLines(
            mCtx,
            `فقہی حوالہ: ${question.hanafiFiqhReference}`,
            contentWidth,
            subUrduFont,
            subArabicFont
          )
        );
      }
    }
    if (settings.includeExplanation && question.explanationNote) {
      refLines.push(
        ...wrapMixedTextLines(
          mCtx,
          `مختصر وضاحت: ${question.explanationNote}`,
          contentWidth,
          subUrduFont,
          subArabicFont
        )
      );
    }

    const qBoxH = qLines.length * qLineH + 34;
    const aBlockH = aLines.length * aLineH;
    const arBoxH =
      arLines.length > 0
        ? arLines.length * arLineH + (trLines.length > 0 ? trLines.length * trLineH + 18 : 0) + 38
        : 0;
    const refBlockH = refLines.length > 0 ? refLines.length * subLineH + 26 : 0;

    const mainH =
      qBoxH +
      28 +
      aBlockH +
      (arBoxH > 0 ? 26 + arBoxH : 0) +
      (refBlockH > 0 ? 26 + refBlockH : 0);

    chosen = {
      qUrduFont,
      qArabicFont,
      aUrduFont,
      aArabicFont,
      arFontSpec,
      trUrduFont,
      trArabicFont,
      subUrduFont,
      subArabicFont,
      qLineH,
      aLineH,
      arLineH,
      trLineH,
      subLineH,
      qLines,
      aLines,
      arLines,
      trLines,
      refLines,
      qBoxH,
      aBlockH,
      arBoxH,
      refBlockH,
      mainH,
    };

    if (!targetH || mainH <= maxContentH) {
      break;
    }
  }

  if (!chosen) return null;

  const logicalH =
    targetH || Math.max(1220, headerAreaH + chosen.mainH + footerAreaH + verticalPad * 2 + 24);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(logicalW * dpr);
  canvas.height = Math.round(logicalH * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);

  // 1. Plain Clean Page Background
  ctx.fillStyle = bgPageColor;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Subtle top & bottom warm tint wash for editorial depth
  if (!palette.isDark) {
    const grad = ctx.createLinearGradient(0, 0, 0, logicalH);
    grad.addColorStop(0, bgPageColor);
    grad.addColorStop(0.5, '#FFFFFF');
    grad.addColorStop(1, bgPageColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, logicalW, logicalH);
  }

  // 2. Scholarly Double Border (Emerald + Antique Gold)
  ctx.strokeStyle = palette.isDark ? '#86EFAC' : '#14532D';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, logicalW - 48, logicalH - 48);

  ctx.strokeStyle = '#B48A3E';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(34, 34, logicalW - 68, logicalH - 68);

  // Corner diamonds
  const corners: Array<[number, number]> = [
    [34, 34],
    [logicalW - 34, 34],
    [34, logicalH - 34],
    [logicalW - 34, logicalH - 34],
  ];
  ctx.fillStyle = '#B48A3E';
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // 3. Dignified Clean Top Header
  const centerX = logicalW / 2;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.questionColor;
  ctx.font = `700 34px ${urduFont}`;
  ctx.fillText(`${BOOK_METADATA.title} · ${BOOK_METADATA.subtitle}`, centerX, 92);

  ctx.fillStyle = palette.mutedColor;
  ctx.font = `400 22px ${urduFont}`;
  const subHeaderText = settings.includeChapterHeader
    ? `${question.mainCategory}  —  ${question.subcategory}  ·  سوال نمبر ${questionNumber} (${question.id})`
    : `سوال نمبر ${questionNumber} (${question.id})`;
  ctx.fillText(subHeaderText, centerX, 134);

  // Ornamental gold rule below header
  ctx.strokeStyle = '#B48A3E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(boxLeft, headerAreaH);
  ctx.lineTo(boxRight, headerAreaH);
  ctx.stroke();

  // Small center diamond on header rule
  ctx.fillStyle = palette.isDark ? '#FDE68A' : '#14532D';
  ctx.save();
  ctx.translate(centerX, headerAreaH);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();

  // 4. Center Body vertically balanced
  const availBodyH = logicalH - headerAreaH - footerAreaH - 40;
  const startYOffset = Math.max(26, Math.round((availBodyH - chosen.mainH) / 2));
  let cursorY = headerAreaH + startYOffset;

  // Question Card with vertical emerald accent bar
  ctx.fillStyle = palette.isDark ? 'rgba(255,255,255,0.08)' : '#F2F7F3';
  ctx.beginPath();
  ctx.roundRect(boxLeft, cursorY, contentWidth, chosen.qBoxH, 12);
  ctx.fill();

  ctx.fillStyle = palette.isDark ? '#86EFAC' : '#14532D';
  ctx.beginPath();
  ctx.roundRect(boxRight - 8, cursorY, 8, chosen.qBoxH, [0, 12, 12, 0]);
  ctx.fill();

  let qY = cursorY + Math.round(chosen.qLineH * 0.78) + 8;
  ctx.fillStyle = palette.questionColor;
  for (const line of chosen.qLines) {
    drawStyledRtlLine(
      ctx,
      line,
      boxLeft + 20,
      boxRight - 28,
      qY,
      align,
      chosen.qUrduFont,
      chosen.qArabicFont
    );
    qY += chosen.qLineH;
  }

  cursorY += chosen.qBoxH + 28;

  // Answer
  let aY = cursorY + Math.round(chosen.aLineH * 0.68);
  ctx.fillStyle = palette.answerColor;
  for (const line of chosen.aLines) {
    drawStyledRtlLine(
      ctx,
      line,
      boxLeft + 4,
      boxRight - 4,
      aY,
      align,
      chosen.aUrduFont,
      chosen.aArabicFont
    );
    aY += chosen.aLineH;
  }
  cursorY += chosen.aBlockH;

  // Arabic Scripture + Urdu Translation Box
  if (chosen.arLines.length > 0) {
    cursorY += 24;
    ctx.fillStyle = palette.arabicBoxBg;
    ctx.strokeStyle = '#B48A3E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(boxLeft, cursorY, contentWidth, chosen.arBoxH, 12);
    ctx.fill();
    ctx.stroke();

    let arY = cursorY + Math.round(chosen.arLineH * 0.78) + 10;
    ctx.fillStyle = palette.answerColor;
    for (const line of chosen.arLines) {
      drawStyledRtlLine(
        ctx,
        line,
        boxLeft + 24,
        boxRight - 24,
        arY,
        'center',
        chosen.arFontSpec,
        chosen.arFontSpec
      );
      arY += chosen.arLineH;
    }

    if (chosen.trLines.length > 0) {
      ctx.strokeStyle = palette.borderColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(boxLeft + 28, arY - Math.round(chosen.arLineH * 0.35));
      ctx.lineTo(boxRight - 28, arY - Math.round(chosen.arLineH * 0.35));
      ctx.stroke();

      arY += 12;
      ctx.fillStyle = palette.mutedColor;
      for (const line of chosen.trLines) {
        drawStyledRtlLine(
          ctx,
          line,
          boxLeft + 24,
          boxRight - 24,
          arY,
          align,
          chosen.trUrduFont,
          chosen.trArabicFont
        );
        arY += chosen.trLineH;
      }
    }
    cursorY += chosen.arBoxH;
  }

  // References + Brief Explanation near bottom
  if (chosen.refLines.length > 0) {
    cursorY += 24;
    ctx.strokeStyle = palette.borderColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(boxLeft, cursorY);
    ctx.lineTo(boxRight, cursorY);
    ctx.stroke();

    let refY = cursorY + Math.round(chosen.subLineH * 0.85) + 8;
    ctx.fillStyle = palette.mutedColor;
    for (const line of chosen.refLines) {
      drawStyledRtlLine(
        ctx,
        line,
        boxLeft,
        boxRight,
        refY,
        align,
        chosen.subUrduFont,
        chosen.subArabicFont
      );
      refY += chosen.subLineH;
    }
  }

  // 5. Dignified Bottom Footer: Farooq Ahmad Chitrali + WhatsApp Icon + 03453434126
  if (settings.includeAuthorWhatsappFooter) {
    const footerLineY = logicalH - footerAreaH;
    ctx.strokeStyle = palette.isDark ? '#86EFAC' : '#14532D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(boxLeft, footerLineY);
    ctx.lineTo(boxRight, footerLineY);
    ctx.stroke();

    const textBaselineY = logicalH - 50;
    const authorPx = Math.max(22, Math.min(34, Math.round(27 * (appearance.authorWhatsappTextSize / 14))));
    const waNumPx = Math.max(19, Math.min(28, Math.round(22 * (appearance.authorWhatsappTextSize / 14))));

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.authorColor;
    ctx.font = `700 ${authorPx}px ${urduFont}`;
    ctx.fillText(BOOK_METADATA.author, boxRight, textBaselineY);

    const iconRadius = Math.max(15, Math.round(18 * (appearance.authorWhatsappTextSize / 14)));
    const iconX = boxLeft + iconRadius;
    const iconY = textBaselineY - Math.round(iconRadius * 0.45);
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.arc(iconX, iconY, iconRadius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp phone handset glyph inside WhatsApp circle
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(iconX + 1.5, iconY - 1.5, Math.round(iconRadius * 0.48), Math.PI * 0.22, Math.PI * 1.15);
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.whatsappColor;
    ctx.font = `700 ${waNumPx}px monospace`;
    ctx.fillText(BOOK_METADATA.whatsapp, iconX + iconRadius + 12, textBaselineY - 2);
  }

  return canvas.toDataURL('image/png');
}

export async function exportSingleQuestionAsImage(
  question: IslamicQuestionRecord,
  questionNumber: number,
  settings: PageExportSettings,
  appearance: AppearanceSettings = loadAppearanceSettings(),
  preRenderedDataUrl?: string | null
): Promise<void> {
  const dataUrl =
    preRenderedDataUrl ||
    (await renderSingleQuestionCanvasDataUrl(question, questionNumber, settings, appearance));
  if (dataUrl) {
    triggerDataUrlDownload(dataUrl, `${question.id}-social-post.png`);
  }
}
