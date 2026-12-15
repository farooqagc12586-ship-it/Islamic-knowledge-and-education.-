import { CATEGORIES } from '../data/categories';
import { INITIAL_MASTER_QUESTIONS } from '../data/initialQuestions';
import { DuplicateMatchResult, IslamicQuestionRecord } from '../types/islamicDb';

const DB_STORAGE_KEY = 'islamic_qa_master_db_v1';
const REJECTED_LOG_KEY = 'islamic_qa_rejected_log_v1';
const QUIZ_HISTORY_KEY = 'islamic_qa_quiz_history_v1';

export interface RejectedDuplicateLog {
  id: string;
  attemptedQuestion: string;
  matchedQuestionId: string;
  matchedQuestionText: string;
  similarityScore: number;
  reason: string;
  timestamp: string;
}

export interface QuizAttemptSummary {
  id: string;
  date: string;
  categoryTitle: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  mode: 'competition' | 'practice';
}

const URDU_STOP_WORDS = new Set([
  'کا', 'کی', 'کے', 'کو', 'میں', 'سے', 'پر', 'اور', 'یا', 'ہے', 'ہیں', 'تھا', 'تھے',
  'تھی', 'ہو', 'ہوتا', 'ہوتی', 'ہوتے', 'کیا', 'کون', 'کس', 'کتنے', 'کتنی', 'کب',
  'کیوں', 'کیسا', 'کیسی', 'کیسے', 'اگر', 'تو', 'بھی', 'ہی', 'نہ', 'نہیں', 'یا',
  'اس', 'ان', 'یہ', 'وہ', 'جو', 'جس', 'جن', 'اپنے', 'اپنی', 'اپنا', 'لئے', 'لیے',
  'بارے', 'مطابق', 'شرعی', 'حکم', 'اسلام', 'مستند', 'فقہ', 'قرآن', 'حدیث',
]);

export function normalizeUrduArabicText(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // Strip diacritics
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىي]/g, 'ی')
    .replace(/ة/g, 'ہ')
    .replace(/ك/g, 'ک')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function tokenizeMeaningfulWords(text: string): Set<string> {
  const normalized = normalizeUrduArabicText(text);
  const tokens = normalized.split(' ').filter((w) => w.length > 1 && !URDU_STOP_WORDS.has(w));
  return new Set(tokens);
}

function calculateTokenSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach((word) => {
    if (b.has(word)) intersection += 1;
  });
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function checkDuplicateQuestion(
  candidateBookQuestion: string,
  candidateMcqQuestion: string,
  existingRecords: IslamicQuestionRecord[],
  excludeId?: string
): DuplicateMatchResult {
  const normBook = normalizeUrduArabicText(candidateBookQuestion);
  const normMcq = normalizeUrduArabicText(candidateMcqQuestion);
  const tokensBook = tokenizeMeaningfulWords(candidateBookQuestion);
  const tokensMcq = tokenizeMeaningfulWords(candidateMcqQuestion);

  let bestScore = 0;
  let bestMatch: IslamicQuestionRecord | undefined;
  let bestReason = '';

  for (const record of existingRecords) {
    if (excludeId && record.id === excludeId) continue;

    const exBook = normalizeUrduArabicText(record.bookQuestion);
    const exMcq = normalizeUrduArabicText(record.mcqQuestion);

    if (normBook && normBook === exBook) {
      return {
        isDuplicate: true,
        reason: `عین اسی عبارت کا کتابی سوال پہلے سے موجود ہے (${record.id})۔`,
        matchedRecord: record,
        similarityScore: 1,
      };
    }

    if (normMcq && normMcq === exMcq) {
      return {
        isDuplicate: true,
        reason: `عین اسی عبارت کا ایم سی کیو سوال پہلے سے موجود ہے (${record.id})۔`,
        matchedRecord: record,
        similarityScore: 1,
      };
    }

    const simBook = calculateTokenSimilarity(tokensBook, tokenizeMeaningfulWords(record.bookQuestion));
    const simMcq = calculateTokenSimilarity(tokensMcq, tokenizeMeaningfulWords(record.mcqQuestion));
    const simCross = calculateTokenSimilarity(tokensBook, tokenizeMeaningfulWords(record.mcqQuestion));
    const maxSim = Math.max(simBook, simMcq, simCross);

    if (maxSim > bestScore) {
      bestScore = maxSim;
      bestMatch = record;
      if (maxSim >= 0.78) {
        bestReason = `موضوع اور الفاظ میں ${Math.round(maxSim * 100)}% مشابہت پائی گئی (${record.id})۔`;
      }
    }
  }

  if (bestScore >= 0.78 && bestMatch) {
    return {
      isDuplicate: true,
      reason: bestReason,
      matchedRecord: bestMatch,
      similarityScore: bestScore,
    };
  }

  return {
    isDuplicate: false,
    matchedRecord: bestMatch,
    similarityScore: bestScore,
  };
}

export function validateQuestionRecord(record: Partial<IslamicQuestionRecord>): string[] {
  const errors: string[] = [];

  if (!record.mainCategoryId || !CATEGORIES.some((c) => c.id === record.mainCategoryId)) {
    errors.push('مستند بنیادی زمرہ (1 تا 16) منتخب کرنا ضروری ہے۔');
  }
  if (!record.subcategory || !record.subcategory.trim()) {
    errors.push('ذیلی موضوع (Subcategory) درج کرنا ضروری ہے۔');
  }
  if (!record.bookQuestion || record.bookQuestion.trim().length < 8) {
    errors.push('مکمل کتابی سوال واضح جملے میں درج کریں۔');
  }
  if (!record.bookAnswer || record.bookAnswer.trim().length < 15) {
    errors.push('مکمل مگر آسان کتابی جواب درج کریں۔');
  }
  if (!record.mcqQuestion || record.mcqQuestion.trim().length < 6) {
    errors.push('مختصر ایم سی کیو سوال درج کریں۔');
  }

  const options = [
    record.optionA?.trim() || '',
    record.optionB?.trim() || '',
    record.optionC?.trim() || '',
    record.optionD?.trim() || '',
  ];

  if (options.some((o) => o.length === 0)) {
    errors.push('چاروں ایم سی کیو آپشنز (الف، ب، ج، د) لازمی ہیں۔');
  }

  const uniqueOptions = new Set(options.map((o) => normalizeUrduArabicText(o)));
  if (uniqueOptions.size < 4) {
    errors.push('چاروں ایم سی کیو آپشنز ایک دوسرے سے مختلف ہونے چاہئیں۔');
  }

  if (!record.correctOption || !['A', 'B', 'C', 'D'].includes(record.correctOption)) {
    errors.push('درست آپشن کی نشاندہی ضروری ہے۔');
  }

  const hasReference = Boolean(
    record.quranReference?.trim() ||
      record.hadithReference?.trim() ||
      record.hanafiFiqhReference?.trim()
  );
  if (!hasReference) {
    errors.push('کم از کم ایک مستند حوالہ (قرآن، حدیث یا مستند فقہ) درج کرنا غیر متنازع شرط ہے۔');
  }

  if (record.arabicText && record.arabicText.trim()) {
    const trimmed = record.arabicText.trim();
    if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) {
      errors.push('قرآنی یا عربی متن کو دو قوسین ( ... ) کے اندر رکھنا لازم ہے۔');
    }
    if (!record.urduTranslation || !record.urduTranslation.trim()) {
      errors.push('عربی متن کے ساتھ مستند اردو ترجمہ الگ درج کرنا ضروری ہے۔');
    }
  }

  return errors;
}

export function generateNextQuestionId(records: IslamicQuestionRecord[]): string {
  let maxNum = 0;
  for (const r of records) {
    const match = /^IQ-(\d+)$/.exec(r.id);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `IQ-${String(next).padStart(4, '0')}`;
}

function normalizeRulingBasis(basis: string): IslamicQuestionRecord['rulingBasis'] {
  if (basis === 'حنفی فقہ') return 'مستند فقہ';
  if (basis === 'قرآن اور حنفی فقہ') return 'قرآن و مستند فقہ';
  if (basis === 'حدیث اور حنفی فقہ') return 'حدیث و مستند فقہ';
  if (basis === 'قرآن، حدیث اور حنفی فقہ') return 'قرآن، حدیث و مستند فقہ';
  return basis as IslamicQuestionRecord['rulingBasis'];
}

export function loadMasterDatabase(): IslamicQuestionRecord[] {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(INITIAL_MASTER_QUESTIONS));
      return INITIAL_MASTER_QUESTIONS;
    }
    const parsed = JSON.parse(raw) as IslamicQuestionRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(INITIAL_MASTER_QUESTIONS));
      return INITIAL_MASTER_QUESTIONS;
    }

    const initialMap = new Map(INITIAL_MASTER_QUESTIONS.map((item) => [item.id, item]));
    const parsedMap = new Map(parsed.map((item) => [item.id, item]));

    // Refresh built-in questions from INITIAL_MASTER_QUESTIONS while preserving verification status edits
    const refreshedInitial = INITIAL_MASTER_QUESTIONS.map((base) => {
      const existing = parsedMap.get(base.id);
      if (!existing) return base;
      return {
        ...base,
        verificationStatus: existing.verificationStatus || base.verificationStatus,
        scholarlyReviewStatus: existing.scholarlyReviewStatus || base.scholarlyReviewStatus,
      };
    });

    // Preserve any user-created custom questions beyond INITIAL_MASTER_QUESTIONS
    const customRecords = parsed
      .filter((item) => !initialMap.has(item.id))
      .map((item) => ({
        ...item,
        rulingBasis: normalizeRulingBasis(item.rulingBasis),
      }));

    const merged = [...refreshedInitial, ...customRecords];
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return INITIAL_MASTER_QUESTIONS;
  }
}

export function saveMasterDatabase(records: IslamicQuestionRecord[]): boolean {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(records));
    const verified = localStorage.getItem(DB_STORAGE_KEY);
    return Boolean(verified && JSON.parse(verified).length === records.length);
  } catch {
    return false;
  }
}

export function loadRejectedDuplicatesLog(): RejectedDuplicateLog[] {
  try {
    const raw = localStorage.getItem(REJECTED_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendRejectedDuplicateLog(entry: RejectedDuplicateLog): RejectedDuplicateLog[] {
  const current = loadRejectedDuplicatesLog();
  const updated = [entry, ...current].slice(0, 100);
  try {
    localStorage.setItem(REJECTED_LOG_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function loadQuizHistory(): QuizAttemptSummary[] {
  try {
    const raw = localStorage.getItem(QUIZ_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendQuizHistory(entry: QuizAttemptSummary): QuizAttemptSummary[] {
  const current = loadQuizHistory();
  const updated = [entry, ...current].slice(0, 30);
  try {
    localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function exportDatabaseBackup(records: IslamicQuestionRecord[]): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    bookTitle: 'اسلامی تعلیمات: آسان اور مختصر سوالات و جوابات',
    totalRecords: records.length,
    verifiedRecords: records.filter((r) => r.verificationStatus === 'Verified').length,
    pendingScholarlyReview: records.filter((r) => r.verificationStatus === 'Pending Scholarly Review').length,
    records,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `islamic-qa-master-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
