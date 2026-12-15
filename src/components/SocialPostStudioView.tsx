import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCode2,
  Image as ImageIcon,
  Layers,
  Palette,
  Printer,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { IslamicQuestionRecord } from '../types/islamicDb';
import {
  DEFAULT_MCQ_TEMPLATE_SETTINGS,
  exportMcqTemplatesAsHtml,
  formatTopReferencesText,
  hasFourMcqOptions,
  loadMcqTemplateSettings,
  MCQ_BACKGROUND_PRESETS,
  McqSocialTemplateSettings,
  renderMcqTemplateCanvasDataUrl,
  saveMcqTemplateSettings,
  triggerMcqImageDownload,
} from '../utils/mcqTemplateExporter';

interface SocialPostStudioViewProps {
  questions: IslamicQuestionRecord[];
  initialQuestionId?: string | null;
  onOpenFullBookPreview: () => void;
}

const SWATCH_CLASS_MAP: Record<string, string> = {
  '#0A224D': 'bg-[#0A224D] border-[#1E3A8A]',
  '#064E3B': 'bg-[#064E3B] border-[#047857]',
  '#14532D': 'bg-[#14532D] border-[#166534]',
  '#1E293B': 'bg-[#1E293B] border-[#334155]',
  '#4C0519': 'bg-[#4C0519] border-[#881337]',
  '#FBF9F5': 'bg-[#FBF9F5] border-[#D6D0C4]',
  '#FDF6E3': 'bg-[#FDF6E3] border-[#E7D8B1]',
  '#FFFFFF': 'bg-[#FFFFFF] border-[#D6D0C4]',
};

interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (val: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  unit,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between gap-2 text-xs font-ui">
      <label htmlFor={id} className="font-semibold text-[#1C1917]">
        {label}
      </label>
      <span className="font-mono-tabular font-bold text-[#14532D] tabular-nums" dir="ltr">
        {value} {unit}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={1}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[#14532D] cursor-pointer"
    />
  </div>
);

export const SocialPostStudioView: React.FC<SocialPostStudioViewProps> = ({
  questions,
  initialQuestionId,
  onOpenFullBookPreview,
}) => {
  // STRICT RULE: Only questions that have all 4 non-empty options are eligible for social media MCQ posts
  const eligibleQuestions = useMemo(
    () =>
      questions.filter(
        (q) => q.verificationStatus === 'Verified' && hasFourMcqOptions(q)
      ),
    [questions]
  );

  const [settings, setSettings] = useState<McqSocialTemplateSettings>(() =>
    loadMcqTemplateSettings()
  );
  const [savedBanner, setSavedBanner] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialQuestionId && eligibleQuestions.some((q) => q.id === initialQuestionId)) {
      return initialQuestionId;
    }
    return eligibleQuestions[0]?.id || '';
  });

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [exportingBatch, setExportingBatch] = useState(false);
  const [printingActivePost, setPrintingActivePost] = useState(false);

  useEffect(() => {
    if (initialQuestionId && eligibleQuestions.some((q) => q.id === initialQuestionId)) {
      const target = eligibleQuestions.find((q) => q.id === initialQuestionId);
      if (target) {
        setSelectedCategory('all');
        setSearchTerm('');
        setSelectedId(target.id);
      }
    }
  }, [initialQuestionId, eligibleQuestions]);

  const filteredQuestions = useMemo(() => {
    let list = eligibleQuestions;
    if (selectedCategory !== 'all') {
      list = list.filter((q) => q.mainCategoryId === selectedCategory);
    }
    if (searchTerm.trim()) {
      const t = searchTerm.trim().toLowerCase();
      list = list.filter(
        (q) =>
          q.id.toLowerCase().includes(t) ||
          q.mcqQuestion.toLowerCase().includes(t) ||
          q.subcategory.toLowerCase().includes(t) ||
          q.optionA.toLowerCase().includes(t) ||
          q.optionB.toLowerCase().includes(t) ||
          q.optionC.toLowerCase().includes(t) ||
          q.optionD.toLowerCase().includes(t)
      );
    }
    return list;
  }, [eligibleQuestions, selectedCategory, searchTerm]);

  useEffect(() => {
    if (filteredQuestions.length > 0 && !filteredQuestions.some((q) => q.id === selectedId)) {
      setSelectedId(filteredQuestions[0].id);
    }
  }, [filteredQuestions, selectedId]);

  const activeIndex = useMemo(
    () => Math.max(0, filteredQuestions.findIndex((q) => q.id === selectedId)),
    [filteredQuestions, selectedId]
  );

  const activeQuestion = filteredQuestions[activeIndex] || null;

  useEffect(() => {
    if (!activeQuestion) {
      setPreviewUrl(null);
      return;
    }

    let cancelled = false;
    setRendering(true);
    setPreviewImgFailed(false);

    const timer = window.setTimeout(async () => {
      try {
        const url = await renderMcqTemplateCanvasDataUrl(activeQuestion, settings);
        if (!cancelled) {
          setPreviewUrl(url);
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    }, 55);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeQuestion, settings]);

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-mcq-social-post');
      setPrintingActivePost(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const updateSetting = <K extends keyof McqSocialTemplateSettings>(
    key: K,
    val: McqSocialTemplateSettings[K]
  ) => {
    setSavedBanner(false);
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleSaveSettings = () => {
    const saved = saveMcqTemplateSettings(settings);
    setSettings(saved);
    setSavedBanner(true);
  };

  const handleResetSettings = () => {
    const saved = saveMcqTemplateSettings(DEFAULT_MCQ_TEMPLATE_SETTINGS);
    setSettings(saved);
    setSavedBanner(true);
  };

  const handleDownloadPng = async () => {
    if (!activeQuestion) return;
    const url = previewUrl || (await renderMcqTemplateCanvasDataUrl(activeQuestion, settings));
    if (url) {
      triggerMcqImageDownload(url, activeQuestion.id);
    }
  };

  const handleExportSingleHtml = async () => {
    if (!activeQuestion) return;
    setExportingBatch(true);
    try {
      await exportMcqTemplatesAsHtml([activeQuestion], settings, `${activeQuestion.id}-4option-post`);
    } finally {
      setExportingBatch(false);
    }
  };

  const handleExportFilteredBatchHtml = async () => {
    if (filteredQuestions.length === 0) return;
    setExportingBatch(true);
    try {
      const batchSlice = filteredQuestions.slice(0, 35);
      const slug =
        selectedCategory === 'all'
          ? 'islami-mcq-social-posts-batch'
          : `islami-mcq-bab-${selectedCategory}-posts`;
      await exportMcqTemplatesAsHtml(batchSlice, settings, slug);
    } finally {
      setExportingBatch(false);
    }
  };

  const handlePrintPost = () => {
    if (!previewUrl) return;
    setPrintingActivePost(true);
    document.body.classList.add('printing-mcq-social-post');
    window.setTimeout(() => {
      window.print();
    }, 90);
  };

  const goPrev = () => {
    if (filteredQuestions.length === 0) return;
    const prevIdx = (activeIndex - 1 + filteredQuestions.length) % filteredQuestions.length;
    setSelectedId(filteredQuestions[prevIdx].id);
  };

  const goNext = () => {
    if (filteredQuestions.length === 0) return;
    const nextIdx = (activeIndex + 1) % filteredQuestions.length;
    setSelectedId(filteredQuestions[nextIdx].id);
  };

  return (
    <>
      <div className="book-main-shell max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Studio Header */}
        <section className="no-print bg-white border border-[#E4DFD3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#78716C] font-ui tabular-nums">
              صرف 4 آپشن والے مصدقہ سوالات: <strong className="text-[#14532D]">{eligibleQuestions.length}</strong> · ہر پوسٹ کے اوپر مستند حوالہ جات
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#14532D] font-urdu">
              4 آپشن سوشل میڈیا پوسٹ ٹیمپلیٹ — کسٹمائزیشن اور پیش منظر
            </h1>
            <p className="text-sm text-[#57534E] font-urdu-tight">
              دیے گئے اسلامی ٹیمپلیٹ پر صرف 4 آپشن والے سوالات تیار کریں، اوپری حوالہ جات، سوال و آپشنز کے ٹیکسٹ سائز اور بیک گراؤنڈ کلر اپنی مرضی سے سیٹ کر کے لائیو پیش منظر دیکھیں اور ڈاؤن لوڈ کریں۔
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 font-ui">
            <button
              type="button"
              onClick={onOpenFullBookPreview}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              مکمل کتاب کا A4 پیش منظر
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              سیٹنگز محفوظ کریں
            </button>
          </div>
        </section>

        {/* Two-Zone Studio: Controls Deck + Live Page Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left / Top Control Deck */}
          <div className="lg:col-span-6 space-y-5">
            {savedBanner && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-xs sm:text-sm font-semibold text-[#14532D] font-ui">
                <Check className="w-4 h-4 shrink-0" />
                <span>پوسٹ ٹیمپلیٹ کی تمام ٹیکسٹ اور بیک گراؤنڈ کلر ترتیبات مستقل محفوظ ہو گئیں۔</span>
              </div>
            )}

            {/* 1. Question Selector (Strictly 4-Option Questions Only) */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EFECE4]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532D] font-ui">
                  <Layers className="w-4 h-4" />
                  <span>4 آپشن والے سوال کا انتخاب</span>
                </div>
                <span className="text-xs text-[#78716C] font-ui tabular-nums">
                  {filteredQuestions.length} سوالات دستیاب
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-ui">
                <div>
                  <label htmlFor="mcq-studio-cat" className="block text-xs font-semibold text-[#57534E] mb-1">
                    باب / موضوع
                  </label>
                  <select
                    id="mcq-studio-cat"
                    value={selectedCategory}
                    onChange={(e) =>
                      setSelectedCategory(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D]"
                  >
                    <option value="all">تمام 16 ابواب ({eligibleQuestions.length})</option>
                    {CATEGORIES.map((c) => {
                      const count = eligibleQuestions.filter((q) => q.mainCategoryId === c.id).length;
                      return (
                        <option key={c.id} value={c.id}>
                          {c.id}. {c.title} ({count})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label htmlFor="mcq-studio-search" className="block text-xs font-semibold text-[#57534E] mb-1">
                    تلاش (آئی ڈی یا لفظ)
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="mcq-studio-search"
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="مثال: IQ-0103 یا زکوٰۃ..."
                      className="w-full pr-8 pl-3 py-2 text-xs sm:text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="mcq-studio-q-select" className="block text-xs font-semibold text-[#57534E] mb-1 font-ui">
                  موجودہ 4 آپشن سوال منتخب کریں
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={filteredQuestions.length === 0}
                    aria-label="پچھلا سوال"
                    className="p-2 bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] disabled:opacity-40 shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <select
                    id="mcq-studio-q-select"
                    value={activeQuestion?.id || ''}
                    onChange={(e) => setSelectedId(e.target.value)}
                    disabled={filteredQuestions.length === 0}
                    className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D] font-ui"
                  >
                    {filteredQuestions.length === 0 ? (
                      <option value="">کوئی 4 آپشن والا سوال نہیں ملا</option>
                    ) : (
                      filteredQuestions.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.id} — {q.mcqQuestion.slice(0, 68)}
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={filteredQuestions.length === 0}
                    aria-label="اگلا سوال"
                    className="p-2 bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] disabled:opacity-40 shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {activeQuestion && (
                <div className="bg-[#FBF9F5] border border-[#EFECE4] rounded-lg p-3 space-y-1 text-xs font-ui">
                  <div className="font-bold text-[#14532D]">
                    اوپری حوالہ جات: <span className="font-normal text-[#44403C]">{formatTopReferencesText(activeQuestion)}</span>
                  </div>
                  <div className="text-[#57534E] truncate">
                    آپشنز: 1) {activeQuestion.optionA} · 2) {activeQuestion.optionB} · 3) {activeQuestion.optionC} · 4) {activeQuestion.optionD}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Template Style & Background Color Customization */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EFECE4]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532D] font-ui">
                  <Palette className="w-4 h-4" />
                  <span>ٹیمپلیٹ انداز اور بیک گراؤنڈ کلر</span>
                </div>
                <span className="text-xs font-mono-tabular text-[#57534E]" dir="ltr">
                  {settings.backgroundColor}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-ui">
                <button
                  type="button"
                  onClick={() => updateSetting('templateMode', 'given-template')}
                  className={`px-3 py-2.5 rounded-lg border text-right transition-colors ${
                    settings.templateMode === 'given-template'
                      ? 'bg-[#ECFDF5] border-[#14532D] text-[#14532D] font-semibold'
                      : 'bg-[#FBF9F5] border-[#E4DFD3] text-[#1C1917] hover:bg-[#EFECE4]'
                  }`}
                >
                  <div className="text-xs sm:text-sm">اصل دیا گیا اسلامی ٹیمپلیٹ</div>
                  <div className="text-[11px] text-[#57534E]">خانہ کعبہ، قرآن و مسجدِ نبوی فریم کے ساتھ</div>
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting('templateMode', 'custom-color-card')}
                  className={`px-3 py-2.5 rounded-lg border text-right transition-colors ${
                    settings.templateMode === 'custom-color-card'
                      ? 'bg-[#ECFDF5] border-[#14532D] text-[#14532D] font-semibold'
                      : 'bg-[#FBF9F5] border-[#E4DFD3] text-[#1C1917] hover:bg-[#EFECE4]'
                  }`}
                >
                  <div className="text-xs sm:text-sm">سادہ کسٹم کلر کارڈ</div>
                  <div className="text-[11px] text-[#57534E]">مکمل منتخب بیک گراؤنڈ کلر میں صاف کارڈ</div>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-ui">
                {MCQ_BACKGROUND_PRESETS.map((preset) => {
                  const selected =
                    settings.backgroundColor.toUpperCase() === preset.hex.toUpperCase();
                  const swatchCls =
                    SWATCH_CLASS_MAP[preset.hex] || 'bg-[#0A224D] border-[#1E3A8A]';
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => updateSetting('backgroundColor', preset.hex)}
                      className={`p-2 rounded-lg border text-right transition-colors flex items-center gap-2 ${
                        selected
                          ? 'border-[#14532D] bg-[#FBF9F5] ring-1 ring-[#14532D]'
                          : 'border-[#E4DFD3] bg-white hover:border-[#A8A29E]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-sm border shrink-0 ${swatchCls}`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] text-[#1C1917] truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-ui">
                <label htmlFor="mcq-custom-bg-picker" className="text-xs font-semibold text-[#57534E]">
                  اپنی مرضی کا بیک گراؤنڈ کلر منتخب کریں:
                </label>
                <input
                  id="mcq-custom-bg-picker"
                  type="color"
                  value={settings.backgroundColor}
                  onChange={(e) =>
                    updateSetting('backgroundColor', e.target.value.toUpperCase())
                  }
                  className="w-12 h-8 rounded border border-[#E4DFD3] cursor-pointer bg-white p-0.5"
                />
              </div>

              {settings.templateMode === 'given-template' && (
                <label className="flex items-center gap-2.5 text-xs font-ui cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={settings.tintTemplateBackground}
                    onChange={(e) => updateSetting('tintTemplateBackground', e.target.checked)}
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span className="text-[#1C1917]">
                    دیے گئے ٹیمپلیٹ کے نیوی بیک گراؤنڈ پر بھی منتخب رنگ لاگو کریں
                  </span>
                </label>
              )}
            </div>

            {/* 3. Text Size Controls */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#14532D] pb-2.5 border-b border-[#EFECE4] font-ui">
                <SlidersHorizontal className="w-4 h-4" />
                <span>ٹیکسٹ سائز کسٹمائزیشن</span>
              </div>

              <SliderControl
                id="mcq-ctrl-ref-size"
                label="اوپری حوالہ جات ٹیکسٹ سائز (References on Top)"
                value={settings.topReferenceSize}
                min={14}
                max={30}
                unit="px"
                onChange={(v) => updateSetting('topReferenceSize', v)}
              />

              <SliderControl
                id="mcq-ctrl-q-size"
                label="سوال ٹیکسٹ سائز"
                value={settings.questionTextSize}
                min={22}
                max={46}
                unit="px"
                onChange={(v) => updateSetting('questionTextSize', v)}
              />

              <SliderControl
                id="mcq-ctrl-opt-size"
                label="چاروں آپشنز ٹیکسٹ سائز"
                value={settings.optionTextSize}
                min={18}
                max={36}
                unit="px"
                onChange={(v) => updateSetting('optionTextSize', v)}
              />

              <SliderControl
                id="mcq-ctrl-meta-size"
                label="اوپری سوال نمبر اور کیٹیگری ٹیکسٹ سائز"
                value={settings.metaTextSize}
                min={13}
                max={24}
                unit="px"
                onChange={(v) => updateSetting('metaTextSize', v)}
              />

              <SliderControl
                id="mcq-ctrl-cta-size"
                label="کمنٹ اور فالو پیغام ٹیکسٹ سائز"
                value={settings.ctaTextSize}
                min={14}
                max={28}
                unit="px"
                onChange={(v) => updateSetting('ctaTextSize', v)}
              />

              <SliderControl
                id="mcq-ctrl-footer-size"
                label="مصنف اور واٹس ایپ فوٹر ٹیکسٹ سائز"
                value={settings.footerTextSize}
                min={16}
                max={30}
                unit="px"
                onChange={(v) => updateSetting('footerTextSize', v)}
              />
            </div>

            {/* 4. Visibility, Answer Reveal & Custom CTA Text */}
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-5 space-y-4 font-ui">
              <div className="text-sm font-bold text-[#14532D] pb-2 border-b border-[#EFECE4]">
                پوسٹ عناصر اور متن کی ترتیبات
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.showTopReferences}
                    onChange={(e) => updateSetting('showTopReferences', e.target.checked)}
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span className="font-semibold text-[#14532D]">ہر پوسٹ کے اوپر حوالہ جات دکھائیں</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.showQuestionIdAndCategory}
                    onChange={(e) =>
                      updateSetting('showQuestionIdAndCategory', e.target.checked)
                    }
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span>اوپر آئی ڈی اور ذیلی موضوع</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.showHeaderBanner}
                    onChange={(e) => updateSetting('showHeaderBanner', e.target.checked)}
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span>"آج کا سوال" عنوان دکھائیں</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.showCtaBanner}
                    onChange={(e) => updateSetting('showCtaBanner', e.target.checked)}
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span>کمنٹ اور فالو پیغام دکھائیں</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.showAuthorFooter}
                    onChange={(e) => updateSetting('showAuthorFooter', e.target.checked)}
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span>مصنف و واٹس ایپ فوٹر دکھائیں</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.highlightCorrectOption}
                    onChange={(e) => updateSetting('highlightCorrectOption', e.target.checked)}
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span>درست جواب سبز رنگ میں نمایاں کریں</span>
                </label>
              </div>

              {settings.showCtaBanner && (
                <div className="space-y-2.5 pt-2 border-t border-[#EFECE4]">
                  <div>
                    <label htmlFor="mcq-cta-input" className="block text-xs font-semibold text-[#57534E] mb-1">
                      کمنٹ/شیئر بار کا متن
                    </label>
                    <input
                      id="mcq-cta-input"
                      type="text"
                      value={settings.customCtaText}
                      onChange={(e) => updateSetting('customCtaText', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="mcq-follow-input" className="block text-xs font-semibold text-[#57534E] mb-1">
                      فالو لائن کا متن
                    </label>
                    <input
                      id="mcq-follow-input"
                      type="text"
                      value={settings.customFollowText}
                      onChange={(e) => updateSetting('customFollowText', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D]"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  ترتیبات محفوظ کریں
                </button>
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#57534E] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  ڈیفالٹ بحال کریں
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Page Preview & Export Actions */}
          <div className="lg:col-span-6 lg:sticky lg:top-6 space-y-4">
            <div className="bg-white border border-[#E4DFD3] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#EFECE4] font-ui">
                <div>
                  <h2 className="text-base font-bold text-[#14532D]">
                    لائیو پوسٹ پیج پیش منظر (Live Page Preview)
                  </h2>
                  <p className="text-xs text-[#78716C] tabular-nums">
                    {activeQuestion
                      ? `${activeQuestion.id} · سوال ${activeIndex + 1} از ${filteredQuestions.length} (9:16 HD)`
                      : 'کوئی 4 آپشن سوال منتخب نہیں'}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#57534E]">
                  {rendering ? 'تیاری جاری ہے...' : 'جمیل نوری نستعلیق + عثمانی طہ نسخ'}
                </span>
              </div>

              {/* Preview Canvas Stage */}
              <div className="bg-[#EFECE4] border border-[#E4DFD3] rounded-xl p-4 flex flex-col items-center">
                <div className="w-full max-w-[390px] rounded-xl overflow-hidden border border-[#C8C1B4] bg-[#0A224D] shadow-lg aspect-[736/1317] flex items-center justify-center">
                  {activeQuestion && previewUrl && !previewImgFailed ? (
                    <img
                      src={previewUrl}
                      alt={`${activeQuestion.id} - 4 Option Islamic MCQ Post`}
                      referrerPolicy="no-referrer"
                      onError={() => setPreviewImgFailed(true)}
                      className="w-full h-full object-contain block"
                    />
                  ) : (
                    <div className="p-6 text-center text-white text-sm font-ui">
                      {filteredQuestions.length === 0
                        ? 'اس فلٹر کے تحت کوئی 4 آپشن والا سوال دستیاب نہیں۔'
                        : 'اصل فونٹس کے ساتھ پوسٹ تیار ہو رہی ہے...'}
                    </div>
                  )}
                </div>

                {/* Quick Step Controls under Preview */}
                {filteredQuestions.length > 1 && (
                  <div className="mt-3 flex items-center justify-center gap-3 font-ui">
                    <button
                      type="button"
                      onClick={goPrev}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#F5F2EB] whitespace-nowrap"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                      پچھلی پوسٹ
                    </button>
                    <span className="text-xs text-[#57534E] font-mono-tabular tabular-nums">
                      {activeIndex + 1} / {filteredQuestions.length}
                    </span>
                    <button
                      type="button"
                      onClick={goNext}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#F5F2EB] whitespace-nowrap"
                    >
                      اگلی پوسٹ
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Export Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-ui">
                <button
                  type="button"
                  disabled={!previewUrl || rendering}
                  onClick={handleDownloadPng}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <ImageIcon className="w-4 h-4" />
                  ٹیمپلیٹ پوسٹ ڈاؤن لوڈ (HD PNG)
                </button>

                <button
                  type="button"
                  disabled={!activeQuestion || exportingBatch}
                  onClick={handleExportSingleHtml}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <FileCode2 className="w-4 h-4" />
                  ٹیمپلیٹ HTML ایکسپورٹ
                </button>

                <button
                  type="button"
                  disabled={!previewUrl || rendering}
                  onClick={handlePrintPost}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  پوسٹ پرنٹ / PDF محفوظ کریں
                </button>

                <button
                  type="button"
                  disabled={filteredQuestions.length === 0 || exportingBatch}
                  onClick={handleExportFilteredBatchHtml}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#14532D] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  {exportingBatch
                    ? 'تمام پوسٹس تیار ہو رہی ہیں...'
                    : `منتخب باب کی ${Math.min(35, filteredQuestions.length)} پوسٹس (.html)`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden Print Sheet for 4-Option Social Media Post */}
      {printingActivePost && previewUrl && activeQuestion && (
        <div className="mcq-social-print-sheet hidden">
          <img
            src={previewUrl}
            alt={`${activeQuestion.id} Print Sheet`}
            referrerPolicy="no-referrer"
            className="mcq-social-print-img"
          />
        </div>
      )}
    </>
  );
};
