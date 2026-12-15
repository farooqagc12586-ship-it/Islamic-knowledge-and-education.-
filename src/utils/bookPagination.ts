import { AUTHOR_FOREWORD_PAGES, UploadedBookPage } from '../data/authorForewordPages';
import { AUTHENTIC_SOURCES, BOOK_METADATA, CATEGORIES } from '../data/categories';
import { IslamicQuestionRecord } from '../types/islamicDb';
import { PageExportSettings } from './bookExporter';

export interface BookQAPageItem {
  question: IslamicQuestionRecord;
  questionNumber: number;
  isFirstInChapter: boolean;
  chapterId: number;
  chapterTitle: string;
  chapterDescription: string;
}

export interface TocCategoryEntry {
  categoryId: number;
  rowLabel: string;
  title: string;
  description: string;
  count: number;
  startPage: number;
  kind: 'front' | 'chapter' | 'back';
  subcategories: Array<{ name: string; count: number }>;
}

export interface SubjectIndexEntry {
  subcategory: string;
  categoryId: number;
  categoryTitle: string;
  count: number;
  pageNumber: number;
}

export type BookPage =
  | {
      type: 'cover';
      pageNumber: number;
      totalQuestions: number;
      scopeLabel: string;
    }
  | {
      type: 'toc';
      pageNumber: number;
      partIndex: number;
      totalParts: number;
      entries: TocCategoryEntry[];
    }
  | {
      type: 'uploaded-foreword';
      pageNumber: number;
      forewordIndex: number;
      totalForewordPages: number;
      foreword: UploadedBookPage;
    }
  | {
      type: 'questions';
      pageNumber: number;
      chapterId: number;
      chapterTitle: string;
      items: BookQAPageItem[];
    }
  | {
      type: 'subject-index';
      pageNumber: number;
      partIndex: number;
      totalParts: number;
      entries: SubjectIndexEntry[];
    }
  | {
      type: 'sources';
      pageNumber: number;
      partIndex: number;
      totalParts: number;
      sources: Array<{
        index: number;
        id: string;
        title: string;
        author: string;
        category: string;
        description: string;
      }>;
    };

export interface PaginatedBookResult {
  pages: BookPage[];
  totalPages: number;
  qaPagesCount: number;
  averageQuestionsPerPage: number;
  chapterStartPages: Record<number, number>;
}

export function getMarginMm(preset: PageExportSettings['bookMarginPreset']): {
  topBottom: number;
  leftRight: number;
} {
  if (preset === 'compact') return { topBottom: 11, leftRight: 14 };
  if (preset === 'wide') return { topBottom: 16, leftRight: 19 };
  return { topBottom: 14, leftRight: 16 };
}

function getAvailableBodyHeightPx(settings: PageExportSettings): number {
  const margins = getMarginMm(settings.bookMarginPreset);
  const pageHeightPx = (297 - margins.topBottom * 2) * 3.7795;
  const headerFooterReserve = settings.includeAuthorWhatsappFooter ? 68 : 52;
  return Math.max(760, Math.round(pageHeightPx - headerFooterReserve - 10));
}

function estimateQuestionBlockHeightPx(
  q: IslamicQuestionRecord,
  includeChapterBanner: boolean,
  settings: PageExportSettings
): number {
  const margins = getMarginMm(settings.bookMarginPreset);
  // Subtract ~13.5mm for the right-side "سوال: / جواب:" hanging label column
  const textWidthMm = Math.max(120, 210 - margins.leftRight * 2 - 13.5);
  const modeFactor = settings.bookQuestionsPerPage === '4' ? 0.94 : 1.0;
  const scale = ((settings.bookPrintFontScale || 100) / 100) * modeFactor;
  const lineFactor = settings.bookPrintLineSpacing === 'compact' ? 0.94 : 1.04;

  // Calibrated for Jameel Noori Nastaleeq Regular compact glyph width (~6.3px per char at 15px)
  const charsPerLineQ = Math.max(48, Math.round((textWidthMm / 1.98) / scale));
  const charsPerLineA = Math.max(54, Math.round((textWidthMm / 1.78) / scale));
  const charsPerLineRef = Math.max(62, Math.round((textWidthMm / 1.52) / scale));

  let h = 0;

  if (includeChapterBanner) {
    h += Math.round(54 * scale);
  }

  if (settings.includeChapterHeader) {
    h += Math.round(18 * scale);
  }

  // Question line(s)
  const qLines = Math.max(1, Math.ceil(q.bookQuestion.length / charsPerLineQ));
  h += qLines * Math.round(28 * scale * lineFactor);

  // Answer line(s)
  const aLines = Math.max(1, Math.ceil(q.bookAnswer.length / charsPerLineA));
  h += aLines * Math.round(26 * scale * lineFactor);

  // Arabic & translation (Uthmani Taha Naskh is wider than Nastaliq)
  if (settings.includeArabicAndTranslation && q.arabicText) {
    const arLines = Math.max(1, Math.ceil(q.arabicText.length / Math.max(40, charsPerLineQ - 16)));
    h += arLines * Math.round(31 * scale * lineFactor) + 6;
    if (q.urduTranslation) {
      const trLines = Math.max(1, Math.ceil((q.urduTranslation.length + 8) / charsPerLineA));
      h += trLines * Math.round(23 * scale * lineFactor);
    }
  }

  // References
  if (settings.includeReferences) {
    const refParts = [
      q.quranReference ? `قرآن: ${q.quranReference}` : '',
      q.hadithReference ? `حدیث: ${q.hadithReference}` : '',
      q.hanafiFiqhReference ? `فقہ: ${q.hanafiFiqhReference}` : '',
    ].filter(Boolean);
    if (refParts.length > 0) {
      const joinedLen = refParts.join(' · ').length;
      const refLines = Math.max(1, Math.ceil(joinedLen / charsPerLineRef));
      h += refLines * Math.round(20 * scale * lineFactor) + 4;
    }
  }

  // Explanation
  if (settings.includeExplanation && q.explanationNote) {
    const expLines = Math.max(1, Math.ceil((q.explanationNote.length + 10) / charsPerLineRef));
    h += expLines * Math.round(20 * scale * lineFactor) + 2;
  }

  // Natural breathing gap between consecutive Q&As
  h += Math.round(18 * scale);

  return h;
}

export function paginateBookForA4(
  questions: IslamicQuestionRecord[],
  scopeLabel: string,
  settings: PageExportSettings
): PaginatedBookResult {
  const maxBodyH = getAvailableBodyHeightPx(settings);
  const maxPerPage = settings.bookQuestionsPerPage === '3' ? 3 : 4;

  const orderedItems: BookQAPageItem[] = [];
  let qNum = 1;
  for (const cat of CATEGORIES) {
    const catQs = questions.filter((q) => q.mainCategoryId === cat.id);
    catQs.forEach((q, idx) => {
      orderedItems.push({
        question: q,
        questionNumber: qNum++,
        isFirstInChapter: idx === 0,
        chapterId: cat.id,
        chapterTitle: cat.title,
        chapterDescription: cat.description,
      });
    });
  }

  // Pack 4 normal/compact questions or 3 detailed questions per A4 page
  const qaPagesDraft: Array<{
    chapterId: number;
    chapterTitle: string;
    items: BookQAPageItem[];
  }> = [];

  let currentBatch: BookQAPageItem[] = [];
  let currentHeight = 0;

  for (const item of orderedItems) {
    const mustBreakForChapter =
      settings.bookStartChapterOnNewPage &&
      item.isFirstInChapter &&
      currentBatch.length > 0;

    const itemH = estimateQuestionBlockHeightPx(item.question, item.isFirstInChapter, settings);
    const batchLongCount =
      currentBatch.filter(
        (b) =>
          Boolean(b.question.arabicText) ||
          b.question.bookAnswer.length > 260 ||
          b.question.bookQuestion.length > 130
      ).length +
      (Boolean(item.question.arabicText) || item.question.bookAnswer.length > 260 ? 1 : 0);

    const effectiveMaxPerPage =
      settings.bookQuestionsPerPage === 'auto-3-4' && batchLongCount >= 2 ? 3 : maxPerPage;

    if (
      mustBreakForChapter ||
      currentBatch.length >= effectiveMaxPerPage ||
      (currentBatch.length >= 2 && currentHeight + itemH > maxBodyH)
    ) {
      qaPagesDraft.push({
        chapterId: currentBatch[0].chapterId,
        chapterTitle: currentBatch[0].chapterTitle,
        items: currentBatch,
      });
      currentBatch = [item];
      currentHeight = itemH;
    } else {
      currentBatch.push(item);
      currentHeight += itemH;
    }
  }

  if (currentBatch.length > 0) {
    qaPagesDraft.push({
      chapterId: currentBatch[0].chapterId,
      chapterTitle: currentBatch[0].chapterTitle,
      items: currentBatch,
    });
  }

  // Exact book order:
  // 1. Cover Image Page
  // 2. Classic Framed Table of Contents (فہرستِ مضامین — 2 balanced full-page tables)
  // 3. Uploaded 3 Foreword / Bio / Dedication / Copyright Pages
  // 4. Book Lessons (Q&A Pages — 3-4 per A4 page)
  // 5. Subject Index & Authentic Sources
  const coverPagesCount = settings.bookIncludeCover ? 1 : 0;

  const activeCategories = CATEGORIES.map((cat) => {
    const catQs = orderedItems.filter((item) => item.chapterId === cat.id);
    const subCounts = new Map<string, number>();
    for (const s of cat.subcategories) subCounts.set(s, 0);
    for (const item of catQs) {
      subCounts.set(
        item.question.subcategory,
        (subCounts.get(item.question.subcategory) || 0) + 1
      );
    }
    return {
      categoryId: cat.id,
      title: cat.title,
      description: cat.description,
      count: catQs.length,
      subcategories: Array.from(subCounts.entries()).map(([name, count]) => ({
        name,
        count,
      })),
    };
  }).filter((c) => c.count > 0);

  const uploadedForewordCount = settings.bookIncludePreface ? AUTHOR_FOREWORD_PAGES.length : 0;

  // Prepare Index & Sources counts first so TOC page numbers are 100% exact
  const indexEntriesDraft: Array<{
    subcategory: string;
    categoryId: number;
    categoryTitle: string;
    count: number;
  }> = [];
  if (settings.bookIncludeSources) {
    for (const cat of activeCategories) {
      for (const sub of cat.subcategories) {
        if (sub.count === 0) continue;
        indexEntriesDraft.push({
          subcategory: sub.name,
          categoryId: cat.categoryId,
          categoryTitle: cat.title,
          count: sub.count,
        });
      }
    }
  }
  const indexPerPage = 52;
  const totalIndexPages = settings.bookIncludeSources
    ? Math.max(1, Math.ceil(indexEntriesDraft.length / indexPerPage))
    : 0;
  const srcPerPage = 12;
  const totalSrcPages = settings.bookIncludeSources
    ? Math.max(1, Math.ceil(AUTHENTIC_SOURCES.length / srcPerPage))
    : 0;

  // TOC spans 2 balanced A4 pages when chapters > 7, or 1 page when filtered to a single chapter
  const tocPageCount = settings.bookIncludeToc
    ? activeCategories.length > 7
      ? 2
      : 1
    : 0;

  const forewordStartPageNum = coverPagesCount + tocPageCount + 1;
  const qaStartPageNum = coverPagesCount + tocPageCount + uploadedForewordCount + 1;
  const indexStartPageNum = qaStartPageNum + qaPagesDraft.length;
  const sourcesStartPageNum = indexStartPageNum + totalIndexPages;

  const chapterStartPages: Record<number, number> = {};
  const subcategoryStartPages = new Map<string, number>();

  qaPagesDraft.forEach((p, idx) => {
    const pageNum = qaStartPageNum + idx;
    for (const item of p.items) {
      if (item.isFirstInChapter && chapterStartPages[item.chapterId] === undefined) {
        chapterStartPages[item.chapterId] = pageNum;
      }
      const subKey = `${item.chapterId}::${item.question.subcategory}`;
      if (!subcategoryStartPages.has(subKey)) {
        subcategoryStartPages.set(subKey, pageNum);
      }
    }
  });

  // Build full TOC rows (Front matter + 16 chapters with subcategories + Index & Sources)
  const allTocRows: TocCategoryEntry[] = [];
  if (settings.bookIncludeCover) {
    allTocRows.push({
      categoryId: 0,
      rowLabel: 'سرورق',
      title: `${BOOK_METADATA.title}: ${BOOK_METADATA.subtitle}`,
      description: 'کتابی سرورق و بنیادی تعارف',
      count: orderedItems.length,
      startPage: 1,
      kind: 'front',
      subcategories: [],
    });
  }
  if (settings.bookIncludePreface) {
    allTocRows.push({
      categoryId: 0,
      rowLabel: 'مقدمہ',
      title: 'پیش لفظ، تعارفِ مصنف، انتساب و قانونی انتباہ',
      description: 'مصنف فاروق احمد چترالی کے مقدماتی صفحات',
      count: 0,
      startPage: forewordStartPageNum,
      kind: 'front',
      subcategories: [
        { name: 'پیش لفظ', count: 1 },
        { name: 'تعارفِ مصنف', count: 1 },
        { name: 'انتساب و جملہ حقوق', count: 1 },
      ],
    });
  }
  for (const c of activeCategories) {
    allTocRows.push({
      categoryId: c.categoryId,
      rowLabel: `باب ${c.categoryId}`,
      title: c.title,
      description: c.description,
      count: c.count,
      startPage: chapterStartPages[c.categoryId] || qaStartPageNum,
      kind: 'chapter',
      subcategories: c.subcategories,
    });
  }
  if (settings.bookIncludeSources) {
    allTocRows.push({
      categoryId: 98,
      rowLabel: 'اشاریہ',
      title: 'اشاریہ مضامین (موضوعاتی فہرست)',
      description: 'تمام ذیلی موضوعات کی حروفِ تہجی و صفحہ وار فہرست',
      count: indexEntriesDraft.length,
      startPage: indexStartPageNum,
      kind: 'back',
      subcategories: [],
    });
    allTocRows.push({
      categoryId: 99,
      rowLabel: 'مصادر',
      title: 'مستند مصادر و مراجع',
      description: 'قرآن، کتبِ احادیث اور فقہِ اسلامی کے معتبر حوالہ جات',
      count: AUTHENTIC_SOURCES.length,
      startPage: sourcesStartPageNum,
      kind: 'back',
      subcategories: [],
    });
  }

  const tocChunks: TocCategoryEntry[][] = [];
  if (settings.bookIncludeToc && allTocRows.length > 0) {
    if (tocPageCount === 1) {
      tocChunks.push(allTocRows);
    } else {
      const splitIdx = Math.ceil(allTocRows.length / 2);
      tocChunks.push(allTocRows.slice(0, splitIdx), allTocRows.slice(splitIdx));
    }
  }

  const pages: BookPage[] = [];

  // 1. Cover Page
  if (settings.bookIncludeCover) {
    pages.push({
      type: 'cover',
      pageNumber: pages.length + 1,
      totalQuestions: orderedItems.length,
      scopeLabel,
    });
  }

  // 2. Classic 3-Column Table of Contents (فہرستِ مضامین)
  if (settings.bookIncludeToc) {
    tocChunks.forEach((slice, i) => {
      pages.push({
        type: 'toc',
        pageNumber: pages.length + 1,
        partIndex: i + 1,
        totalParts: tocChunks.length,
        entries: slice,
      });
    });
  }

  // 3. The 3 Uploaded Author Pages (Foreword, Bio, Dedication, Copyright/Legal Notice)
  if (settings.bookIncludePreface) {
    AUTHOR_FOREWORD_PAGES.forEach((fw, idx) => {
      pages.push({
        type: 'uploaded-foreword',
        pageNumber: pages.length + 1,
        forewordIndex: idx + 1,
        totalForewordPages: AUTHOR_FOREWORD_PAGES.length,
        foreword: fw,
      });
    });
  }

  // 4. Book Lessons (Q&As — 3-4 per A4 page)
  qaPagesDraft.forEach((draft) => {
    pages.push({
      type: 'questions',
      pageNumber: pages.length + 1,
      chapterId: draft.chapterId,
      chapterTitle: draft.chapterTitle,
      items: draft.items,
    });
  });

  // 5. Subject Index & Authentic Sources
  if (settings.bookIncludeSources) {
    const indexEntries: SubjectIndexEntry[] = indexEntriesDraft.map((e) => ({
      ...e,
      pageNumber:
        subcategoryStartPages.get(`${e.categoryId}::${e.subcategory}`) ||
        chapterStartPages[e.categoryId] ||
        qaStartPageNum,
    }));

    for (let i = 0; i < totalIndexPages; i++) {
      pages.push({
        type: 'subject-index',
        pageNumber: pages.length + 1,
        partIndex: i + 1,
        totalParts: totalIndexPages,
        entries: indexEntries.slice(i * indexPerPage, (i + 1) * indexPerPage),
      });
    }

    for (let i = 0; i < totalSrcPages; i++) {
      const slice = AUTHENTIC_SOURCES.slice(i * srcPerPage, (i + 1) * srcPerPage);
      pages.push({
        type: 'sources',
        pageNumber: pages.length + 1,
        partIndex: i + 1,
        totalParts: totalSrcPages,
        sources: slice.map((s, idx) => ({
          index: i * srcPerPage + idx + 1,
          id: s.id,
          title: s.title,
          author: s.author,
          category: s.category,
          description: s.description,
        })),
      });
    }
  }

  const qaPagesCount = qaPagesDraft.length;
  const averageQuestionsPerPage =
    qaPagesCount > 0 ? Number((orderedItems.length / qaPagesCount).toFixed(1)) : 0;

  return {
    pages,
    totalPages: pages.length,
    qaPagesCount,
    averageQuestionsPerPage,
    chapterStartPages,
  };
}

export function getBookPrintHeaderMeta(chapterTitle?: string): string {
  return chapterTitle
    ? `${BOOK_METADATA.title} — ${chapterTitle}`
    : `${BOOK_METADATA.title}: ${BOOK_METADATA.subtitle}`;
}

export function applyA4PrintCssVariables(settings: PageExportSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const margins = getMarginMm(settings.bookMarginPreset);
  const modeFactor = settings.bookQuestionsPerPage === '4' ? 0.94 : 1.0;
  const scale = ((settings.bookPrintFontScale || 100) / 100) * modeFactor;
  const lineH = settings.bookPrintLineSpacing === 'compact' ? 1.72 : 1.88;

  root.style.setProperty('--a4-pad-y', `${margins.topBottom}mm`);
  root.style.setProperty('--a4-pad-x', `${margins.leftRight}mm`);
  root.style.setProperty('--a4-line-h', String(lineH));
  root.style.setProperty('--a4-q-size', `${Math.round(15.6 * scale * 10) / 10}px`);
  root.style.setProperty('--a4-a-size', `${Math.round(14.6 * scale * 10) / 10}px`);
  root.style.setProperty('--a4-ar-size', `${Math.round(16.8 * scale * 10) / 10}px`);
  root.style.setProperty('--a4-ref-size', `${Math.round(11.8 * scale * 10) / 10}px`);
  root.style.setProperty('--a4-meta-size', `${Math.round(10.6 * scale * 10) / 10}px`);
  root.style.setProperty('--a4-banner-title-size', `${Math.round(15.5 * scale)}px`);
  root.style.setProperty('--a4-banner-sub-size', `${Math.round(11.5 * scale)}px`);
}
