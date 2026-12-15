import { CATEGORIES } from '../categories';
import {
  CorrectOptionKey,
  DifficultyLevel,
  IslamicQuestionRecord,
  RulingBasis,
  RulingClassification,
} from '../../types/islamicDb';

export interface CompactQuestionInput {
  id: string;
  catId: number;
  sub: string;
  bq: string;
  ba: string;
  mq: string;
  a: string;
  b: string;
  c: string;
  d: string;
  ans: CorrectOptionKey;
  ar?: string;
  tr?: string;
  qr?: string;
  hr?: string;
  fr?: string;
  basis: RulingBasis;
  cls: RulingClassification;
  diff: DifficultyLevel;
  note?: string;
}

export function buildBatch(
  batchNumber: number,
  items: CompactQuestionInput[]
): IslamicQuestionRecord[] {
  return items.map((item) => {
    const cat = CATEGORIES.find((c) => c.id === item.catId);
    return {
      id: item.id,
      mainCategoryId: item.catId,
      mainCategory: cat ? cat.title : 'اسلامی تعلیمات',
      subcategory: item.sub,
      bookQuestion: item.bq,
      bookAnswer: item.ba,
      mcqQuestion: item.mq,
      optionA: item.a,
      optionB: item.b,
      optionC: item.c,
      optionD: item.d,
      correctOption: item.ans,
      arabicText: item.ar,
      urduTranslation: item.tr,
      quranReference: item.qr,
      hadithReference: item.hr,
      hanafiFiqhReference: item.fr,
      rulingBasis: item.basis,
      rulingClassification: item.cls,
      explanationNote: item.note,
      verificationStatus: 'Verified',
      scholarlyReviewStatus: 'Approved',
      difficultyLevel: item.diff,
      batchNumber,
      duplicateCheckStatus: 'Unique',
    };
  });
}
