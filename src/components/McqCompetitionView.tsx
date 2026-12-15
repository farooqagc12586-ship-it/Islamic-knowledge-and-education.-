import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  RotateCcw,
  Trophy,
  XCircle,
  BookOpen,
  SlidersHorizontal,
  Share2,
} from 'lucide-react';
import { useAppearance } from '../context/AppearanceContext';
import { CATEGORIES } from '../data/categories';
import { CorrectOptionKey, DifficultyLevel, IslamicQuestionRecord } from '../types/islamicDb';
import { appendQuizHistory, loadQuizHistory, QuizAttemptSummary } from '../utils/databaseEngine';
import { hasFourMcqOptions } from '../utils/mcqTemplateExporter';
import { AuthorWhatsappBar } from './AuthorWhatsappBar';
import { FormattedIslamicText } from './FormattedIslamicText';

interface McqCompetitionViewProps {
  questions: IslamicQuestionRecord[];
  onExportMcqPost?: (question?: IslamicQuestionRecord) => void;
}

type QuizPhase = 'setup' | 'active' | 'results';

interface AnsweredEntry {
  question: IslamicQuestionRecord;
  selectedOption: CorrectOptionKey | null;
  isCorrect: boolean;
}

const OPTION_KEYS: CorrectOptionKey[] = ['A', 'B', 'C', 'D'];
const OPTION_LABELS: Record<CorrectOptionKey, string> = {
  A: '(1)',
  B: '(2)',
  C: '(3)',
  D: '(4)',
};

export const McqCompetitionView: React.FC<McqCompetitionViewProps> = ({
  questions,
  onExportMcqPost,
}) => {
  const { openCustomizer } = useAppearance();
  const verifiedQuestions = useMemo(
    () => questions.filter((q) => q.verificationStatus === 'Verified'),
    [questions]
  );

  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timerSeconds, setTimerSeconds] = useState<number>(30); // 0 = untimed practice

  const [quizDeck, setQuizDeck] = useState<IslamicQuestionRecord[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<CorrectOptionKey | null>(null);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(30);
  const [answersLog, setAnswersLog] = useState<AnsweredEntry[]>([]);
  const [history, setHistory] = useState<QuizAttemptSummary[]>(() => loadQuizHistory());

  const eligiblePool = useMemo(() => {
    return verifiedQuestions.filter((q) => {
      if (selectedCategory !== 'all' && q.mainCategoryId !== selectedCategory) return false;
      if (selectedDifficulty !== 'all' && q.difficultyLevel !== selectedDifficulty) return false;
      return true;
    });
  }, [verifiedQuestions, selectedCategory, selectedDifficulty]);

  const currentQuestion = quizDeck[currentIndex];

  useEffect(() => {
    if (phase !== 'active' || timerSeconds === 0 || revealed || !currentQuestion) return;

    if (secondsLeft <= 0) {
      setRevealed(true);
      setAnswersLog((prev) => [
        ...prev,
        { question: currentQuestion, selectedOption: null, isCorrect: false },
      ]);
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [phase, timerSeconds, revealed, secondsLeft, currentQuestion]);

  const startCompetition = () => {
    if (eligiblePool.length === 0) return;
    const shuffled = [...eligiblePool].sort(() => Math.random() - 0.5);
    const count = Math.min(questionCount, shuffled.length);
    setQuizDeck(shuffled.slice(0, count));
    setCurrentIndex(0);
    setSelectedOption(null);
    setRevealed(false);
    setAnswersLog([]);
    setSecondsLeft(timerSeconds);
    setPhase('active');
  };

  const handleSelectOption = (opt: CorrectOptionKey) => {
    if (revealed || !currentQuestion) return;
    setSelectedOption(opt);
    setRevealed(true);
    const isCorrect = opt === currentQuestion.correctOption;
    setAnswersLog((prev) => [...prev, { question: currentQuestion, selectedOption: opt, isCorrect }]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < quizDeck.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setRevealed(false);
      setSecondsLeft(timerSeconds);
    } else {
      const correctCount = answersLog.filter((a) => a.isCorrect).length;
      const catTitle =
        selectedCategory === 'all'
          ? 'تمام 16 ابواب'
          : CATEGORIES.find((c) => c.id === selectedCategory)?.title || 'منتخب باب';

      const summary: QuizAttemptSummary = {
        id: `QZ-${Date.now()}`,
        date: new Date().toLocaleDateString('ur-PK'),
        categoryTitle: catTitle,
        totalQuestions: quizDeck.length,
        correctAnswers: correctCount,
        scorePercent: Math.round((correctCount / quizDeck.length) * 100),
        mode: timerSeconds > 0 ? 'competition' : 'practice',
      };
      setHistory(appendQuizHistory(summary));
      setPhase('results');
    }
  };

  const getOptionText = (q: IslamicQuestionRecord, key: CorrectOptionKey) => {
    if (key === 'A') return q.optionA;
    if (key === 'B') return q.optionB;
    if (key === 'C') return q.optionC;
    return q.optionD;
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* SETUP PHASE */}
      {phase === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E4DFD3] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="pb-4 border-b border-[#E4DFD3]">
              <div className="text-xs text-[#78716C] font-ui">
                ہم آہنگ ایم سی کیو مقابلہ نظام · {verifiedQuestions.length} مصدقہ سوالات دستیاب
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1917] font-urdu mt-1">
                اسلامی معلومات — مختصر ایم سی کیو مقابلہ
              </h1>
              <p className="text-sm text-[#57534E] font-urdu-tight mt-1">
                تمام سوالات کتاب کے مستند ذخیرے سے لیے گئے ہیں۔ ہر سوال کے چار مختصر آپشن ہیں اور جواب دینے کے بعد کتابی دلیل و حوالہ بھی سامنے آتا ہے۔
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-[#1C1917] mb-2 font-ui">
                  موضوع / باب منتخب کریں
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) =>
                    setSelectedCategory(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D] font-ui"
                >
                  <option value="all">تمام 16 ابواب (جامع مقابلہ)</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}. {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1C1917] mb-2 font-ui">
                  معیارِ دشواری
                </label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) =>
                    setSelectedDifficulty(e.target.value as DifficultyLevel | 'all')
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D] font-ui"
                >
                  <option value="all">تمام درجات</option>
                  <option value="بنیادی">بنیادی (اسکول طلبہ و عام فہم)</option>
                  <option value="متوسط">متوسط</option>
                  <option value="اعلیٰ">اعلیٰ (فقہی تفصیلات)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1C1917] mb-2 font-ui">
                  سوالات کی تعداد
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 20, 50].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuestionCount(num)}
                      className={`py-2 text-sm rounded-lg border transition-colors tabular-nums font-ui ${
                        questionCount === num
                          ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                          : 'bg-[#FBF9F5] text-[#292524] border-[#E4DFD3] hover:bg-[#EFECE4]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1C1917] mb-2 font-ui">
                  مقابلے کا وقت فی سوال
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'بلا ٹائمر', value: 0 },
                    { label: '20 سیکنڈ', value: 20 },
                    { label: '30 سیکنڈ', value: 30 },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setTimerSeconds(item.value)}
                      className={`py-2 text-xs sm:text-sm rounded-lg border transition-colors font-ui ${
                        timerSeconds === item.value
                          ? 'bg-[#14532D] text-white border-[#14532D] font-semibold'
                          : 'bg-[#FBF9F5] text-[#292524] border-[#E4DFD3] hover:bg-[#EFECE4]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-[#57534E] font-ui tabular-nums">
                اس فلٹر کے تحت دستیاب مصدقہ سوالات: <strong className="text-[#1C1917]">{eligiblePool.length}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {onExportMcqPost && (
                  <button
                    type="button"
                    onClick={() => onExportMcqPost(eligiblePool[0])}
                    className="qa-custom-btn inline-flex items-center gap-2 font-medium text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors font-ui whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4" />
                    4 آپشن سوشل پوسٹ ٹیمپلیٹ
                  </button>
                )}
                <button
                  type="button"
                  onClick={openCustomizer}
                  className="qa-custom-btn inline-flex items-center gap-2 font-medium text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors font-ui whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  ٹیکسٹ و رنگ کسٹمائز
                </button>
                <button
                  type="button"
                  disabled={eligiblePool.length === 0}
                  onClick={startCompetition}
                  className="qa-custom-btn inline-flex items-center gap-2 font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors disabled:opacity-40 font-ui whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4" />
                  مقابلہ شروع کریں
                </button>
              </div>
            </div>
          </div>

          {/* Recent Scores Card */}
          <aside className="lg:col-span-4 bg-white border border-[#E4DFD3] rounded-xl p-6">
            <h2 className="text-base font-bold text-[#1C1917] pb-3 border-b border-[#EFECE4] font-ui">
              حالیہ مقابلوں کا ریکارڈ
            </h2>
            {history.length === 0 ? (
              <p className="text-sm text-[#78716C] py-6 font-urdu-tight">
                ابھی کوئی مقابلہ مکمل نہیں ہوا۔ پہلا کوئز شروع کریں۔
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#EFECE4]">
                {history.slice(0, 6).map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1C1917] font-ui truncate">
                        {item.categoryTitle}
                      </div>
                      <div className="text-xs text-[#78716C] font-ui tabular-nums">
                        {item.date} · {item.correctAnswers}/{item.totalQuestions} درست
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#14532D] tabular-nums font-mono-tabular shrink-0">
                      {item.scorePercent}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ACTIVE COMPETITION PHASE */}
      {phase === 'active' && currentQuestion && (
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Progress Header */}
          <div className="bg-white border border-[#E4DFD3] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-[#44403C] font-ui tabular-nums">
              سوال <strong className="text-[#1C1917]">{currentIndex + 1}</strong> از{' '}
              <strong className="text-[#1C1917]">{quizDeck.length}</strong>
              <span className="mx-2 text-[#A8A29E]">·</span>
              <span>{currentQuestion.mainCategory}</span>
            </div>
            <div className="flex items-center gap-4">
              {timerSeconds > 0 && (
                <div
                  className={`inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums font-ui ${
                    secondsLeft <= 7 ? 'text-[#B91C1C]' : 'text-[#14532D]'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>{secondsLeft} سیکنڈ</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="text-xs text-[#78716C] hover:text-[#1C1917] underline font-ui"
              >
                واپس جائیں
              </button>
            </div>
          </div>

          {/* Question & Options Card */}
          <div className="qa-post-card rounded-xl space-y-6">
            <div className="qa-post-meta flex flex-wrap items-center justify-between gap-2 font-ui">
              <div>
                {currentQuestion.subcategory} · درجہ: {currentQuestion.difficultyLevel} ·{' '}
                <span className="font-mono-tabular">{currentQuestion.id}</span>
              </div>
              {onExportMcqPost && hasFourMcqOptions(currentQuestion) && (
                <button
                  type="button"
                  onClick={() => onExportMcqPost(currentQuestion)}
                  className="qa-custom-btn-sm inline-flex items-center gap-1.5 font-semibold text-white bg-[#14532D] rounded-md hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  ٹیمپلیٹ پوسٹ ایکسپورٹ
                </button>
              )}
            </div>

            <h2 className="qa-post-question font-bold font-urdu">
              <FormattedIslamicText text={currentQuestion.mcqQuestion} />
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {OPTION_KEYS.map((key) => {
                const text = getOptionText(currentQuestion, key);
                const isSelected = selectedOption === key;
                const isCorrectOpt = currentQuestion.correctOption === key;

                let btnStyle =
                  'bg-[#FBF9F5] border-[#E4DFD3] text-[#1C1917] hover:border-[#14532D] hover:bg-[#F3F0E7]';
                let statusTag = '';

                if (revealed) {
                  if (isCorrectOpt) {
                    btnStyle = 'bg-[#ECFDF5] border-[#15803D] text-[#14532D] font-semibold';
                    statusTag = 'درست جواب';
                  } else if (isSelected && !isCorrectOpt) {
                    btnStyle = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                    statusTag = 'غلط انتخاب';
                  } else {
                    btnStyle = 'bg-[#FBF9F5] border-[#EFECE4] text-[#78716C] opacity-75';
                  }
                }

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={revealed}
                    onClick={() => handleSelectOption(key)}
                    className={`qa-custom-btn rounded-xl border text-right transition-colors flex items-center justify-between gap-3 min-h-[56px] ${btnStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold tabular-nums font-ui shrink-0">
                        {OPTION_LABELS[key]}
                      </span>
                      <span className="text-[length:var(--qa-post-text-size)] font-urdu-tight">
                        <FormattedIslamicText text={text} />
                      </span>
                    </div>
                    {revealed && isCorrectOpt && (
                      <span className="inline-flex items-center gap-1 text-xs font-ui shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        {statusTag}
                      </span>
                    )}
                    {revealed && isSelected && !isCorrectOpt && (
                      <span className="inline-flex items-center gap-1 text-xs font-ui shrink-0">
                        <XCircle className="w-4 h-4" />
                        {statusTag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Revealed Synchronized Book Explanation */}
            {revealed && (
              <div className="pt-5 border-t border-[#E4DFD3] space-y-4">
                <div className="qa-post-arabic-box rounded-lg p-5 space-y-2.5">
                  <div className="qa-post-ref-label flex items-center gap-2 text-xs font-bold font-ui">
                    <BookOpen className="w-4 h-4" />
                    کتابی وضاحت اور مستند حوالہ
                  </div>
                  <p className="qa-post-answer font-urdu">
                    <FormattedIslamicText text={currentQuestion.bookAnswer} />
                  </p>
                  {currentQuestion.arabicText && (
                    <p className="qa-post-arabic font-arabic pt-2">
                      {currentQuestion.arabicText}
                    </p>
                  )}
                  {currentQuestion.urduTranslation && (
                    <p className="qa-post-text font-urdu-tight">
                      <strong>ترجمہ:</strong>{' '}
                      <FormattedIslamicText text={currentQuestion.urduTranslation} />
                    </p>
                  )}
                  <div className="qa-post-ref font-ui pt-2 border-t">
                    <FormattedIslamicText
                      text={[
                        currentQuestion.quranReference ? `قرآن: ${currentQuestion.quranReference}` : '',
                        currentQuestion.hadithReference ? `حدیث: ${currentQuestion.hadithReference}` : '',
                        currentQuestion.hanafiFiqhReference
                          ? `فقہی حوالہ: ${currentQuestion.hanafiFiqhReference}`
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="qa-custom-btn font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors font-ui whitespace-nowrap"
                  >
                    {currentIndex + 1 < quizDeck.length ? 'اگلا سوال' : 'نتیجہ دیکھیں'}
                  </button>
                </div>
              </div>
            )}

            <AuthorWhatsappBar variant="post" />
          </div>
        </div>
      )}

      {/* RESULTS PHASE */}
      {phase === 'results' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-white border border-[#E4DFD3] rounded-xl p-8 text-center space-y-4">
            <Award className="w-12 h-12 text-[#14532D] mx-auto" />
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1C1917] font-urdu">
              مقابلہ مکمل ہوا — نتیجہ
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-8 py-4 text-sm font-ui tabular-nums">
              <div>
                <div className="text-[#78716C]">کل سوالات</div>
                <div className="text-2xl font-bold text-[#1C1917] mt-1">{answersLog.length}</div>
              </div>
              <div>
                <div className="text-[#78716C]">درست جوابات</div>
                <div className="text-2xl font-bold text-[#14532D] mt-1">
                  {answersLog.filter((a) => a.isCorrect).length}
                </div>
              </div>
              <div>
                <div className="text-[#78716C]">کامیابی کا تناسب</div>
                <div className="text-2xl font-bold text-[#854D0E] mt-1">
                  {answersLog.length > 0
                    ? Math.round(
                        (answersLog.filter((a) => a.isCorrect).length / answersLog.length) * 100
                      )
                    : 0}
                  %
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startCompetition}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors font-ui"
              >
                <RotateCcw className="w-4 h-4" />
                دوبارہ مقابلہ کریں
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#EFECE4] rounded-lg hover:bg-[#E4DFD3] transition-colors font-ui"
              >
                ترتیبات تبدیل کریں
              </button>
            </div>
            <AuthorWhatsappBar variant="post" />
          </div>

          {/* Review Answers */}
          <div className="bg-white border border-[#E4DFD3] rounded-xl p-6 sm:p-8 space-y-4">
            <h3 className="text-lg font-bold text-[#1C1917] pb-3 border-b border-[#EFECE4] font-ui">
              جوابات کا تفصیلی جائزہ
            </h3>
            <div className="divide-y divide-[#EFECE4]">
              {answersLog.map((entry, i) => (
                <div key={entry.question.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-ui">
                    <span className="text-[#78716C] tabular-nums">
                      سوال {i + 1} · {entry.question.mainCategory} · {entry.question.id}
                    </span>
                    <div className="flex items-center gap-3">
                      {onExportMcqPost && hasFourMcqOptions(entry.question) && (
                        <button
                          type="button"
                          onClick={() => onExportMcqPost(entry.question)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-md hover:bg-[#EFECE4] transition-colors whitespace-nowrap"
                        >
                          <Share2 className="w-3 h-3" />
                          سوشل پوسٹ ٹیمپلیٹ
                        </button>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          entry.isCorrect ? 'text-[#14532D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {entry.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> درست
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" /> غلط
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="text-base font-bold text-[#1C1917] font-urdu-tight">
                    <FormattedIslamicText text={entry.question.mcqQuestion} />
                  </div>
                  <div className="text-sm text-[#44403C] font-ui">
                    <span>درست جواب: </span>
                    <strong className="text-[#14532D]">
                      {OPTION_LABELS[entry.question.correctOption]}{' '}
                      <FormattedIslamicText
                        text={getOptionText(entry.question, entry.question.correctOption)}
                      />
                    </strong>
                    {!entry.isCorrect && entry.selectedOption && (
                      <span className="mr-4 text-[#B91C1C]">
                        (آپ کا انتخاب:{' '}
                        <FormattedIslamicText
                          text={getOptionText(entry.question, entry.selectedOption)}
                        />
                        )
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
