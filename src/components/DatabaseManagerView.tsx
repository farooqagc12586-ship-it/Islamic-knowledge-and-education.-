import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileUp,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import {
  CorrectOptionKey,
  DifficultyLevel,
  IslamicQuestionRecord,
  RulingBasis,
  RulingClassification,
  VerificationStatus,
} from '../types/islamicDb';
import {
  checkDuplicateQuestion,
  exportDatabaseBackup,
  generateNextQuestionId,
  RejectedDuplicateLog,
  validateQuestionRecord,
} from '../utils/databaseEngine';

interface DatabaseManagerViewProps {
  questions: IslamicQuestionRecord[];
  onAddQuestion: (record: IslamicQuestionRecord) => boolean;
  onUpdateStatus: (id: string, status: VerificationStatus) => void;
  onImportBatch: (records: IslamicQuestionRecord[]) => {
    added: number;
    duplicates: number;
    invalid: number;
  };
  onLogRejectedDuplicate: (entry: RejectedDuplicateLog) => void;
}

type DbTab = 'browse' | 'add' | 'review';

export const DatabaseManagerView: React.FC<DatabaseManagerViewProps> = ({
  questions,
  onAddQuestion,
  onUpdateStatus,
  onImportBatch,
  onLogRejectedDuplicate,
}) => {
  const [activeTab, setActiveTab] = useState<DbTab>('browse');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | 'all'>('all');
  const [selectedRecordId, setSelectedRecordId] = useState<string>(questions[0]?.id || '');

  // Add Form State
  const [mainCategoryId, setMainCategoryId] = useState<number>(1);
  const [subcategory, setSubcategory] = useState<string>(CATEGORIES[0].subcategories[0]);
  const [bookQuestion, setBookQuestion] = useState('');
  const [bookAnswer, setBookAnswer] = useState('');
  const [mcqQuestion, setMcqQuestion] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctOption, setCorrectOption] = useState<CorrectOptionKey>('A');
  const [arabicText, setArabicText] = useState('');
  const [urduTranslation, setUrduTranslation] = useState('');
  const [quranReference, setQuranReference] = useState('');
  const [hadithReference, setHadithReference] = useState('');
  const [hanafiFiqhReference, setHanafiFiqhReference] = useState('');
  const [explanationNote, setExplanationNote] = useState('');
  const [rulingBasis, setRulingBasis] = useState<RulingBasis>('مستند فقہ');
  const [rulingClassification, setRulingClassification] =
    useState<RulingClassification>('شرعی حکم');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>('بنیادی');
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>('Pending Scholarly Review');

  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedCategoryObj = useMemo(
    () => CATEGORIES.find((c) => c.id === mainCategoryId) || CATEGORIES[0],
    [mainCategoryId]
  );

  const filteredRecords = useMemo(() => {
    return questions.filter((q) => {
      if (categoryFilter !== 'all' && q.mainCategoryId !== categoryFilter) return false;
      if (statusFilter !== 'all' && q.verificationStatus !== statusFilter) return false;
      if (searchTerm.trim()) {
        const s = searchTerm.trim().toLowerCase();
        return (
          q.id.toLowerCase().includes(s) ||
          q.bookQuestion.toLowerCase().includes(s) ||
          q.mcqQuestion.toLowerCase().includes(s) ||
          q.subcategory.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [questions, categoryFilter, statusFilter, searchTerm]);

  const pendingReviewRecords = useMemo(
    () => questions.filter((q) => q.verificationStatus === 'Pending Scholarly Review'),
    [questions]
  );

  const inspectedRecord = useMemo(
    () =>
      questions.find((q) => q.id === selectedRecordId) ||
      filteredRecords[0] ||
      questions[0],
    [questions, filteredRecords, selectedRecordId]
  );

  const handleCategoryChange = (newId: number) => {
    setMainCategoryId(newId);
    const cat = CATEGORIES.find((c) => c.id === newId);
    if (cat && cat.subcategories.length > 0) {
      setSubcategory(cat.subcategories[0]);
    }
  };

  const handleRunDuplicateCheck = (): boolean => {
    const dup = checkDuplicateQuestion(bookQuestion, mcqQuestion, questions);
    if (dup.isDuplicate && dup.matchedRecord) {
      setDuplicateWarning(
        `تکرار کی نشاندہی: ${dup.reason} — موجودہ سوال: "${dup.matchedRecord.bookQuestion}"`
      );
      onLogRejectedDuplicate({
        id: `DUP-${Date.now()}`,
        attemptedQuestion: bookQuestion || mcqQuestion,
        matchedQuestionId: dup.matchedRecord.id,
        matchedQuestionText: dup.matchedRecord.bookQuestion,
        similarityScore: dup.similarityScore,
        reason: dup.reason || 'مشابہ سوال پہلے سے موجود ہے',
        timestamp: new Date().toLocaleString('ur-PK'),
      });
      return true;
    }
    setDuplicateWarning(null);
    return false;
  };

  const handleSubmitNewQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors([]);
    setSaveSuccessMsg(null);

    const candidate: Partial<IslamicQuestionRecord> = {
      mainCategoryId,
      mainCategory: selectedCategoryObj.title,
      subcategory,
      bookQuestion: bookQuestion.trim(),
      bookAnswer: bookAnswer.trim(),
      mcqQuestion: mcqQuestion.trim(),
      optionA: optionA.trim(),
      optionB: optionB.trim(),
      optionC: optionC.trim(),
      optionD: optionD.trim(),
      correctOption,
      arabicText: arabicText.trim(),
      urduTranslation: urduTranslation.trim(),
      quranReference: quranReference.trim(),
      hadithReference: hadithReference.trim(),
      hanafiFiqhReference: hanafiFiqhReference.trim(),
      explanationNote: explanationNote.trim(),
      rulingBasis,
      rulingClassification,
      difficultyLevel,
      verificationStatus,
    };

    const validationErrors = validateQuestionRecord(candidate);
    if (validationErrors.length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    const isDup = handleRunDuplicateCheck();
    if (isDup) {
      return;
    }

    const nextId = generateNextQuestionId(questions);
    const maxBatch = questions.reduce((max, r) => Math.max(max, r.batchNumber), 1);

    const newRecord: IslamicQuestionRecord = {
      id: nextId,
      mainCategoryId,
      mainCategory: selectedCategoryObj.title,
      subcategory,
      bookQuestion: candidate.bookQuestion!,
      bookAnswer: candidate.bookAnswer!,
      mcqQuestion: candidate.mcqQuestion!,
      optionA: candidate.optionA!,
      optionB: candidate.optionB!,
      optionC: candidate.optionC!,
      optionD: candidate.optionD!,
      correctOption,
      arabicText: candidate.arabicText || undefined,
      urduTranslation: candidate.urduTranslation || undefined,
      quranReference: candidate.quranReference || undefined,
      hadithReference: candidate.hadithReference || undefined,
      hanafiFiqhReference: candidate.hanafiFiqhReference || undefined,
      explanationNote: candidate.explanationNote || undefined,
      rulingBasis,
      rulingClassification,
      verificationStatus,
      scholarlyReviewStatus:
        verificationStatus === 'Verified' ? 'Approved' : 'Requires Mufti Verification',
      difficultyLevel,
      batchNumber: maxBatch + 1,
      duplicateCheckStatus: 'Unique',
      createdAt: new Date().toISOString(),
    };

    const saved = onAddQuestion(newRecord);
    if (saved) {
      setSaveSuccessMsg(
        verificationStatus === 'Verified'
          ? `ریکارڈ ${nextId} کامیابی سے محفوظ ہو گیا اور کتاب و ایم سی کیو بینک میں شامل کر دیا گیا ہے۔`
          : `ریکارڈ ${nextId} محفوظ کر لیا گیا اور مفتی کی نظرِ ثانی (Pending Scholarly Review) کے لیے قطار میں رکھا گیا ہے۔`
      );
      setBookQuestion('');
      setBookAnswer('');
      setMcqQuestion('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setOptionD('');
      setArabicText('');
      setUrduTranslation('');
      setQuranReference('');
      setHadithReference('');
      setHanafiFiqhReference('');
      setExplanationNote('');
      setSelectedRecordId(nextId);
    } else {
      setFormErrors(['ڈیٹابیس میں محفوظ کرنے میں دشواری پیش آئی۔']);
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming: IslamicQuestionRecord[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.records)
          ? parsed.records
          : [];
        if (incoming.length === 0) {
          setImportFeedback('فائل میں کوئی درست سوالیہ ریکارڈ نہیں ملا۔');
          return;
        }
        const result = onImportBatch(incoming);
        setImportFeedback(
          `درآمد مکمل: ${result.added} نئے سوالات محفوظ، ${result.duplicates} متکرر مسترد، ${result.invalid} نامکمل/غیر مصدقہ مسترد۔`
        );
      } catch {
        setImportFeedback('JSON فائل پڑھنے میں خرابی پیش آئی۔');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-[#E4DFD3]">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE4] rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap font-ui ${
              activeTab === 'browse'
                ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            ماسٹر ڈیٹابیس ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('add')}
            className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap font-ui ${
              activeTab === 'add'
                ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            نیا مصدقہ سوال شامل کریں
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap font-ui ${
              activeTab === 'review'
                ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            زیرِ نظر ثانی قطار ({pendingReviewRecords.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors font-ui"
          >
            <FileUp className="w-4 h-4" />
            بیچ درآمد (JSON)
          </button>
          <button
            type="button"
            onClick={() => exportDatabaseBackup(questions)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors font-ui"
          >
            <Download className="w-4 h-4" />
            ڈیٹابیس بیک اپ (JSON)
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg p-4 text-sm text-[#1C1917] font-ui flex items-center justify-between">
          <span>{importFeedback}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            className="text-xs underline text-[#57534E]"
          >
            بند کریں
          </button>
        </div>
      )}

      {/* TAB 1: BROWSE MASTER DATABASE */}
      {activeTab === 'browse' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Filter & Table List */}
          <div className="lg:col-span-7 bg-white border border-[#E4DFD3] rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="آئی ڈی یا سوال تلاش کریں..."
                  className="w-full pr-9 pl-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D] font-ui"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D] font-ui"
              >
                <option value="all">تمام 16 زمرے</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}. {c.title}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as VerificationStatus | 'all')}
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D] font-ui"
              >
                <option value="all">تمام تصدیقی درجات</option>
                <option value="Verified">مصدقہ (شائع شدہ)</option>
                <option value="Pending Scholarly Review">زیرِ نظر ثانی (غیر شائع شدہ)</option>
              </select>
            </div>

            <div className="text-xs text-[#78716C] font-ui tabular-nums">
              کل ریکارڈز: {filteredRecords.length}
            </div>

            <div className="divide-y divide-[#EFECE4] max-h-[62vh] overflow-y-auto">
              {filteredRecords.map((rec) => {
                const isSelected = inspectedRecord?.id === rec.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedRecordId(rec.id)}
                    className={`w-full text-right py-3.5 px-3 transition-colors block ${
                      isSelected ? 'bg-[#F3F0E7]' : 'hover:bg-[#FBF9F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#78716C] font-ui tabular-nums">
                      <span>
                        <strong className="font-mono-tabular text-[#14532D]">{rec.id}</strong> ·{' '}
                        {rec.mainCategory} · {rec.subcategory} · بیچ {rec.batchNumber}
                      </span>
                      <span
                        className={
                          rec.verificationStatus === 'Verified'
                            ? 'text-[#14532D] font-semibold'
                            : 'text-[#B45309] font-semibold'
                        }
                      >
                        {rec.verificationStatus === 'Verified' ? 'مصدقہ' : 'زیرِ نظر ثانی'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#1C1917] font-urdu-tight mt-1 line-clamp-1">
                      {rec.bookQuestion}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Synchronized Master Record Inspector */}
          <div className="lg:col-span-5 bg-white border border-[#E4DFD3] rounded-xl p-6 space-y-4">
            {inspectedRecord ? (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-[#EFECE4]">
                  <div>
                    <span className="text-xs font-mono-tabular text-[#78716C]">
                      {inspectedRecord.id} · Batch #{inspectedRecord.batchNumber}
                    </span>
                    <h3 className="text-lg font-bold text-[#14532D] font-urdu-tight">
                      ماسٹر ریکارڈ کی تفصیل
                    </h3>
                  </div>
                  <Database className="w-5 h-5 text-[#14532D]" />
                </div>

                <dl className="space-y-3 text-sm font-urdu-tight">
                  <div>
                    <dt className="text-xs text-[#78716C] font-ui">کتابی سوال و جواب</dt>
                    <dd className="font-bold text-[#1C1917] mt-0.5">
                      {inspectedRecord.bookQuestion}
                    </dd>
                    <dd className="text-[#44403C] mt-1">{inspectedRecord.bookAnswer}</dd>
                  </div>

                  <div className="pt-3 border-t border-[#EFECE4]">
                    <dt className="text-xs text-[#78716C] font-ui">
                      ہم آہنگ ایم سی کیو سوال و چار آپشن
                    </dt>
                    <dd className="font-bold text-[#1C1917] mt-0.5">
                      {inspectedRecord.mcqQuestion}
                    </dd>
                    <dd className="grid grid-cols-2 gap-1.5 mt-2 text-xs font-ui">
                      <div>(1) {inspectedRecord.optionA}</div>
                      <div>(2) {inspectedRecord.optionB}</div>
                      <div>(3) {inspectedRecord.optionC}</div>
                      <div>(4) {inspectedRecord.optionD}</div>
                    </dd>
                    <dd className="text-xs font-semibold text-[#14532D] mt-1.5 font-ui">
                      درست آپشن: {inspectedRecord.correctOption}
                    </dd>
                  </div>

                  {inspectedRecord.arabicText && (
                    <div className="pt-3 border-t border-[#EFECE4]">
                      <dt className="text-xs text-[#78716C] font-ui">عربی نص و ترجمہ</dt>
                      <dd className="font-arabic text-base text-[#1C1917] mt-1">
                        {inspectedRecord.arabicText}
                      </dd>
                      <dd className="text-xs text-[#44403C] mt-1">
                        {inspectedRecord.urduTranslation}
                      </dd>
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#EFECE4] space-y-1 text-xs font-ui">
                    <div>
                      <strong>بنیاد:</strong> {inspectedRecord.rulingBasis} ·{' '}
                      <strong>حکم:</strong> {inspectedRecord.rulingClassification}
                    </div>
                    {inspectedRecord.quranReference && (
                      <div>
                        <strong>قرآن:</strong> {inspectedRecord.quranReference}
                      </div>
                    )}
                    {inspectedRecord.hadithReference && (
                      <div>
                        <strong>حدیث:</strong> {inspectedRecord.hadithReference}
                      </div>
                    )}
                    {inspectedRecord.hanafiFiqhReference && (
                      <div>
                        <strong>فقہی حوالہ:</strong> {inspectedRecord.hanafiFiqhReference}
                      </div>
                    )}
                    <div>
                      <strong>تکرار کی جانچ:</strong> {inspectedRecord.duplicateCheckStatus} ·{' '}
                      <strong>علمی حیثیت:</strong> {inspectedRecord.scholarlyReviewStatus}
                    </div>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-sm text-[#78716C]">کوئی ریکارڈ منتخب نہیں۔</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ADD NEW VERIFIED QUESTION WITH DUPLICATE PREVENTION */}
      {activeTab === 'add' && (
        <form
          onSubmit={handleSubmitNewQuestion}
          className="bg-white border border-[#E4DFD3] rounded-xl p-6 sm:p-8 max-w-4xl mx-auto space-y-6"
        >
          <div className="pb-4 border-b border-[#E4DFD3]">
            <h2 className="text-2xl font-bold text-[#1C1917] font-urdu">
              نیا سوال و جواب شامل کریں (خودکار تکرار و تصدیق جانچ)
            </h2>
            <p className="text-sm text-[#57534E] font-urdu-tight mt-1">
              نیا ریکارڈ شامل کرنے سے پہلے نظام خودکار طور پر تمام موجودہ سوالات سے مطابقت جانچتا ہے اور مستند حوالہ کے بغیر اشاعت روک دیتا ہے۔
            </p>
          </div>

          {formErrors.length > 0 && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-4 space-y-1 text-sm text-[#991B1B] font-ui">
              <div className="font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                درج ذیل شرائط پوری کرنا لازم ہے:
              </div>
              <ul className="list-disc pr-5 space-y-1">
                {formErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {duplicateWarning && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-4 text-sm text-[#92400E] font-ui flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">متکرر یا ملتا جلتا سوال مسترد کر دیا گیا</div>
                <p className="mt-1">{duplicateWarning}</p>
              </div>
            </div>
          )}

          {saveSuccessMsg && (
            <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg p-4 text-sm text-[#14532D] font-ui flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1C1917] mb-1.5 font-ui">
                بنیادی زمرہ (16 ابواب)
              </label>
              <select
                value={mainCategoryId}
                onChange={(e) => handleCategoryChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}. {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1917] mb-1.5 font-ui">
                ذیلی موضوع
              </label>
              <select
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              >
                {selectedCategoryObj.subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#1C1917] mb-1.5 font-ui">
                مکمل کتابی سوال (Complete Book Question)
              </label>
              <input
                type="text"
                value={bookQuestion}
                onChange={(e) => setBookQuestion(e.target.value)}
                placeholder="مثلاً: شریعتِ مطہرہ کے مطابق وضو کے کتنے فرائض ہیں؟"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-urdu-tight"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1917] mb-1.5 font-ui">
                مکمل مگر آسان کتابی جواب (Complete Book Answer)
              </label>
              <textarea
                rows={3}
                value={bookAnswer}
                onChange={(e) => setBookAnswer(e.target.value)}
                placeholder="واضح اور مستند جواب عام فہم اردو میں درج کریں..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-urdu-tight"
              />
            </div>
          </div>

          {/* Synchronized MCQ Fields */}
          <div className="pt-4 border-t border-[#EFECE4] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#14532D] font-ui">
                ہم آہنگ مختصر ایم سی کیو فارمیٹ
              </h3>
              <button
                type="button"
                onClick={handleRunDuplicateCheck}
                className="text-xs px-3 py-1.5 bg-[#EFECE4] hover:bg-[#E4DFD3] rounded-md font-ui"
              >
                تکرار چیک کریں
              </button>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1917] mb-1.5 font-ui">
                مختصر ایم سی کیو سوال (5 تا 15 الفاظ)
              </label>
              <input
                type="text"
                value={mcqQuestion}
                onChange={(e) => setMcqQuestion(e.target.value)}
                placeholder="مثلاً: وضو کے کتنے فرض ہیں؟"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-urdu-tight"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={optionA}
                onChange={(e) => setOptionA(e.target.value)}
                placeholder="آپشن (1) / A"
                className="px-3.5 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
              <input
                type="text"
                value={optionB}
                onChange={(e) => setOptionB(e.target.value)}
                placeholder="آپشن (2) / B"
                className="px-3.5 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
              <input
                type="text"
                value={optionC}
                onChange={(e) => setOptionC(e.target.value)}
                placeholder="آپشن (3) / C"
                className="px-3.5 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
              <input
                type="text"
                value={optionD}
                onChange={(e) => setOptionD(e.target.value)}
                placeholder="آپشن (4) / D"
                className="px-3.5 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1 font-ui">
                  درست آپشن
                </label>
                <select
                  value={correctOption}
                  onChange={(e) => setCorrectOption(e.target.value as CorrectOptionKey)}
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
                >
                  <option value="A">آپشن (1) / A</option>
                  <option value="B">آپشن (2) / B</option>
                  <option value="C">آپشن (3) / C</option>
                  <option value="D">آپشن (4) / D</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1 font-ui">
                  معیارِ دشواری
                </label>
                <select
                  value={difficultyLevel}
                  onChange={(e) => setDifficultyLevel(e.target.value as DifficultyLevel)}
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
                >
                  <option value="بنیادی">بنیادی</option>
                  <option value="متوسط">متوسط</option>
                  <option value="اعلیٰ">اعلیٰ</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1 font-ui">
                  تصدیقی حیثیت
                </label>
                <select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
                >
                  <option value="Pending Scholarly Review">
                    زیرِ نظر ثانی (Pending Scholarly Review)
                  </option>
                  <option value="Verified">مصدقہ (براہِ راست شائع کریں)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Arabic & Authentic Sources */}
          <div className="pt-4 border-t border-[#EFECE4] space-y-4">
            <h3 className="text-base font-bold text-[#14532D] font-ui">
              عربی متن، ترجمہ اور مستند حوالہ جات
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1 font-ui">
                  عربی متن قوسین میں (اختیاری)
                </label>
                <input
                  type="text"
                  value={arabicText}
                  onChange={(e) => setArabicText(e.target.value)}
                  placeholder="(اللّٰهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا)"
                  className="w-full px-3 py-2 text-base bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-arabic"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1 font-ui">
                  مستند اردو ترجمہ (عربی متن ہو تو لازمی)
                </label>
                <input
                  type="text"
                  value={urduTranslation}
                  onChange={(e) => setUrduTranslation(e.target.value)}
                  placeholder="مستند ترجمہ اور مترجم کا حوالہ"
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={quranReference}
                onChange={(e) => setQuranReference(e.target.value)}
                placeholder="قرآنی حوالہ (مثلاً سورۃ البقرۃ، آیت 183)"
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
              <input
                type="text"
                value={hadithReference}
                onChange={(e) => setHadithReference(e.target.value)}
                placeholder="حدیث حوالہ (مثلاً صحیح بخاری)"
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
              <input
                type="text"
                value={hanafiFiqhReference}
                onChange={(e) => setHanafiFiqhReference(e.target.value)}
                placeholder="فقہی حوالہ (مثلاً نور الایضاح / بہشتی زیور)"
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={rulingBasis}
                onChange={(e) => setRulingBasis(e.target.value as RulingBasis)}
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              >
                <option value="قرآن مجید">بنیاد: قرآن مجید</option>
                <option value="حدیث مبارکہ">بنیاد: حدیث مبارکہ</option>
                <option value="مستند فقہ">بنیاد: مستند فقہ</option>
                <option value="قرآن و حدیث">بنیاد: قرآن و حدیث</option>
                <option value="قرآن و مستند فقہ">بنیاد: قرآن و مستند فقہ</option>
                <option value="حدیث و مستند فقہ">بنیاد: حدیث و مستند فقہ</option>
                <option value="قرآن، حدیث و مستند فقہ">بنیاد: قرآن، حدیث و مستند فقہ</option>
              </select>
              <select
                value={rulingClassification}
                onChange={(e) => setRulingClassification(e.target.value as RulingClassification)}
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              >
                <option value="فرض">درجہ: فرض</option>
                <option value="واجب">درجہ: واجب</option>
                <option value="سنت">درجہ: سنت</option>
                <option value="مستحب">درجہ: مستحب</option>
                <option value="مباح">درجہ: مباح</option>
                <option value="مکروہ">درجہ: مکروہ</option>
                <option value="حرام">درجہ: حرام</option>
                <option value="عقیدہ">درجہ: عقیدہ</option>
                <option value="شرعی حکم">درجہ: شرعی حکم</option>
                <option value="تاریخی و اخلاقی معلومات">درجہ: تاریخی و اخلاقی معلومات</option>
              </select>
              <input
                type="text"
                value={explanationNote}
                onChange={(e) => setExplanationNote(e.target.value)}
                placeholder="مختصر وضاحت (اختیاری)"
                className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg font-ui"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors font-ui"
            >
              <Plus className="w-4 h-4" />
              جانچ کے بعد ڈیٹابیس میں محفوظ کریں
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: SCHOLARLY REVIEW QUEUE */}
      {activeTab === 'review' && (
        <div className="bg-white border border-[#E4DFD3] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="pb-4 border-b border-[#EFECE4]">
            <h2 className="text-2xl font-bold text-[#1C1917] font-urdu">
              زیرِ نظر ثانی علمی مسائل (Pending Scholarly Review)
            </h2>
            <p className="text-sm text-[#57534E] font-urdu-tight mt-1">
              عقائد، طلاق، نکاح، میراث یا پیچیدہ مالی معاملات سے متعلق غیر مصدقہ سوالات یہاں محفوظ رہتے ہیں اور مفتی کی حتمی تصدیق کے بغیر کتاب یا ایم سی کیو مقابلے میں شائع نہیں ہوتے۔
            </p>
          </div>

          {pendingReviewRecords.length === 0 ? (
            <p className="text-sm text-[#57534E] py-6 font-urdu">
              اس وقت کوئی سوال نظرِ ثانی کا منتظر نہیں ہے۔
            </p>
          ) : (
            <div className="space-y-4">
              {pendingReviewRecords.map((item) => (
                <div
                  key={item.id}
                  className="p-5 border border-[#E4DFD3] rounded-xl bg-[#FBF9F5] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C] font-ui">
                    <span>
                      <strong className="font-mono-tabular text-[#1C1917]">{item.id}</strong> ·{' '}
                      {item.mainCategory} · {item.subcategory}
                    </span>
                    <span className="text-[#B45309] font-semibold">
                      حیثیت: {item.scholarlyReviewStatus}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1C1917] font-urdu-tight">
                    {item.bookQuestion}
                  </h3>
                  <p className="text-sm text-[#44403C] font-urdu">{item.bookAnswer}</p>
                  <div className="text-xs text-[#57534E] font-ui">
                    <strong>حوالہ:</strong>{' '}
                    {item.hanafiFiqhReference || item.quranReference || item.hadithReference}
                  </div>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(item.id, 'Verified')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] font-ui"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      علمی تصدیق کے بعد شائع کریں (Approve)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
