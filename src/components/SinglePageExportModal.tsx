import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignRight,
  Download,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Printer,
  Settings,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAppearance } from '../context/AppearanceContext';
import { IslamicQuestionRecord } from '../types/islamicDb';
import {
  exportBookAsHtml,
  exportBookAsMarkdown,
  exportBookAsText,
  exportBookAsWord,
  exportSingleQuestionAsHtml,
  exportSingleQuestionAsImage,
  exportSingleQuestionAsText,
  exportSingleQuestionAsWord,
  PageExportSettings,
  renderSingleQuestionCanvasDataUrl,
  SocialPostRatio,
} from '../utils/bookExporter';
import { hasFourMcqOptions } from '../utils/mcqTemplateExporter';

interface SinglePageExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  question: IslamicQuestionRecord | null;
  questionNumber: number;
  settings: PageExportSettings;
  onUpdateSettings: (next: PageExportSettings) => void;
  onPrintSingleQuestion: (q: IslamicQuestionRecord, num: number) => void;
  bookScopeQuestions: IslamicQuestionRecord[];
  bookScopeLabel: string;
  bookScopeSlug: string;
  onPrintBook: () => void;
  onOpenMcqTemplate?: (q: IslamicQuestionRecord) => void;
}

export const SinglePageExportModal: React.FC<SinglePageExportModalProps> = ({
  isOpen,
  onClose,
  question,
  questionNumber,
  settings,
  onUpdateSettings,
  onPrintSingleQuestion,
  bookScopeQuestions,
  bookScopeLabel,
  bookScopeSlug,
  onPrintBook,
  onOpenMcqTemplate,
}) => {
  const { appearance, openCustomizer } = useAppearance();
  const [exportingImage, setExportingImage] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [exportingBookHtml, setExportingBookHtml] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [renderingPreview, setRenderingPreview] = useState(false);

  useEffect(() => {
    if (!isOpen || !question) {
      setPreviewDataUrl(null);
      return;
    }

    let cancelled = false;
    setRenderingPreview(true);
    const timer = window.setTimeout(async () => {
      try {
        const url = await renderSingleQuestionCanvasDataUrl(
          question,
          questionNumber,
          settings,
          appearance
        );
        if (!cancelled && url) {
          setPreviewDataUrl(url);
        }
      } finally {
        if (!cancelled) {
          setRenderingPreview(false);
        }
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, question, questionNumber, settings, appearance]);

  if (!isOpen) return null;

  const toggleSetting = (
    key:
      | 'includeChapterHeader'
      | 'includeArabicAndTranslation'
      | 'includeReferences'
      | 'includeExplanation'
      | 'includeAuthorWhatsappFooter'
  ) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const handleImageExport = async () => {
    if (!question) return;
    setExportingImage(true);
    try {
      await exportSingleQuestionAsImage(
        question,
        questionNumber,
        settings,
        appearance,
        previewDataUrl
      );
    } finally {
      setExportingImage(false);
    }
  };

  const handleHtmlExport = async () => {
    if (!question) return;
    setExportingHtml(true);
    try {
      await exportSingleQuestionAsHtml(question, questionNumber, settings, appearance);
    } finally {
      setExportingHtml(false);
    }
  };

  const handleBookHtmlExport = async () => {
    setExportingBookHtml(true);
    try {
      await exportBookAsHtml(
        bookScopeQuestions,
        bookScopeLabel,
        bookScopeSlug,
        settings,
        appearance
      );
    } finally {
      setExportingBookHtml(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white border border-[#E4DFD3] rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E4DFD3] flex items-center justify-between gap-4 sticky top-0 bg-white z-20">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#14532D]" />
            <div>
              <h2 id="export-modal-title" className="text-xl font-bold text-[#14532D] font-urdu-tight">
                {question
                  ? `سوشل میڈیا ورٹیکل پوسٹ — پیش منظر و ڈاؤن لوڈ (${question.id})`
                  : 'مکمل کتاب اصل فونٹس کے ساتھ ایکسپورٹ و پیج سیٹنگز'}
              </h2>
              {question && (
                <p className="text-xs text-[#78716C] font-ui">
                  سادہ اور صاف صفحے پر ایک سوال کی خوبصورت ورٹیکل سوشل میڈیا پوسٹ ترتیب دے کر ڈاؤن لوڈ کریں
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بند کریں"
            className="p-1.5 rounded-lg text-[#57534E] hover:bg-[#F5F2EB] hover:text-[#1C1917] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {question ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Controls & Pre-Save Organizer (Right in RTL) */}
              <div className="lg:col-span-6 space-y-5">
                {/* Export Content Toggles */}
                <div className="bg-[#FBF9F5] border border-[#E4DFD3] rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#14532D] font-ui">
                      صفحے پر شامل تفصیلات منتخب کریں
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        openCustomizer();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors font-ui"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      رنگ اور فونٹ کسٹمائزر
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm font-ui">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={settings.includeChapterHeader}
                        onChange={() => toggleSetting('includeChapterHeader')}
                        className="w-4 h-4 accent-[#14532D]"
                      />
                      <span className="text-[#1C1917]">باب و ذیلی موضوع ہیڈر</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={settings.includeArabicAndTranslation}
                        onChange={() => toggleSetting('includeArabicAndTranslation')}
                        className="w-4 h-4 accent-[#14532D]"
                      />
                      <span className="text-[#1C1917]">عربی نص و اردو ترجمہ</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={settings.includeReferences}
                        onChange={() => toggleSetting('includeReferences')}
                        className="w-4 h-4 accent-[#14532D]"
                      />
                      <span className="text-[#1C1917]">مستند حوالہ جات</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={settings.includeExplanation}
                        onChange={() => toggleSetting('includeExplanation')}
                        className="w-4 h-4 accent-[#14532D]"
                      />
                      <span className="text-[#1C1917]">مختصر وضاحت</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={settings.includeAuthorWhatsappFooter}
                        onChange={() => toggleSetting('includeAuthorWhatsappFooter')}
                        className="w-4 h-4 accent-[#14532D]"
                      />
                      <span className="text-[#1C1917]">مصنف و واٹس ایپ فوٹر</span>
                    </label>
                  </div>
                </div>

                {/* Pre-Save Layout Order & Typography Organizer */}
                <div className="bg-[#FBF9F5] border border-[#E4DFD3] rounded-xl p-5 space-y-4 font-ui">
                  <h3 className="text-sm font-bold text-[#14532D] pb-2 border-b border-[#E4DFD3]">
                    ورٹیکل سوشل میڈیا پوسٹ کا سائز و ترتیب
                  </h3>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#1C1917]">پوسٹ کا تناسب (سائز)</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'auto', label: 'خودکار مکمل ورٹیکل' },
                          { id: '4:5', label: '4:5 پوسٹ' },
                          { id: '9:16', label: '9:16 اسٹیٹس' },
                        ] as Array<{ id: SocialPostRatio; label: string }>
                      ).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ ...settings, socialPostRatio: r.id })
                          }
                          className={`px-2.5 py-2 text-xs rounded-lg border transition-colors ${
                            (settings.socialPostRatio || 'auto') === r.id
                              ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                              : 'bg-white text-[#1C1917] border-[#E4DFD3] hover:bg-[#EFECE4]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#1C1917]">متن کی الائنمنٹ</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ ...settings, templateTextAlign: 'right' })
                        }
                        className={`px-3 py-2 text-xs rounded-lg border inline-flex items-center justify-center gap-1.5 transition-colors ${
                          settings.templateTextAlign === 'right'
                            ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                            : 'bg-white text-[#1C1917] border-[#E4DFD3] hover:bg-[#EFECE4]'
                        }`}
                      >
                        <AlignRight className="w-3.5 h-3.5" />
                        دائیں جانب (RTL)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ ...settings, templateTextAlign: 'center' })
                        }
                        className={`px-3 py-2 text-xs rounded-lg border inline-flex items-center justify-center gap-1.5 transition-colors ${
                          settings.templateTextAlign === 'center'
                            ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                            : 'bg-white text-[#1C1917] border-[#E4DFD3] hover:bg-[#EFECE4]'
                        }`}
                      >
                        <AlignCenter className="w-3.5 h-3.5" />
                        درمیان (Center)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#1C1917]">سطروں کا درمیانی فاصلہ</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'compact', label: 'کم' },
                          { id: 'normal', label: 'متوازن' },
                          { id: 'relaxed', label: 'کشادہ' },
                        ] as const
                      ).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ ...settings, templateLineSpacing: sp.id })
                          }
                          className={`px-3 py-2 text-xs rounded-lg border transition-colors ${
                            settings.templateLineSpacing === sp.id
                              ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                              : 'bg-white text-[#1C1917] border-[#E4DFD3] hover:bg-[#EFECE4]'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="tpl-scale-slider" className="font-semibold text-[#1C1917]">
                        صفحے کے اندر متن کا مجموعی سائز
                      </label>
                      <span className="font-mono-tabular font-semibold text-[#14532D]" dir="ltr">
                        {settings.templateContentScale || 100}%
                      </span>
                    </div>
                    <input
                      id="tpl-scale-slider"
                      type="range"
                      min={80}
                      max={125}
                      step={5}
                      value={settings.templateContentScale || 100}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          templateContentScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#14532D] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Single Q&A Export Buttons */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#78716C] font-ui">
                    ترتیب مکمل ہونے پر مطلوبہ فارمیٹ میں ڈاؤن لوڈ کریں:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-ui">
                    <button
                      type="button"
                      disabled={exportingImage || !previewDataUrl}
                      onClick={handleImageExport}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors disabled:opacity-60"
                    >
                      <ImageIcon className="w-4 h-4" />
                      {exportingImage ? 'ڈاؤن لوڈ ہو رہا ہے...' : 'تصویر محفوظ / ڈاؤن لوڈ (PNG)'}
                    </button>

                    <button
                      type="button"
                      disabled={exportingHtml}
                      onClick={handleHtmlExport}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors disabled:opacity-60"
                    >
                      <FileCode2 className="w-4 h-4" />
                      {exportingHtml ? 'فونٹس شامل ہو رہے ہیں...' : 'اصل فونٹس HTML پیج'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onPrintSingleQuestion(question, questionNumber)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                      سوشل پوسٹ پرنٹ / PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => exportSingleQuestionAsWord(question, questionNumber, settings)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      MS Word (.doc)
                    </button>

                    <button
                      type="button"
                      onClick={() => exportSingleQuestionAsText(question, questionNumber, settings)}
                      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors ${
                        onOpenMcqTemplate && hasFourMcqOptions(question) ? '' : 'sm:col-span-2'
                      }`}
                    >
                      <Download className="w-4 h-4" />
                      سادہ ٹیکسٹ (.txt)
                    </button>

                    {onOpenMcqTemplate && hasFourMcqOptions(question) && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMcqTemplate(question);
                        }}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#14532D] bg-[#ECFDF5] border border-[#BBF7D0] rounded-lg hover:bg-[#D1FAE5] transition-colors"
                      >
                        <Share2 className="w-4 h-4" />
                        4 آپشن سوشل ٹیمپلیٹ پوسٹ
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean Vertical Social Media Post Preview (Left in RTL) */}
              <div className="lg:col-span-6 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#78716C] font-ui">
                  <span>سادہ اور صاف صفحے پر ورٹیکل سوشل پوسٹ کا پیش منظر</span>
                  <span>
                    {renderingPreview ? 'پوسٹ تیار ہو رہی ہے...' : 'HD ورٹیکل PNG · اصل فونٹس'}
                  </span>
                </div>

                <div className="bg-[#EFECE4] border border-[#E4DFD3] rounded-xl p-3 max-h-[70vh] overflow-y-auto">
                  <div className="max-w-[440px] mx-auto rounded-lg overflow-hidden border border-[#D6D0C4] bg-[#FCFBF7] shadow-sm">
                    {previewDataUrl ? (
                      <img
                        src={previewDataUrl}
                        alt={`${question.id} - سوشل میڈیا ورٹیکل پوسٹ پیش منظر`}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto block"
                      />
                    ) : (
                      <div className="w-full min-h-[520px] flex items-center justify-center text-sm text-[#57534E] font-ui">
                        اصل فونٹس کے ساتھ ورٹیکل پوسٹ تیار ہو رہی ہے...
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Global Book/Chapter Export Actions */
            <div className="space-y-6">
              <div className="bg-[#FBF9F5] border border-[#E4DFD3] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#14532D] font-ui">
                    کتاب ایکسپورٹ سیٹنگز
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openCustomizer();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors font-ui"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    ٹیکسٹ سائز، بٹن و بیک کلر کسٹمائز کریں
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-ui">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.includeChapterHeader}
                      onChange={() => toggleSetting('includeChapterHeader')}
                      className="w-4 h-4 accent-[#14532D]"
                    />
                    <span className="text-[#1C1917]">باب و ذیلی موضوع کا ہیڈر شامل کریں</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.includeArabicAndTranslation}
                      onChange={() => toggleSetting('includeArabicAndTranslation')}
                      className="w-4 h-4 accent-[#14532D]"
                    />
                    <span className="text-[#1C1917]">عربی نص اور اردو ترجمہ شامل کریں</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.includeReferences}
                      onChange={() => toggleSetting('includeReferences')}
                      className="w-4 h-4 accent-[#14532D]"
                    />
                    <span className="text-[#1C1917]">مستند حوالہ جات (قرآن، حدیث، فقہ) شامل کریں</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.includeExplanation}
                      onChange={() => toggleSetting('includeExplanation')}
                      className="w-4 h-4 accent-[#14532D]"
                    />
                    <span className="text-[#1C1917]">مختصر وضاحت شامل کریں</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.includeAuthorWhatsappFooter}
                      onChange={() => toggleSetting('includeAuthorWhatsappFooter')}
                      className="w-4 h-4 accent-[#14532D]"
                    />
                    <span className="text-[#1C1917]">مصنف اور واٹس ایپ فوٹر شامل کریں</span>
                  </label>
                  <div className="sm:col-span-2 pt-2 border-t border-[#E4DFD3] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#14532D] font-semibold">
                      کتابی ترتیب (فی A4 صفحہ سوالات):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'auto-3-4', label: 'خودکار 4 چھوٹے / 3 بڑے سوالات (400+ صفحات)' },
                          { id: '4', label: '4 سوالات فی صفحہ' },
                          { id: '3', label: '3 سوالات فی صفحہ' },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ ...settings, bookQuestionsPerPage: mode.id })
                          }
                          className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                            settings.bookQuestionsPerPage === mode.id
                              ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                              : 'bg-white text-[#1C1917] border-[#E4DFD3]'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#78716C] font-ui tabular-nums">
                  موجودہ انتخاب ({bookScopeLabel} · {bookScopeQuestions.length} مصدقہ سوالات) کو A4 کتابی فارمیٹ اور اصل فونٹس کے ساتھ ایکسپورٹ کریں:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 font-ui">
                  <button
                    type="button"
                    disabled={exportingBookHtml}
                    onClick={handleBookHtmlExport}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors disabled:opacity-60"
                  >
                    <FileCode2 className="w-4 h-4" />
                    {exportingBookHtml
                      ? 'اصل فونٹس کے ساتھ کتاب تیار ہو رہی ہے...'
                      : 'پوری کتاب اصل فونٹس کے ساتھ (.html)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPrintBook();
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    A4 پری پرنٹ پیش منظر و پرنٹ
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportBookAsWord(bookScopeQuestions, bookScopeLabel, bookScopeSlug, settings)
                    }
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    MS Word (.doc)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportBookAsMarkdown(bookScopeQuestions, bookScopeLabel, bookScopeSlug, settings)
                    }
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Markdown (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportBookAsText(bookScopeQuestions, bookScopeLabel, bookScopeSlug, settings)
                    }
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    ٹیکسٹ فائل (.txt)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
