import React, { useEffect, useState } from 'react';
import { Check, Palette, RotateCcw, Save, SlidersHorizontal, X } from 'lucide-react';
import { useAppearance } from '../context/AppearanceContext';
import { BOOK_METADATA } from '../data/categories';
import {
  AppearanceSettings,
  applyAppearanceCssVariables,
  DEFAULT_APPEARANCE_SETTINGS,
  QA_BACKGROUND_PRESETS,
} from '../utils/appearanceSettings';
import { WhatsappIcon } from './AuthorWhatsappBar';

const PRESET_SWATCH_CLASSES: Record<string, string> = {
  '#FFFFFF': 'bg-[#FFFFFF] border-[#D6D0C4]',
  '#FBF9F5': 'bg-[#FBF9F5] border-[#D6D0C4]',
  '#F0FDF4': 'bg-[#F0FDF4] border-[#BBF7D0]',
  '#FEFCE8': 'bg-[#FEFCE8] border-[#FEF08A]',
  '#F0F9FF': 'bg-[#F0F9FF] border-[#BAE6FD]',
  '#FDF6E3': 'bg-[#FDF6E3] border-[#E7D8B1]',
  '#14532D': 'bg-[#14532D] border-[#14532D]',
  '#1E293B': 'bg-[#1E293B] border-[#1E293B]',
};

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (nextVal: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  value,
  min,
  max,
  unit,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-ui">
      <label htmlFor={id} className="font-semibold text-[#1C1917]">
        {label}
      </label>
      <span className="font-mono-tabular font-semibold text-[#14532D] tabular-nums" dir="ltr">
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

export const AppearanceSettingsModal: React.FC = () => {
  const {
    appearance,
    isCustomizerOpen,
    closeCustomizer,
    updateAndSaveAppearance,
    resetAppearance,
  } = useAppearance();

  const [draft, setDraft] = useState<AppearanceSettings>(appearance);
  const [savedBanner, setSavedBanner] = useState(false);

  // Sync draft when modal opens
  useEffect(() => {
    if (isCustomizerOpen) {
      setDraft(appearance);
      setSavedBanner(false);
    }
  }, [isCustomizerOpen, appearance]);

  // Live preview CSS variables while modal is open; revert on close if unsaved
  useEffect(() => {
    if (!isCustomizerOpen) return;
    applyAppearanceCssVariables(draft);
    return () => {
      applyAppearanceCssVariables(appearance);
    };
  }, [isCustomizerOpen, draft, appearance]);

  if (!isCustomizerOpen) return null;

  const hasUnsavedChanges = JSON.stringify(draft) !== JSON.stringify(appearance);

  const updateField = <K extends keyof AppearanceSettings>(
    key: K,
    val: AppearanceSettings[K]
  ) => {
    setSavedBanner(false);
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleSavePermanently = () => {
    updateAndSaveAppearance(draft);
    setSavedBanner(true);
  };

  const handleReset = () => {
    setDraft(DEFAULT_APPEARANCE_SETTINGS);
    resetAppearance();
    setSavedBanner(true);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appearance-modal-title"
    >
      <div className="bg-white border border-[#E4DFD3] rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E4DFD3] flex items-center justify-between gap-4 sticky top-0 bg-white z-20">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#14532D]" />
            <div>
              <h2
                id="appearance-modal-title"
                className="text-lg sm:text-xl font-bold text-[#14532D] font-urdu-tight"
              >
                پوسٹ، ٹیکسٹ سائز، بٹن اور بیک گراؤنڈ کلر کسٹمائزیشن
              </h2>
              <p className="text-xs text-[#78716C] font-ui">
                ایک بار اپنی مرضی سے سیٹنگ محفوظ کر لیں، آئندہ ہر بار یہی سیٹنگز خودکار لاگو رہیں گی
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCustomizer}
            aria-label="بند کریں"
            className="p-1.5 rounded-lg text-[#57534E] hover:bg-[#F5F2EB] hover:text-[#1C1917] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-[#FBF9F5] border border-[#E4DFD3] rounded-xl p-5 space-y-4">
              <div className="text-sm font-bold text-[#14532D] font-ui pb-2 border-b border-[#E4DFD3]">
                ٹیکسٹ سائز اور لے آؤٹ کنٹرولز
              </div>

              <SliderRow
                id="ctrl-post-text-size"
                label="پوسٹ ٹیکسٹ سائز (عربی، ترجمہ و عمومی متن)"
                value={draft.postTextSize}
                min={13}
                max={26}
                unit="px"
                onChange={(v) => updateField('postTextSize', v)}
              />

              <SliderRow
                id="ctrl-question-text-size"
                label="سوال ٹیکسٹ سائز"
                value={draft.questionTextSize}
                min={16}
                max={34}
                unit="px"
                onChange={(v) => updateField('questionTextSize', v)}
              />

              <SliderRow
                id="ctrl-answer-text-size"
                label="جواب ٹیکسٹ سائز"
                value={draft.answerTextSize}
                min={14}
                max={30}
                unit="px"
                onChange={(v) => updateField('answerTextSize', v)}
              />

              <SliderRow
                id="ctrl-reference-text-size"
                label="حوالہ جات اور وضاحت ٹیکسٹ سائز"
                value={draft.referenceTextSize}
                min={11}
                max={24}
                unit="px"
                onChange={(v) => updateField('referenceTextSize', v)}
              />

              <SliderRow
                id="ctrl-author-wa-text-size"
                label="کتاب کے مصنف اور واٹس ایپ ٹیکسٹ سائز"
                value={draft.authorWhatsappTextSize}
                min={11}
                max={24}
                unit="px"
                onChange={(v) => updateField('authorWhatsappTextSize', v)}
              />

              <SliderRow
                id="ctrl-bg-scale"
                label="پوسٹ بیک گراؤنڈ سائز (کارڈ چوڑائی اور اندرونی فاصلہ)"
                value={draft.postBgScale}
                min={80}
                max={120}
                unit="%"
                onChange={(v) => updateField('postBgScale', v)}
              />

              <SliderRow
                id="ctrl-btn-scale"
                label="بٹن سائز"
                value={draft.buttonScale}
                min={85}
                max={135}
                unit="%"
                onChange={(v) => updateField('buttonScale', v)}
              />
            </div>

            {/* Q&A Background Color Picker */}
            <div className="bg-[#FBF9F5] border border-[#E4DFD3] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4DFD3]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532D] font-ui">
                  <Palette className="w-4 h-4" />
                  <span>سوال و جواب بیک گراؤنڈ کلر</span>
                </div>
                <span className="text-xs font-mono-tabular text-[#57534E]" dir="ltr">
                  {draft.qaBackgroundColor}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {QA_BACKGROUND_PRESETS.map((preset) => {
                  const selected =
                    draft.qaBackgroundColor.toUpperCase() === preset.hex.toUpperCase();
                  const swatchClass =
                    PRESET_SWATCH_CLASSES[preset.hex] || 'bg-[#FFFFFF] border-[#D6D0C4]';
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => updateField('qaBackgroundColor', preset.hex)}
                      className={`p-2 rounded-lg border text-right transition-colors font-ui flex items-center gap-2 ${
                        selected
                          ? 'border-[#14532D] bg-white ring-1 ring-[#14532D]'
                          : 'border-[#E4DFD3] bg-white hover:border-[#A8A29E]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-sm border shrink-0 ${swatchClass}`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] text-[#1C1917] truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label
                  htmlFor="ctrl-custom-bg-color"
                  className="text-xs font-medium text-[#57534E] font-ui"
                >
                  اپنی مرضی کا کوئی بھی رنگ منتخب کریں:
                </label>
                <input
                  id="ctrl-custom-bg-color"
                  type="color"
                  value={draft.qaBackgroundColor}
                  onChange={(e) => updateField('qaBackgroundColor', e.target.value.toUpperCase())}
                  className="w-12 h-8 rounded border border-[#E4DFD3] cursor-pointer bg-white p-0.5"
                />
              </div>
            </div>

            {/* Save & Reset Actions */}
            <div className="space-y-2.5">
              {savedBanner && (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#ECFDF5] border border-[#BBF7D0] text-xs sm:text-sm font-semibold text-[#14532D] font-ui">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>ترتیبات مستقل طور پر محفوظ ہو گئیں! اب ہر بار یہی سیٹنگز خودکار کھلیں گی۔</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 font-ui">
                <button
                  type="button"
                  onClick={handleSavePermanently}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  {hasUnsavedChanges ? 'تبدیلیاں محفوظ کریں' : 'ترتیبات محفوظ شدہ ہیں'}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#57534E] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  ڈیفالٹ بحال کریں
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview Stage */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#78716C] font-ui">
              <span>پوسٹ کا براہِ راست پیش منظر (Live Preview)</span>
              <span>جمیل نوری نستعلیق ریگولر</span>
            </div>

            <div className="bg-[#EFECE4] border border-[#E4DFD3] rounded-xl p-4 overflow-hidden">
              <article className="qa-post-card rounded-xl transition-all">
                <div className="qa-post-meta flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b font-ui tabular-nums">
                  <span>سوال نمبر 1 · عقائد و ایمانیات</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSavePermanently}
                      className="qa-custom-btn-sm inline-flex items-center gap-1 font-medium text-white bg-[#14532D] rounded-md whitespace-nowrap"
                    >
                      ٹیمپلیٹ ڈاؤن لوڈ
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="qa-custom-subbtn inline-flex items-center gap-1 font-medium border rounded-md whitespace-nowrap"
                    >
                      بٹن سائز نمونہ
                    </button>
                  </div>
                </div>

                <h3 className="qa-post-question font-bold font-urdu mt-3">
                  سوال: کلمہ طیبہ کا مختصر مفہوم کیا ہے؟
                </h3>

                <div className="qa-post-answer font-urdu mt-2">
                  <span className="font-bold ml-1">جواب:</span>
                  اللہ تعالیٰ کے سوا کوئی عبادت کے لائق نہیں اور حضرت محمد ﷺ اللہ کے سچے رسول ہیں۔
                </div>

                <div className="qa-post-arabic-box rounded-lg p-3 mt-3 space-y-1">
                  <p className="qa-post-arabic font-arabic">لَا إِلٰهَ إِلَّا اللهُ مُحَمَّدٌ رَّسُوْلُ اللهِ</p>
                  <p className="qa-post-text font-urdu-tight pt-1 border-t border-[#E4DFD3]">
                    <span className="font-bold ml-1">ترجمہ:</span>
                    اللہ کے سوا کوئی معبود نہیں، محمد ﷺ اللہ کے رسول ہیں۔
                  </p>
                </div>

                <div className="qa-post-ref mt-3 pt-2.5 border-t space-y-1 font-urdu-tight">
                  <div>
                    <span className="qa-post-ref-label font-bold ml-1">قرآنی حوالہ:</span>
                    سورۃ محمد، آیت 19
                  </div>
                  <div>
                    <span className="qa-post-ref-label font-bold ml-1">فقہی حوالہ:</span>
                    تعلیم الاسلام، حصہ اول
                  </div>
                </div>

                <div className="qa-post-author-bar mt-3 pt-2.5 border-t flex items-center justify-between gap-2">
                  <span className="qa-post-author-name font-urdu-tight font-bold">
                    {BOOK_METADATA.author}
                  </span>
                  <span className="qa-post-whatsapp-link inline-flex items-center gap-1.5 font-semibold">
                    <WhatsappIcon className="qa-whatsapp-icon shrink-0" />
                    <span dir="ltr" className="font-mono-tabular">
                      {BOOK_METADATA.whatsapp}
                    </span>
                  </span>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
