import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Database,
  Trophy,
  BarChart3,
  ShieldCheck,
  Layers,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { AppearanceSettingsModal } from './components/AppearanceSettingsModal';
import { AuthorWhatsappBar } from './components/AuthorWhatsappBar';
import { BookReaderView, BookSectionMode } from './components/BookReaderView';
import { DatabaseManagerView } from './components/DatabaseManagerView';
import { McqCompetitionView } from './components/McqCompetitionView';
import { ProgressReportView } from './components/ProgressReportView';
import { SocialPostStudioView } from './components/SocialPostStudioView';
import { AppearanceProvider, useAppearance } from './context/AppearanceContext';
import { BOOK_METADATA, CATEGORIES } from './data/categories';
import { IslamicQuestionRecord, VerificationStatus } from './types/islamicDb';
import {
  appendRejectedDuplicateLog,
  checkDuplicateQuestion,
  generateNextQuestionId,
  loadMasterDatabase,
  loadRejectedDuplicatesLog,
  RejectedDuplicateLog,
  saveMasterDatabase,
  validateQuestionRecord,
} from './utils/databaseEngine';

type ActiveSection = 'overview' | 'book' | 'mcq' | 'social-posts' | 'database' | 'progress';

function AppShell() {
  const { openCustomizer } = useAppearance();
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [requestedChapter, setRequestedChapter] = useState<{ id: number; nonce: number } | null>(
    null
  );
  const [requestedSection, setRequestedSection] = useState<{
    mode: BookSectionMode;
    nonce: number;
  } | null>(null);
  const [requestedPrePrintNonce, setRequestedPrePrintNonce] = useState<number>(0);
  const [requestedSocialPostId, setRequestedSocialPostId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<IslamicQuestionRecord[]>(() => loadMasterDatabase());
  const [rejectedLogs, setRejectedLogs] = useState<RejectedDuplicateLog[]>(() =>
    loadRejectedDuplicatesLog()
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleOpenMcqPost = (question?: IslamicQuestionRecord) => {
    if (question?.id) {
      setRequestedSocialPostId(question.id);
    }
    setActiveSection('social-posts');
  };

  const handleOpenFullBookPreview = () => {
    setRequestedSection({ mode: 'cover', nonce: Date.now() });
    setRequestedPrePrintNonce((prev) => prev + 1);
    setActiveSection('book');
  };

  const verifiedCount = useMemo(
    () => questions.filter((q) => q.verificationStatus === 'Verified').length,
    [questions]
  );
  const pendingCount = useMemo(
    () => questions.filter((q) => q.verificationStatus === 'Pending Scholarly Review').length,
    [questions]
  );

  const handleAddQuestion = (record: IslamicQuestionRecord): boolean => {
    const updated = [...questions, record];
    const ok = saveMasterDatabase(updated);
    if (ok) {
      setQuestions(updated);
    }
    return ok;
  };

  const handleUpdateStatus = (id: string, status: VerificationStatus) => {
    const updated = questions.map((q) =>
      q.id === id
        ? {
            ...q,
            verificationStatus: status,
            scholarlyReviewStatus:
              status === 'Verified' ? ('Approved' as const) : ('Requires Mufti Verification' as const),
          }
        : q
    );
    if (saveMasterDatabase(updated)) {
      setQuestions(updated);
    }
  };

  const handleLogRejectedDuplicate = (entry: RejectedDuplicateLog) => {
    setRejectedLogs(appendRejectedDuplicateLog(entry));
  };

  const handleImportBatch = (incoming: IslamicQuestionRecord[]) => {
    let working = [...questions];
    let added = 0;
    let duplicates = 0;
    let invalid = 0;

    for (const raw of incoming) {
      const errors = validateQuestionRecord(raw);
      if (errors.length > 0) {
        invalid += 1;
        continue;
      }

      const dup = checkDuplicateQuestion(raw.bookQuestion, raw.mcqQuestion, working);
      if (dup.isDuplicate && dup.matchedRecord) {
        duplicates += 1;
        const logEntry: RejectedDuplicateLog = {
          id: `DUP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          attemptedQuestion: raw.bookQuestion,
          matchedQuestionId: dup.matchedRecord.id,
          matchedQuestionText: dup.matchedRecord.bookQuestion,
          similarityScore: dup.similarityScore,
          reason: dup.reason || 'درآمد شدہ بیچ میں متکرر سوال',
          timestamp: new Date().toLocaleString('ur-PK'),
        };
        setRejectedLogs(appendRejectedDuplicateLog(logEntry));
        continue;
      }

      const catObj = CATEGORIES.find((c) => c.id === raw.mainCategoryId);
      const nextId = generateNextQuestionId(working);
      working.push({
        ...raw,
        id: nextId,
        mainCategory: catObj ? catObj.title : raw.mainCategory,
        duplicateCheckStatus: 'Unique',
        createdAt: new Date().toISOString(),
      });
      added += 1;
    }

    if (added > 0 && saveMasterDatabase(working)) {
      setQuestions(working);
    }

    return { added, duplicates, invalid };
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Strict 3-Zone Top Bar */}
      <header className="no-print bg-white border-b border-[#E4DFD3]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => setActiveSection('overview')}
            className="text-xl font-bold text-[#14532D] whitespace-nowrap shrink-0 font-urdu-tight hover:opacity-85 transition-opacity"
          >
            {BOOK_METADATA.title}
          </button>

          {/* Zone 2: 4 Single-line Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E] font-ui">
            <button
              type="button"
              onClick={() => setActiveSection('book')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'book'
                  ? 'text-[#14532D] border-[#14532D] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              مکمل کتاب
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('mcq')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'mcq'
                  ? 'text-[#14532D] border-[#14532D] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              ایم سی کیو مقابلہ
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('social-posts')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'social-posts'
                  ? 'text-[#14532D] border-[#14532D] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              4 آپشن سوشل پوسٹ
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('database')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'database'
                  ? 'text-[#14532D] border-[#14532D] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              ماسٹر ڈیٹابیس
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('progress')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'progress'
                  ? 'text-[#14532D] border-[#14532D] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              پیش رفت رپورٹ
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('mcq')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 font-ui"
            >
              مقابلہ شروع کریں
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-[#EFECE4] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-ui">
          {(
            [
              { id: 'overview', label: 'مرکزی صفحہ' },
              { id: 'book', label: 'مکمل کتاب' },
              { id: 'mcq', label: 'ایم سی کیو مقابلہ' },
              { id: 'social-posts', label: '4 آپشن سوشل پوسٹ' },
              { id: 'database', label: 'ماسٹر ڈیٹابیس' },
              { id: 'progress', label: 'پیش رفت' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`whitespace-nowrap shrink-0 py-1 ${
                activeSection === tab.id ? 'text-[#14532D] font-bold' : 'text-[#57534E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeSection === 'overview' && (
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
            {/* Editorial 2-Column Split Hero */}
            <section className="bg-white border border-[#E4DFD3] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-5">
                <div className="text-xs text-[#78716C] font-ui">
                  مستند اہلِ سنت والجماعت · قرآن و حدیث · فقہِ اسلامی
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1C1917] font-urdu [text-wrap:balance]">
                  {BOOK_METADATA.title}: {BOOK_METADATA.subtitle}
                </h1>
                <p className="text-base sm:text-lg text-[#44403C] font-urdu max-w-2xl">
                  اسکول کے طلبہ و طالبات اور عام مسلمانوں کے لیے مستند اسلامی عقائد، عبادات، خاندانی احکام، میراث اور روزمرہ حلال و حرام کے مسائل پر مبنی ایک ہی مرکزی ذخیرے سے تیار کردہ مکمل کتاب اور چار آپشن والا ایم سی کیو مقابلہ نظام۔
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveSection('book')}
                    className="qa-custom-btn inline-flex items-center gap-2 font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors font-ui whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4" />
                    مکمل کتاب پڑھیں
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('mcq')}
                    className="qa-custom-btn inline-flex items-center gap-2 font-semibold text-[#1C1917] bg-[#EFECE4] rounded-lg hover:bg-[#E4DFD3] transition-colors font-ui whitespace-nowrap"
                  >
                    <Trophy className="w-4 h-4" />
                    ایم سی کیو مقابلہ کھیلیں
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('social-posts')}
                    className="qa-custom-btn inline-flex items-center gap-2 font-semibold text-[#14532D] bg-[#ECFDF5] border border-[#BBF7D0] rounded-lg hover:bg-[#D1FAE5] transition-colors font-ui whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4" />
                    4 آپشن سوشل پوسٹ ٹیمپلیٹ
                  </button>
                  <button
                    type="button"
                    onClick={openCustomizer}
                    className="qa-custom-btn inline-flex items-center gap-2 font-semibold text-[#14532D] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors font-ui whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    ٹیکسٹ و رنگ کسٹمائز کریں
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 min-h-[280px] bg-[#EFECE4]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/library_manuscript_hero_1797239052797.jpg"
                    alt="مستند اسلامی کتب اور مخطوطہ"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#14532D] text-white">
                    <BookOpen className="w-12 h-12 text-[#FDE68A] mb-3" />
                    <div className="text-xl font-bold font-urdu">{BOOK_METADATA.title}</div>
                  </div>
                )}
              </div>
            </section>

            {/* Full-Width 4-Column KPI Row Below Hero */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <button
                type="button"
                onClick={() => setActiveSection('book')}
                className="bg-white border border-[#E4DFD3] rounded-xl p-6 text-right hover:border-[#14532D] transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-[#78716C] font-ui">
                  <span>مصدقہ شائع شدہ سوالات</span>
                  <BookOpen className="w-4 h-4 text-[#14532D]" />
                </div>
                <div className="text-3xl font-bold text-[#14532D] mt-2 tabular-nums font-mono-tabular">
                  {verifiedCount}
                </div>
                <div className="text-xs text-[#57534E] mt-1 font-ui">
                  کتاب اور کوئز دونوں میں ہم آہنگ
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('mcq')}
                className="bg-white border border-[#E4DFD3] rounded-xl p-6 text-right hover:border-[#14532D] transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-[#78716C] font-ui">
                  <span>بنیادی اسلامی ابواب</span>
                  <Trophy className="w-4 h-4 text-[#854D0E]" />
                </div>
                <div className="text-3xl font-bold text-[#1C1917] mt-2 tabular-nums font-mono-tabular">
                  16
                </div>
                <div className="text-xs text-[#57534E] mt-1 font-ui">
                  عقائد، عبادات، میراث و اخلاق
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('database')}
                className="bg-white border border-[#E4DFD3] rounded-xl p-6 text-right hover:border-[#14532D] transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-[#78716C] font-ui">
                  <span>زیرِ نظر ثانی مسائل</span>
                  <ShieldCheck className="w-4 h-4 text-[#B45309]" />
                </div>
                <div className="text-3xl font-bold text-[#B45309] mt-2 tabular-nums font-mono-tabular">
                  {pendingCount}
                </div>
                <div className="text-xs text-[#57534E] mt-1 font-ui">
                  مفتی کی تصدیق تک غیر شائع شدہ
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('progress')}
                className="bg-white border border-[#E4DFD3] rounded-xl p-6 text-right hover:border-[#14532D] transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-[#78716C] font-ui">
                  <span>مستند فقہی و دینی مصادر</span>
                  <BarChart3 className="w-4 h-4 text-[#14532D]" />
                </div>
                <div className="text-3xl font-bold text-[#1C1917] mt-2 tabular-nums font-mono-tabular">
                  12
                </div>
                <div className="text-xs text-[#57534E] mt-1 font-ui">
                  قرآن، صحاح ستہ و 10 مستند فقہی کتب
                </div>
              </button>
            </section>

            {/* 16 Categories & Subcategories Editorial Grid */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-[#1C1917] font-urdu">
                    سولہ (16) بنیادی موضوعات اور ذیلی کیٹیگریز
                  </h2>
                  <p className="text-xs text-[#57534E] font-ui mt-0.5">
                    ہر باب کے تحت مستند ذیلی موضوعات کی مکمل درجہ بندی
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setRequestedSection({ mode: 'toc', nonce: Date.now() });
                      setActiveSection('book');
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:underline font-ui"
                  >
                    <Layers className="w-4 h-4" />
                    مکمل کیٹیگری و سب کیٹیگری فہرست کھولیں
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('database')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#14532D] hover:underline font-ui"
                  >
                    <Database className="w-4 h-4" />
                    ماسٹر ڈیٹابیس دیکھیں
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {CATEGORIES.map((cat) => {
                  const catCount = questions.filter(
                    (q) => q.mainCategoryId === cat.id && q.verificationStatus === 'Verified'
                  ).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setRequestedChapter({ id: cat.id, nonce: Date.now() });
                        setActiveSection('book');
                      }}
                      className="bg-white border border-[#E4DFD3] rounded-xl p-5 text-right hover:border-[#14532D] transition-colors flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#78716C] font-ui tabular-nums">
                          <span className="font-semibold text-[#14532D]">
                            باب {String(cat.id).padStart(2, '0')}
                          </span>
                          <span>
                            {cat.subcategories.length} ذیلی موضوعات · {catCount} سوالات
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-[#14532D] font-urdu-tight mt-1.5">
                          {cat.title}
                        </h3>
                        <p className="text-xs text-[#57534E] font-urdu-tight mt-1 line-clamp-2">
                          {cat.description}
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-[#EFECE4] text-xs text-[#78716C] font-ui truncate">
                        {cat.subcategories.slice(0, 4).join(' · ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeSection === 'book' && (
          <BookReaderView
            questions={questions}
            requestedChapter={requestedChapter}
            requestedSection={requestedSection}
            requestedPrePrintNonce={requestedPrePrintNonce}
            onExportMcqPost={handleOpenMcqPost}
          />
        )}
        {activeSection === 'mcq' && (
          <McqCompetitionView questions={questions} onExportMcqPost={handleOpenMcqPost} />
        )}
        {activeSection === 'social-posts' && (
          <SocialPostStudioView
            questions={questions}
            initialQuestionId={requestedSocialPostId}
            onOpenFullBookPreview={handleOpenFullBookPreview}
          />
        )}
        {activeSection === 'database' && (
          <DatabaseManagerView
            questions={questions}
            onAddQuestion={handleAddQuestion}
            onUpdateStatus={handleUpdateStatus}
            onImportBatch={handleImportBatch}
            onLogRejectedDuplicate={handleLogRejectedDuplicate}
          />
        )}
        {activeSection === 'progress' && (
          <ProgressReportView questions={questions} rejectedLogs={rejectedLogs} />
        )}
      </main>

      {/* Quiet Editorial Footer with Author & WhatsApp Contact */}
      <footer className="no-print border-t border-[#E4DFD3] bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#78716C] font-ui">
          <div>
            {BOOK_METADATA.title}: {BOOK_METADATA.subtitle} — مستند اہلِ سنت والجماعت، قرآن و حدیث تعلیمی پلیٹ فارم
          </div>
          <div className="tabular-nums">
            کل مصدقہ سوالات: {verifiedCount} · زیرِ نظر ثانی: {pendingCount}
          </div>
          <AuthorWhatsappBar variant="footer" />
        </div>
      </footer>
      <AppearanceSettingsModal />
    </div>
  );
}

export default function App() {
  return (
    <AppearanceProvider>
      <AppShell />
    </AppearanceProvider>
  );
}
