export type CorrectOptionKey = 'A' | 'B' | 'C' | 'D';

export type VerificationStatus =
  | 'Verified'
  | 'Pending Scholarly Review'
  | 'Rejected Duplicate';

export type ScholarlyReviewStatus =
  | 'Approved'
  | 'Pending Review'
  | 'Requires Mufti Verification';

export type DifficultyLevel = 'بنیادی' | 'متوسط' | 'اعلیٰ';

export type DuplicateCheckStatus = 'Unique' | 'Near Duplicate Rejected';

export type RulingBasis =
  | 'قرآن مجید'
  | 'حدیث مبارکہ'
  | 'مستند فقہ'
  | 'قرآن و حدیث'
  | 'قرآن و مستند فقہ'
  | 'حدیث و مستند فقہ'
  | 'قرآن، حدیث و مستند فقہ';

export type RulingClassification =
  | 'فرض'
  | 'واجب'
  | 'سنت'
  | 'مستحب'
  | 'مباح'
  | 'مکروہ'
  | 'حرام'
  | 'عقیدہ'
  | 'شرعی حکم'
  | 'تاریخی و اخلاقی معلومات';

export interface IslamicQuestionRecord {
  id: string;
  mainCategoryId: number;
  mainCategory: string;
  subcategory: string;
  bookQuestion: string;
  bookAnswer: string;
  mcqQuestion: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: CorrectOptionKey;
  arabicText?: string;
  urduTranslation?: string;
  quranReference?: string;
  hadithReference?: string;
  hanafiFiqhReference?: string;
  rulingBasis: RulingBasis;
  rulingClassification: RulingClassification;
  explanationNote?: string;
  verificationStatus: VerificationStatus;
  scholarlyReviewStatus: ScholarlyReviewStatus;
  difficultyLevel: DifficultyLevel;
  batchNumber: number;
  duplicateCheckStatus: DuplicateCheckStatus;
  createdAt?: string;
}

export interface CategoryDefinition {
  id: number;
  title: string;
  englishTitle: string;
  description: string;
  targetCount: number;
  subcategories: string[];
}

export interface AuthenticSourceInfo {
  id: string;
  title: string;
  author: string;
  category: 'قرآن و تفسیر' | 'کتبِ حدیث' | 'مستند فقہ و فتاویٰ';
  description: string;
}

export interface DuplicateMatchResult {
  isDuplicate: boolean;
  reason?: string;
  matchedRecord?: IslamicQuestionRecord;
  similarityScore: number;
}

export interface QuizSessionConfig {
  categoryId: number | 'all';
  difficulty: DifficultyLevel | 'all';
  questionCount: number;
  timerSecondsPerQuestion: number; // 0 means untimed practice
}
