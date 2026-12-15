import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileCode2,
  FileText,
  Maximize2,
  Printer,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAppearance } from '../context/AppearanceContext';
import { CATEGORIES } from '../data/categories';
import { IslamicQuestionRecord } from '../types/islamicDb';
import {
  BookMarginPreset,
  BookQuestionsPerPageMode,
  exportBookAsHtml,
  exportBookAsWord,
  PageExportSettings,
} from '../utils/bookExporter';
import { applyA4PrintCssVariables, paginateBookForA4 } from '../utils/bookPagination';
import { A4BookPageView } from './A4BookPageView';

interface PrePrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: IslamicQuestionRecord[];
  scopeLabel: string;
  scopeSlug: string;
  settings: PageExportSettings;
  onUpdateSettings: (next: PageExportSettings) => void;
  onExecutePrint: () => void;
}

const ZOOM_STEPS = ['fit', 55, 70, 85, 100] as const;
type ZoomMode = (typeof ZOOM_STEPS)[number];

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

export const PrePrintPreviewModal: React.FC<PrePrintPreviewModalProps> = ({
  isOpen,
  onClose,
  questions,
  scopeLabel,
  scopeSlug,
  settings,
  onUpdateSettings,
  onExecutePrint,
}) => {
  const { appearance, openCustomizer } = useAppearance();
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [jumpInput, setJumpInput] = useState('1');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [containerWidth, setContainerWidth] = useState<number>(680);
  const [exportingHtml, setExportingHtml] = useState(false);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  const paginated = useMemo(
    () => paginateBookForA4(questions, scopeLabel, settings),
    [questions, scopeLabel, settings]
  );

  useEffect(() => {
    if (isOpen) {
      applyA4PrintCssVariables(settings);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const el = previewContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updateWidth());
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [isOpen]);

  useEffect(() => {
    if (currentPageIdx >= paginated.totalPages) {
      const clamped = Math.max(0, paginated.totalPages - 1);
      setCurrentPageIdx(clamped);
      setJumpInput(String(clamped + 1));
    }
  }, [paginated.totalPages, currentPageIdx]);

  if (!isOpen) return null;

  const activePage = paginated.pages[currentPageIdx] || paginated.pages[0];

  const fitScale = Math.max(0.32, Math.min(1, (containerWidth - 32) / A4_WIDTH_PX));
  const effectiveScale = zoomMode === 'fit' ? fitScale : zoomMode / 100;
  const scaledWidth = Math.round(A4_WIDTH_PX * effectiveScale);
  const scaledHeight = Math.round(A4_HEIGHT_PX * effectiveScale);

  const goToPage = (pageNum1Based: number) => {
    const clamped = Math.max(1, Math.min(paginated.totalPages, pageNum1Based));
    setCurrentPageIdx(clamped - 1);
    setJumpInput(String(clamped));
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpInput, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
    }
  };

  const handleHtmlDownload = async () => {
    setExportingHtml(true);
    try {
      await exportBookAsHtml(questions, scopeLabel, scopeSlug, settings, appearance);
    } finally {
      setExportingHtml(false);
    }
  };

  const numericZoom = zoomMode === 'fit' ? Math.round(fitScale * 100) : zoomMode;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preprint-modal-title"
    >
      <div className="bg-white border border-[#E4DFD3] rounded-2xl max-w-[1320px] w-full max-h-[95vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-[#E4DFD3] flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#14532D]" />
            <div>
              <h2 id="preprint-modal-title" className="text-lg sm:text-xl font-bold text-[#14532D] font-urdu-tight">
                پری پرنٹ پیش منظر اور A4 کتابی سیٹنگز
              </h2>
              <p className="text-xs text-[#78716C] font-ui tabular-nums">
                کاغذ کا سائز: A4 (210 × 297 mm) · کل صفحات:{' '}
                <strong className="text-[#14532D]">{paginated.totalPages}</strong> · فی صفحہ اوسط{' '}
                <strong className="text-[#14532D]">{paginated.averageQuestionsPerPage}</strong>{' '}
                سوالات ({questions.length} سوالات)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportingHtml}
              onClick={handleHtmlDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors disabled:opacity-60 font-ui whitespace-nowrap"
            >
              <FileCode2 className="w-4 h-4" />
              {exportingHtml ? 'تیاری جاری...' : 'اصل فونٹس HTML کتاب'}
            </button>

            <button
              type="button"
              onClick={() => exportBookAsWord(questions, scopeLabel, scopeSlug, settings)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors font-ui whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              MS Word (A4)
            </button>

            <button
              type="button"
              onClick={onExecutePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors font-ui whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              اب A4 پرنٹ / PDF کریں
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="بند کریں"
              className="p-1.5 rounded-lg text-[#57534E] hover:bg-[#F5F2EB] hover:text-[#1C1917] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Split: Settings Sidebar + Live A4 Page Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Pre-Print Settings Panel */}
          <aside className="lg:col-span-4 border-l border-[#E4DFD3] bg-[#FBF9F5] p-4 sm:p-5 overflow-y-auto space-y-4 font-ui">
            {/* Summary Metrics Banner */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-3.5 grid grid-cols-3 gap-2 text-center tabular-nums">
              <div>
                <div className="text-[11px] text-[#78716C]">کاغذ</div>
                <div className="text-sm font-bold text-[#14532D]">A4</div>
              </div>
              <div>
                <div className="text-[11px] text-[#78716C]">کل صفحات</div>
                <div className="text-sm font-bold text-[#14532D]">{paginated.totalPages}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#78716C]">فی صفحہ سوالات</div>
                <div className="text-sm font-bold text-[#14532D]">
                  {paginated.averageQuestionsPerPage}
                </div>
              </div>
            </div>

            {/* Questions Per Page Mode */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-bold text-[#14532D]">
                فی A4 صفحہ سوالات کی تعداد (کتابی شکل)
              </div>
              <div className="space-y-1.5">
                {(
                  [
                    {
                      id: 'auto-3-4',
                      title: 'خودکار کتابی ترتیب (4 چھوٹے یا 3 بڑے سوالات)',
                      sub: 'ہر A4 صفحے پر 4 چھوٹے یا 3 بڑے سوالات (400+ صفحات)',
                    },
                    {
                      id: '4',
                      title: '4 سوالات فی صفحہ (مختصر کتاب)',
                      sub: 'کم صفحات میں جامع پرنٹ',
                    },
                    {
                      id: '3',
                      title: '3 سوالات فی صفحہ (کشادہ)',
                      sub: 'زیادہ کھلا اور آرام دہ مطالعہ',
                    },
                  ] as Array<{ id: BookQuestionsPerPageMode; title: string; sub: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, bookQuestionsPerPage: opt.id })
                    }
                    className={`w-full text-right px-3 py-2 rounded-lg border transition-colors ${
                      settings.bookQuestionsPerPage === opt.id
                        ? 'bg-[#ECFDF5] border-[#14532D] text-[#14532D]'
                        : 'bg-white border-[#E4DFD3] text-[#1C1917] hover:bg-[#F5F2EB]'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.title}</div>
                    <div className="text-[11px] text-[#57534E]">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* A4 Margin & Typography Scale */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-4 space-y-3.5">
              <div className="text-xs font-bold text-[#14532D]">A4 حاشیہ اور ٹیکسٹ سائز</div>

              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#57534E]">صفحے کا حاشیہ (Margin)</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'compact', label: 'کم (11mm)' },
                      { id: 'standard', label: 'معیاری (14mm)' },
                      { id: 'wide', label: 'کشادہ (16mm)' },
                    ] as Array<{ id: BookMarginPreset; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, bookMarginPreset: m.id })}
                      className={`py-1.5 px-2 text-xs rounded-md border transition-colors ${
                        settings.bookMarginPreset === m.id
                          ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                          : 'bg-[#FBF9F5] text-[#1C1917] border-[#E4DFD3]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="a4-font-scale" className="font-semibold text-[#1C1917]">
                    پرنٹ ٹیکسٹ سائز
                  </label>
                  <span className="font-mono-tabular font-bold text-[#14532D]" dir="ltr">
                    {settings.bookPrintFontScale || 100}%
                  </span>
                </div>
                <input
                  id="a4-font-scale"
                  type="range"
                  min={80}
                  max={115}
                  step={5}
                  value={settings.bookPrintFontScale || 100}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      bookPrintFontScale: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#14532D] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#57534E]">سطروں کا فاصلہ</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, bookPrintLineSpacing: 'compact' })
                    }
                    className={`py-1.5 text-xs rounded-md border transition-colors ${
                      settings.bookPrintLineSpacing === 'compact'
                        ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                        : 'bg-[#FBF9F5] text-[#1C1917] border-[#E4DFD3]'
                    }`}
                  >
                    مناسب کتابی
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, bookPrintLineSpacing: 'normal' })
                    }
                    className={`py-1.5 text-xs rounded-md border transition-colors ${
                      settings.bookPrintLineSpacing === 'normal'
                        ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                        : 'bg-[#FBF9F5] text-[#1C1917] border-[#E4DFD3]'
                    }`}
                  >
                    معیاری کشادہ
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  openCustomizer();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                رنگ اور پوسٹ کسٹمائزر کھولیں
              </button>
            </div>

            {/* Book Parts & Content Toggles */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-4 space-y-2 text-xs">
              <div className="font-bold text-[#14532D] pb-1 border-b border-[#EFECE4]">
                پرنٹ میں شامل حصے
              </div>
              {(
                [
                  { key: 'bookIncludeCover', label: '1. سرورق تصویر شامل کریں' },
                  { key: 'bookIncludeToc', label: '2. فہرستِ ابواب و ذیلی موضوعات' },
                  { key: 'bookIncludePreface', label: '3. پیش لفظ، تعارف، انتساب و قانونی انتباہ (3 صفحات)' },
                  { key: 'bookIncludeSources', label: '4. اشاریہ مضامین و مصادر و مراجع' },
                  { key: 'bookStartChapterOnNewPage', label: 'ہر نیا باب نئے صفحے سے شروع ہو' },
                  { key: 'includeChapterHeader', label: 'ذیلی موضوع و درجہ دکھائیں' },
                  { key: 'includeArabicAndTranslation', label: 'عربی نص و اردو ترجمہ' },
                  { key: 'includeReferences', label: 'مستند حوالہ جات (قرآن، حدیث، فقہ)' },
                  { key: 'includeExplanation', label: 'مختصر وضاحت' },
                  { key: 'includeAuthorWhatsappFooter', label: 'ہر صفحے پر مصنف و واٹس ایپ' },
                ] as const
              ).map((item) => (
                <label key={item.key} className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={() =>
                      onUpdateSettings({
                        ...settings,
                        [item.key]: !settings[item.key],
                      })
                    }
                    className="w-3.5 h-3.5 accent-[#14532D]"
                  />
                  <span className="text-[#1C1917]">{item.label}</span>
                </label>
              ))}
            </div>
          </aside>

          {/* Live A4 Sheet Viewer */}
          <div className="lg:col-span-8 flex flex-col min-h-0 bg-[#E7E2D6]">
            {/* Page Navigation & Zoom Bar */}
            <div className="px-4 py-2.5 bg-white border-b border-[#D6D0C4] flex flex-wrap items-center justify-between gap-2 shrink-0 font-ui">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPageIdx <= 0}
                  onClick={() => goToPage(currentPageIdx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#F5F2EB] border border-[#E4DFD3] rounded-md hover:bg-[#EFECE4] disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  پچھلا
                </button>

                <form onSubmit={handleJumpSubmit} className="inline-flex items-center gap-1.5 text-xs">
                  <span>صفحہ</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    onBlur={handleJumpSubmit}
                    aria-label="صفحہ نمبر"
                    className="w-12 px-1.5 py-1 text-center border border-[#D6D0C4] rounded-md bg-white font-mono-tabular"
                  />
                  <span className="tabular-nums">از {paginated.totalPages}</span>
                </form>

                <button
                  type="button"
                  disabled={currentPageIdx >= paginated.totalPages - 1}
                  onClick={() => goToPage(currentPageIdx + 2)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#F5F2EB] border border-[#E4DFD3] rounded-md hover:bg-[#EFECE4] disabled:opacity-40"
                >
                  اگلا
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Jump to Chapter */}
              <div className="flex items-center gap-2">
                <select
                  aria-label="کتاب کے حصے یا باب پر جائیں"
                  value=""
                  onChange={(e) => {
                    const pNum = Number(e.target.value);
                    if (pNum > 0) goToPage(pNum);
                  }}
                  className="px-2.5 py-1.5 text-xs bg-[#FBF9F5] border border-[#D6D0C4] rounded-md max-w-[215px]"
                >
                  <option value="">کتاب کے حصے یا باب پر جائیں...</option>
                  {paginated.pages.find((p) => p.type === 'cover') && (
                    <option
                      value={paginated.pages.find((p) => p.type === 'cover')?.pageNumber}
                    >
                      سرورق تصویر (ص {paginated.pages.find((p) => p.type === 'cover')?.pageNumber})
                    </option>
                  )}
                  {paginated.pages.find((p) => p.type === 'toc') && (
                    <option value={paginated.pages.find((p) => p.type === 'toc')?.pageNumber}>
                      فہرستِ ابواب و ذیلی موضوعات (ص{' '}
                      {paginated.pages.find((p) => p.type === 'toc')?.pageNumber})
                    </option>
                  )}
                  {paginated.pages
                    .filter((p) => p.type === 'uploaded-foreword')
                    .map((fwPage) => (
                      <option key={fwPage.pageNumber} value={fwPage.pageNumber}>
                        {fwPage.type === 'uploaded-foreword'
                          ? `${fwPage.foreword.headerLabel} (ص ${fwPage.pageNumber})`
                          : ''}
                      </option>
                    ))}
                  {CATEGORIES.map((c) => {
                    const startP = paginated.chapterStartPages[c.id];
                    if (!startP) return null;
                    return (
                      <option key={c.id} value={startP}>
                        باب {c.id}: {c.title} (ص {startP})
                      </option>
                    );
                  })}
                  {paginated.pages.find((p) => p.type === 'subject-index') && (
                    <option
                      value={paginated.pages.find((p) => p.type === 'subject-index')?.pageNumber}
                    >
                      اشاریہ مضامین (ص{' '}
                      {paginated.pages.find((p) => p.type === 'subject-index')?.pageNumber})
                    </option>
                  )}
                  {paginated.pages.find((p) => p.type === 'sources') && (
                    <option
                      value={paginated.pages.find((p) => p.type === 'sources')?.pageNumber}
                    >
                      فہرستِ مصادر و مراجع (ص{' '}
                      {paginated.pages.find((p) => p.type === 'sources')?.pageNumber})
                    </option>
                  )}
                </select>

                {/* Zoom & Auto-Fit Controls */}
                <div className="inline-flex items-center border border-[#D6D0C4] rounded-md bg-[#FBF9F5] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setZoomMode('fit')}
                    title="پورا A4 صفحہ اسکرین کے مطابق فٹ کریں"
                    className={`px-2 py-1 text-xs inline-flex items-center gap-1 border-l border-[#D6D0C4] transition-colors ${
                      zoomMode === 'fit'
                        ? 'bg-[#14532D] text-white font-semibold'
                        : 'hover:bg-[#EFECE4] text-[#1C1917]'
                    }`}
                  >
                    <Maximize2 className="w-3 h-3" />
                    فٹ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = ZOOM_STEPS.indexOf(zoomMode);
                      if (zoomMode === 'fit') {
                        setZoomMode(55);
                      } else if (idx > 1) {
                        setZoomMode(ZOOM_STEPS[idx - 1]);
                      }
                    }}
                    disabled={zoomMode === 55}
                    aria-label="زوم کم کریں"
                    className="p-1.5 hover:bg-[#EFECE4] disabled:opacity-40"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-xs font-mono-tabular" dir="ltr">
                    {numericZoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = ZOOM_STEPS.indexOf(zoomMode);
                      if (zoomMode === 'fit') {
                        setZoomMode(85);
                      } else if (idx < ZOOM_STEPS.length - 1) {
                        setZoomMode(ZOOM_STEPS[idx + 1]);
                      }
                    }}
                    disabled={zoomMode === 100}
                    aria-label="زوم بڑھائیں"
                    className="p-1.5 hover:bg-[#EFECE4] disabled:opacity-40"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable A4 Sheet Preview Stage (Always fits cleanly without edge clipping) */}
            <div ref={previewContainerRef} className="flex-1 overflow-auto p-3 sm:p-5">
              {activePage && (
                <div
                  dir="ltr"
                  className="mx-auto shadow-2xl border border-[#C8C1B4] bg-white relative overflow-hidden"
                  style={{
                    width: `${scaledWidth}px`,
                    height: `${scaledHeight}px`,
                  }}
                >
                  <div
                    className="a4-preview-stage"
                    style={{
                      transform: `scale(${effectiveScale})`,
                    }}
                  >
                    <A4BookPageView
                      page={activePage}
                      totalPages={paginated.totalPages}
                      settings={settings}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
