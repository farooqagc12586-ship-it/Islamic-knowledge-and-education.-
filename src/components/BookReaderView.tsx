import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Printer,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileOutput,
  Settings,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppearance } from '../context/AppearanceContext';
import { AUTHOR_FOREWORD_PAGES } from '../data/authorForewordPages';
import { AUTHENTIC_SOURCES, BOOK_METADATA, CATEGORIES } from '../data/categories';
import { IslamicQuestionRecord } from '../types/islamicDb';
import {
  exportBookAsHtml,
  exportBookAsMarkdown,
  exportBookAsText,
  exportBookAsWord,
  loadExportSettings,
  PageExportSettings,
  saveExportSettings,
} from '../utils/bookExporter';
import { applyA4PrintCssVariables, paginateBookForA4 } from '../utils/bookPagination';
import { hasFourMcqOptions } from '../utils/mcqTemplateExporter';
import { A4BookPageView } from './A4BookPageView';
import { AuthorWhatsappBar } from './AuthorWhatsappBar';
import { CategoryDirectoryView } from './CategoryDirectoryView';
import { FormattedIslamicText } from './FormattedIslamicText';
import { PrePrintPreviewModal } from './PrePrintPreviewModal';
import { SinglePageExportModal } from './SinglePageExportModal';

interface BookReaderViewProps {
  questions: IslamicQuestionRecord[];
  requestedChapter?: { id: number; nonce: number } | null;
  requestedSection?: { mode: BookSectionMode; nonce: number } | null;
  requestedPrePrintNonce?: number;
  onExportMcqPost?: (question: IslamicQuestionRecord) => void;
}

export type BookSectionMode = 'cover' | 'toc' | 'chapter' | 'full' | 'index' | 'sources';

export const BookReaderView: React.FC<BookReaderViewProps> = ({
  questions,
  requestedChapter,
  requestedSection,
  requestedPrePrintNonce,
  onExportMcqPost,
}) => {
  const { appearance, openCustomizer } = useAppearance();
  const verifiedQuestions = useMemo(
    () => questions.filter((q) => q.verificationStatus === 'Verified'),
    [questions]
  );

  const [sectionMode, setSectionMode] = useState<BookSectionMode>('cover');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(1);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [expandedSidebarCatId, setExpandedSidebarCatId] = useState<number | null>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [coverImageFailed, setCoverImageFailed] = useState(false);

  // Export & single-page export state
  const [exportSettings, setExportSettings] = useState<PageExportSettings>(() =>
    loadExportSettings()
  );
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportModalQuestion, setExportModalQuestion] = useState<{
    record: IslamicQuestionRecord;
    number: number;
  } | null>(null);
  const [singlePrintTarget, setSinglePrintTarget] = useState<{
    record: IslamicQuestionRecord;
    number: number;
  } | null>(null);
  const [exportingBookHtml, setExportingBookHtml] = useState(false);
  const [prePrintOpen, setPrePrintOpen] = useState(false);
  const [printingA4Book, setPrintingA4Book] = useState(false);

  useEffect(() => {
    if (requestedChapter) {
      setSelectedCategoryId(requestedChapter.id);
      setExpandedSidebarCatId(requestedChapter.id);
      setSelectedSubcategory('all');
      setSectionMode('chapter');
    }
  }, [requestedChapter]);

  useEffect(() => {
    if (requestedSection) {
      setSectionMode(requestedSection.mode);
    }
  }, [requestedSection]);

  useEffect(() => {
    if (requestedPrePrintNonce) {
      setPrePrintOpen(true);
    }
  }, [requestedPrePrintNonce]);

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-single-page');
      document.body.classList.remove('printing-a4-book');
      setPrintingA4Book(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const handleUpdateExportSettings = (next: PageExportSettings) => {
    setExportSettings(next);
    saveExportSettings(next);
  };

  // Compute exact A4 book page numbers (1 Cover + full TOC pages + 3 Foreword + Q&As + Index + Sources)
  const bookPaginationPreview = useMemo(
    () => paginateBookForA4(verifiedQuestions, 'مکمل کتاب (تمام 16 ابواب)', exportSettings),
    [verifiedQuestions, exportSettings]
  );

  const chapterPageMap = useMemo(() => {
    const map: Record<number, { startPage: number; count: number }> = {};
    for (const cat of CATEGORIES) {
      const count = verifiedQuestions.filter((q) => q.mainCategoryId === cat.id).length;
      map[cat.id] = {
        startPage: bookPaginationPreview.chapterStartPages[cat.id] || 7,
        count,
      };
    }
    const indexPage =
      bookPaginationPreview.pages.find((p) => p.type === 'subject-index')?.pageNumber ||
      bookPaginationPreview.totalPages - 1;
    const sourcesPage =
      bookPaginationPreview.pages.find((p) => p.type === 'sources')?.pageNumber ||
      bookPaginationPreview.totalPages;
    const forewordStartPage =
      bookPaginationPreview.pages.find((p) => p.type === 'uploaded-foreword')?.pageNumber || 4;
    const tocPagesCount = bookPaginationPreview.pages.filter((p) => p.type === 'toc').length;
    return { map, indexPage, sourcesPage, forewordStartPage, tocPagesCount };
  }, [verifiedQuestions, bookPaginationPreview]);

  // Subcategory live counts per category
  const subcategoryCountMap = useMemo(() => {
    const map = new Map<number, Map<string, number>>();
    for (const cat of CATEGORIES) {
      const subMap = new Map<string, number>();
      for (const s of cat.subcategories) subMap.set(s, 0);
      map.set(cat.id, subMap);
    }
    for (const q of verifiedQuestions) {
      const subMap = map.get(q.mainCategoryId);
      if (subMap) subMap.set(q.subcategory, (subMap.get(q.subcategory) || 0) + 1);
    }
    return map;
  }, [verifiedQuestions]);

  const displayedQuestions = useMemo(() => {
    let list = verifiedQuestions;
    if (sectionMode === 'chapter') {
      list = list.filter((q) => q.mainCategoryId === selectedCategoryId);
      if (selectedSubcategory !== 'all') {
        list = list.filter((q) => q.subcategory === selectedSubcategory);
      }
    }
    if (searchQuery.trim()) {
      const term = searchQuery.trim().toLowerCase();
      list = list.filter(
        (q) =>
          q.bookQuestion.toLowerCase().includes(term) ||
          q.bookAnswer.toLowerCase().includes(term) ||
          q.subcategory.toLowerCase().includes(term) ||
          q.mainCategory.toLowerCase().includes(term) ||
          (q.quranReference || '').toLowerCase().includes(term) ||
          (q.hadithReference || '').toLowerCase().includes(term) ||
          (q.hanafiFiqhReference || '').toLowerCase().includes(term)
      );
    }
    return list;
  }, [verifiedQuestions, sectionMode, selectedCategoryId, selectedSubcategory, searchQuery]);

  const activeCategory = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategoryId) || CATEGORIES[0],
    [selectedCategoryId]
  );

  const exportScope = useMemo(() => {
    if (sectionMode === 'chapter') {
      const scopeQs = displayedQuestions;
      const scopeLabel =
        selectedSubcategory === 'all'
          ? `باب ${activeCategory.id}: ${activeCategory.title}`
          : `باب ${activeCategory.id}: ${activeCategory.title} — ${selectedSubcategory}`;
      return {
        questions: scopeQs,
        label: scopeLabel,
        slug: `islami-taleemat-bab-${activeCategory.id}`,
      };
    }
    return {
      questions: verifiedQuestions,
      label: 'مکمل کتاب (تمام 16 ابواب)',
      slug: 'islami-taleemat-complete-book',
    };
  }, [sectionMode, displayedQuestions, selectedSubcategory, activeCategory, verifiedQuestions]);

  const a4PrintBook = useMemo(() => {
    if (!printingA4Book) return null;
    return paginateBookForA4(exportScope.questions, exportScope.label, exportSettings);
  }, [printingA4Book, exportScope.questions, exportScope.label, exportSettings]);

  const subjectIndexEntries = useMemo(() => {
    const entries: Array<{
      subcategory: string;
      categoryId: number;
      categoryTitle: string;
      questionIds: string[];
      pageNumber: number;
    }> = [];

    for (const cat of CATEGORIES) {
      const catQuestions = verifiedQuestions.filter((q) => q.mainCategoryId === cat.id);
      const subMap = new Map<string, string[]>();
      for (const q of catQuestions) {
        const arr = subMap.get(q.subcategory) || [];
        arr.push(q.id);
        subMap.set(q.subcategory, arr);
      }
      subMap.forEach((ids, sub) => {
        entries.push({
          subcategory: sub,
          categoryId: cat.id,
          categoryTitle: cat.title,
          questionIds: ids,
          pageNumber: chapterPageMap.map[cat.id]?.startPage || 4,
        });
      });
    }
    return entries;
  }, [verifiedQuestions, chapterPageMap]);

  const handleOpenChapter = (catId: number, sub = 'all') => {
    setSelectedCategoryId(catId);
    setExpandedSidebarCatId(catId);
    setSelectedSubcategory(sub);
    setSectionMode('chapter');
  };

  const handleOpenSinglePageExport = (record: IslamicQuestionRecord, number: number) => {
    setExportModalQuestion({ record, number });
    setExportModalOpen(true);
  };

  const handleOpenBookExportSettings = () => {
    setExportModalQuestion(null);
    setExportModalOpen(true);
    setExportMenuOpen(false);
  };

  const handleOpenPrePrintPreview = () => {
    setExportMenuOpen(false);
    setPrePrintOpen(true);
  };

  const handleExecuteA4BookPrint = () => {
    setPrePrintOpen(false);
    applyA4PrintCssVariables(exportSettings);
    document.body.classList.remove('printing-single-page');
    setSinglePrintTarget(null);
    setPrintingA4Book(true);
    document.body.classList.add('printing-a4-book');
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  const handlePrintSingleQuestion = (record: IslamicQuestionRecord, number: number) => {
    setSinglePrintTarget({ record, number });
    setExportModalOpen(false);
    document.body.classList.add('printing-single-page');
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleBookHtmlExport = async () => {
    setExportMenuOpen(false);
    setExportingBookHtml(true);
    try {
      await exportBookAsHtml(
        exportScope.questions,
        exportScope.label,
        exportScope.slug,
        exportSettings,
        appearance
      );
    } finally {
      setExportingBookHtml(false);
    }
  };

  return (
    <>
      <div className="book-main-shell max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Book Toolbar */}
        <div className="no-print flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-[#E4DFD3]">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE4] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setSectionMode('cover')}
              className={`px-3.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 font-ui ${
                sectionMode === 'cover'
                  ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              سرورق و مقدمہ
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('toc')}
              className={`px-3.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 font-ui ${
                sectionMode === 'toc'
                  ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              فہرستِ ابواب و موضوعات
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('chapter')}
              className={`px-3.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 font-ui ${
                sectionMode === 'chapter'
                  ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              ابواب کا مطالعہ
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('full')}
              className={`px-3.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 font-ui ${
                sectionMode === 'full'
                  ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              مکمل کتاب ({verifiedQuestions.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('index')}
              className={`px-3.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 font-ui ${
                sectionMode === 'index'
                  ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              اشاریہ مضامین
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('sources')}
              className={`px-3.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 font-ui ${
                sectionMode === 'sources'
                  ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              مصادر و مراجع
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value.trim() && sectionMode !== 'chapter' && sectionMode !== 'full') {
                    setSectionMode('full');
                  }
                }}
                placeholder="کتاب میں تلاش کریں..."
                className="w-full pr-9 pl-3 py-2 text-sm bg-white border border-[#E4DFD3] rounded-lg focus:outline-none focus:border-[#14532D] font-ui"
              />
            </div>

            {/* Book Export Dropdown */}
            <div className="relative">
              <button
                type="button"
                disabled={exportingBookHtml}
                onClick={() => setExportMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1C1917] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 font-ui disabled:opacity-60"
              >
                <Download className="w-4 h-4 text-[#14532D]" />
                {exportingBookHtml ? 'اصل فونٹس کے ساتھ کتاب تیار ہو رہی ہے...' : 'کتاب ایکسپورٹ'}
                <ChevronDown className="w-3.5 h-3.5 text-[#78716C]" />
              </button>

              {exportMenuOpen && (
                <div className="absolute left-0 mt-2 w-72 bg-white border border-[#E4DFD3] rounded-xl shadow-lg p-2 z-30 space-y-1 text-right font-ui">
                  <div className="px-3 py-1.5 text-xs text-[#78716C] border-b border-[#EFECE4]">
                    {exportScope.label} ({exportScope.questions.length} سوالات)
                  </div>
                  <button
                    type="button"
                    disabled={exportingBookHtml}
                    onClick={handleBookHtmlExport}
                    className="w-full text-right px-3 py-2 text-sm font-semibold text-[#14532D] hover:bg-[#F5F2EB] rounded-lg transition-colors disabled:opacity-60"
                  >
                    پوری کتاب اصل فونٹس کے ساتھ (.html / PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportBookAsWord(
                        exportScope.questions,
                        exportScope.label,
                        exportScope.slug,
                        exportSettings
                      );
                    }}
                    className="w-full text-right px-3 py-2 text-sm text-[#1C1917] hover:bg-[#F5F2EB] rounded-lg transition-colors"
                  >
                    MS Word کتاب (.doc)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportBookAsMarkdown(
                        exportScope.questions,
                        exportScope.label,
                        exportScope.slug,
                        exportSettings
                      );
                    }}
                    className="w-full text-right px-3 py-2 text-sm text-[#1C1917] hover:bg-[#F5F2EB] rounded-lg transition-colors"
                  >
                    Markdown کتاب (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportBookAsText(
                        exportScope.questions,
                        exportScope.label,
                        exportScope.slug,
                        exportSettings
                      );
                    }}
                    className="w-full text-right px-3 py-2 text-sm text-[#1C1917] hover:bg-[#F5F2EB] rounded-lg transition-colors"
                  >
                    سادہ ٹیکسٹ کتاب (.txt)
                  </button>
                  <div className="border-t border-[#EFECE4] pt-1 mt-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={handleOpenPrePrintPreview}
                      className="w-full text-right px-3 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#F5F2EB] rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      پری پرنٹ پیش منظر اور A4 سیٹنگز
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenBookExportSettings}
                      className="w-full text-right px-3 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#F5F2EB] rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      ایکسپورٹ اور پیج سیٹنگز
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openCustomizer}
              title="پوسٹ ٹیکسٹ سائز، سوال و جواب، بیک گراؤنڈ کلر اور بٹن سائز کسٹمائز کریں"
              className="qa-custom-btn inline-flex items-center gap-1.5 font-medium text-[#14532D] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 font-ui"
            >
              <SlidersHorizontal className="w-4 h-4" />
              ٹیکسٹ و رنگ کسٹمائز
            </button>

            <button
              type="button"
              onClick={handleOpenBookExportSettings}
              title="سنگل پیج اور کتاب ایکسپورٹ سیٹنگز"
              className="qa-custom-btn inline-flex items-center gap-1.5 font-medium text-[#14532D] bg-[#F5F2EB] border border-[#E4DFD3] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 font-ui"
            >
              <Settings className="w-4 h-4" />
              پیج سیٹنگز
            </button>

            <button
              type="button"
              onClick={handleOpenPrePrintPreview}
              className="qa-custom-btn inline-flex items-center gap-2 font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 font-ui"
            >
              <Printer className="w-4 h-4" />
              پری پرنٹ پیش منظر (A4)
            </button>
          </div>
        </div>

        {/* Main Layout: Chapter & Subcategory Sidebar + Reading Canvas */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Hierarchical Navigation Rail */}
          <aside className="no-print lg:col-span-4 xl:col-span-3 bg-white border border-[#E4DFD3] rounded-xl p-5 lg:sticky lg:top-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD3]">
              <h2 className="text-base font-bold text-[#1C1917] font-urdu-tight">
                ابواب و ذیلی موضوعات
              </h2>
              <span className="text-xs text-[#78716C] tabular-nums font-ui">
                {verifiedQuestions.length} سوالات
              </span>
            </div>
            <nav className="mt-3 space-y-1 max-h-[68vh] overflow-y-auto pl-1">
              {CATEGORIES.map((cat) => {
                const info = chapterPageMap.map[cat.id];
                const isSelected = sectionMode === 'chapter' && selectedCategoryId === cat.id;
                const isExpanded = expandedSidebarCatId === cat.id;
                const subMap = subcategoryCountMap.get(cat.id);

                return (
                  <div key={cat.id} className="rounded-lg overflow-hidden">
                    <div
                      className={`flex items-center justify-between gap-1 rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-[#14532D] text-white'
                          : 'text-[#292524] hover:bg-[#F5F2EB]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenChapter(cat.id)}
                        className="flex-1 text-right px-3 py-2.5 flex items-center justify-between gap-2 min-w-0"
                      >
                        <span className="text-sm font-ui truncate">
                          <span className="tabular-nums opacity-75 ml-1.5">{cat.id}.</span>
                          {cat.title}
                        </span>
                        <span
                          className={`text-xs tabular-nums shrink-0 font-ui ${
                            isSelected ? 'text-white/85' : 'text-[#78716C]'
                          }`}
                        >
                          {info?.count || 0}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSidebarCatId(isExpanded ? null : cat.id)
                        }
                        aria-label={`ذیلی موضوعات ${cat.title}`}
                        className={`p-2 shrink-0 ${
                          isSelected ? 'text-white/85 hover:text-white' : 'text-[#78716C]'
                        }`}
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {isExpanded && subMap && (
                      <div className="mt-1 mr-3 pr-2.5 border-r border-[#E4DFD3] space-y-0.5 py-1">
                        {Array.from(subMap.entries()).map(([subName, subCount]) => {
                          const subActive =
                            isSelected && selectedSubcategory === subName;
                          return (
                            <button
                              key={subName}
                              type="button"
                              onClick={() => handleOpenChapter(cat.id, subName)}
                              className={`w-full text-right px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between gap-2 transition-colors font-ui ${
                                subActive
                                  ? 'bg-[#F5F2EB] text-[#14532D] font-bold'
                                  : 'text-[#57534E] hover:bg-[#FBF9F5] hover:text-[#1C1917]'
                              }`}
                            >
                              <span className="truncate">{subName}</span>
                              <span className="tabular-nums text-[11px] opacity-80 shrink-0">
                                {subCount}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </aside>

          {/* Reading Canvas */}
          <div className="lg:col-span-8 xl:col-span-9">
            {/* 1. TITLE PAGE & UPLOADED AUTHOR FOREWORD PAGES */}
            {sectionMode === 'cover' && (
              <div className="space-y-6">
                <article className="bg-white border border-[#E4DFD3] rounded-xl p-8 sm:p-12 print-break-after">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                    <div className="md:col-span-5">
                      {!coverImageFailed ? (
                        <div className="relative rounded-xl overflow-hidden border border-[#E4DFD3] aspect-[2/3] bg-[#064E3B] shadow-sm">
                          <img
                            src={BOOK_METADATA.coverImage}
                            alt={`${BOOK_METADATA.title} - ${BOOK_METADATA.subtitle} (${BOOK_METADATA.author})`}
                            referrerPolicy="no-referrer"
                            onError={() => setCoverImageFailed(true)}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="rounded-xl border border-[#E4DFD3] aspect-[2/3] bg-[#14532D] p-8 flex flex-col items-center justify-center text-center text-white">
                          <BookOpen className="w-12 h-12 text-[#FDE68A] mb-4" />
                          <h2 className="text-3xl font-bold font-urdu text-[#FDE68A]">
                            {BOOK_METADATA.title}
                          </h2>
                          <p className="text-base mt-2 font-urdu">{BOOK_METADATA.subtitle}</p>
                          <p className="text-sm mt-4 font-urdu text-[#FDE68A]">
                            مصنف: {BOOK_METADATA.author}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-7 space-y-5">
                      <div className="text-xs text-[#78716C] font-ui">
                        صفحہ 1 · مکمل تعلیمی کتاب · {BOOK_METADATA.edition}
                      </div>
                      <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1917] font-urdu [text-wrap:balance]">
                        {BOOK_METADATA.title}: {BOOK_METADATA.subtitle}
                      </h1>
                      <p className="text-base text-[#44403C] font-urdu">
                        یہ کتاب طلبہ، طالبات، نوجوانوں اور عام مسلمانوں کی دینی رہنمائی کے لیے نہایت آسان، سلیس اور روزمرہ فہم اردو میں مرتب کی گئی ہے۔ اس میں عقائدِ اہلِ سنت والجماعت، عبادات، معاملات، خاندانی احکام، میراث اور اسلامی اخلاقیات کے مستند و عملی مسائل قرآن مجید، احادیثِ مبارکہ اور معتبر فقہی کتب کی روشنی میں سوال و جواب کی صورت میں جمع کیے گئے ہیں۔
                      </p>

                      <div className="bg-[#FBF9F5] border border-[#E4DFD3] rounded-lg p-5 space-y-2.5">
                        <h3 className="text-sm font-bold text-[#14532D] font-ui">
                          اصولِ تحقیق اور مذہبی احتیاط
                        </h3>
                        <ul className="text-sm text-[#44403C] space-y-1.5 font-urdu-tight list-disc pr-5">
                          <li>
                            تمام عقائد اور فقہی مسائل اہلِ سنت والجماعت کے مستند و معتبر مراجع کے مطابق درج ہیں۔
                          </li>
                          <li>
                            فرض، واجب، سنت، مستحب، مباح اور مکروہ کے شرعی درجات کو واضح طور پر الگ رکھا گیا ہے۔
                          </li>
                          <li>
                            عربی آیات و ادعیہ قوسین <span className="font-arabic">( ... )</span> میں اعراب کے ساتھ اور اردو ترجمہ الگ درج ہے۔
                          </li>
                          <li>
                            مکمل کتاب 400+ A4 صفحات میں پیش لفظ، تعارف، انتساب، فہرستِ ابواب اور اسباق کے ساتھ مرتب ہے۔
                          </li>
                        </ul>
                      </div>

                      <div className="flex flex-wrap gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setSectionMode('toc')}
                          className="px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors font-ui"
                        >
                          فہرستِ ابواب و ذیلی موضوعات
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenChapter(1)}
                          className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#EFECE4] rounded-lg hover:bg-[#E4DFD3] transition-colors font-ui"
                        >
                          پہلے باب سے مطالعہ شروع کریں
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenPrePrintPreview}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#14532D] bg-white border border-[#E4DFD3] rounded-lg hover:bg-[#F5F2EB] transition-colors font-ui"
                        >
                          <Printer className="w-4 h-4" />
                          A4 پری پرنٹ و ڈاؤن لوڈ
                        </button>
                      </div>

                      <AuthorWhatsappBar variant="post" />
                    </div>
                  </div>
                </article>

                {/* The 3 Uploaded Author Pages (Foreword, Author Bio, Dedication, Legal Notice) */}
                <div className="space-y-6">
                  <div className="no-print text-xs font-semibold text-[#000000] font-ui px-1 tabular-nums">
                    فہرستِ ابواب کے بعد کتاب کے باقاعدہ مقدماتی صفحات (صفحہ{' '}
                    {chapterPageMap.forewordStartPage} تا{' '}
                    {chapterPageMap.forewordStartPage + AUTHOR_FOREWORD_PAGES.length - 1})
                  </div>
                  {AUTHOR_FOREWORD_PAGES.map((fw, fwIdx) => (
                    <article
                      key={fw.id}
                      className="book-open-sheet bg-white text-[#000000] space-y-4"
                    >
                      <div className="book-open-running-header text-xs sm:text-sm font-ui tabular-nums">
                        <span className="text-right">{BOOK_METADATA.title}</span>
                        <span className="text-center font-bold">
                          صفحہ {chapterPageMap.forewordStartPage + fwIdx}
                        </span>
                        <span className="text-left">{fw.headerLabel}</span>
                      </div>
                      {fw.sections.map((sec, sIdx) => (
                        <div key={sIdx} className="space-y-2.5">
                          {sec.bismillah && (
                            <p className="font-arabic text-2xl text-center text-[#000000] m-0" lang="ar">
                              {sec.bismillah}
                            </p>
                          )}
                          {sec.heading && (
                            <h2 className="text-2xl font-bold text-[#000000] text-center font-urdu pb-2">
                              {sec.heading}
                            </h2>
                          )}
                          {sec.subheading && (
                            <h3 className="text-xl font-bold text-[#000000] font-urdu-tight pt-1">
                              {sec.subheading}
                            </h3>
                          )}
                          {sec.paragraphs.map((p, pIdx) => (
                            <p key={pIdx} className="text-base text-[#000000] font-urdu leading-loose text-justify">
                              <FormattedIslamicText text={p} />
                            </p>
                          ))}
                          {sec.subParagraphs &&
                            sec.subParagraphs.map((sp, spIdx) => (
                              <p key={spIdx} className="text-base font-bold text-[#000000] font-urdu-tight">
                                {sp}
                              </p>
                            ))}
                          {sec.signatureLines && sec.signatureLines.length > 0 && (
                            <div className="pt-4 mt-4 text-center font-urdu font-bold text-[#000000] text-lg">
                              {sec.signatureLines.map((line, lIdx) => (
                                <div key={lIdx}>{line}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      <AuthorWhatsappBar variant="post" className="border-t-0 pt-4 text-[#000000]" />
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* 2. PROFESSIONAL CATEGORY & SUBCATEGORY DIRECTORY */}
            {sectionMode === 'toc' && (
              <CategoryDirectoryView
                verifiedQuestions={verifiedQuestions}
                chapterPageMap={chapterPageMap}
                onOpenChapter={handleOpenChapter}
                onOpenSection={(mode) => setSectionMode(mode)}
              />
            )}

            {/* 3. CHAPTER OR FULL BOOK READING (Open White-Paper Book Sheet) */}
            {(sectionMode === 'chapter' || sectionMode === 'full') && (
              <div className="space-y-5">
                <section className="book-open-sheet bg-white text-[#000000]">
                  {/* Classic 3-Part Book Running Header */}
                  <div className="book-open-running-header text-xs sm:text-sm font-ui tabular-nums">
                    <span className="text-right">{BOOK_METADATA.title}</span>
                    <span className="text-center font-bold">
                      {sectionMode === 'chapter'
                        ? `صفحہ ${chapterPageMap.map[activeCategory.id]?.startPage || 7}`
                        : `صفحہ ${chapterPageMap.map[1]?.startPage || 7}`}
                    </span>
                    <span className="text-left">
                      {sectionMode === 'chapter'
                        ? `باب ${activeCategory.id}: ${activeCategory.title}`
                        : 'مکمل کتاب (تمام ابواب)'}
                    </span>
                  </div>

                  {/* Chapter / Book Title & Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold text-[#000000] font-urdu">
                        {sectionMode === 'chapter'
                          ? `باب ${activeCategory.id}: ${activeCategory.title}`
                          : `${BOOK_METADATA.title}: ${BOOK_METADATA.subtitle}`}
                      </h2>
                      <p className="text-sm text-[#000000] font-urdu-tight mt-0.5">
                        {sectionMode === 'chapter'
                          ? `${activeCategory.description} (${displayedQuestions.length} سوالات)`
                          : `${BOOK_METADATA.translatorNote} (${displayedQuestions.length} مصدقہ سوالات)`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenBookExportSettings}
                      className="no-print inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#000000] bg-white border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] transition-colors font-ui shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      اس {sectionMode === 'chapter' ? 'باب' : 'کتاب'} کو ایکسپورٹ کریں
                    </button>
                  </div>

                  {/* Subcategory Filter Controls */}
                  {sectionMode === 'chapter' && (
                    <div className="no-print pb-6 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedSubcategory('all')}
                        className={`px-3 py-1.5 text-xs rounded-md transition-colors font-ui ${
                          selectedSubcategory === 'all'
                            ? 'bg-[#14532D] text-white font-medium'
                            : 'bg-[#F5F5F5] text-[#000000] hover:bg-[#EAEAEA]'
                        }`}
                      >
                        تمام ذیلی موضوعات ({chapterPageMap.map[activeCategory.id]?.count || 0})
                      </button>
                      {activeCategory.subcategories.map((sub) => {
                        const subCount = subcategoryCountMap.get(activeCategory.id)?.get(sub) || 0;
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setSelectedSubcategory(sub)}
                            className={`px-3 py-1.5 text-xs rounded-md transition-colors font-ui tabular-nums ${
                              selectedSubcategory === sub
                                ? 'bg-[#14532D] text-white font-medium'
                                : 'bg-[#F5F5F5] text-[#000000] hover:bg-[#EAEAEA]'
                            }`}
                          >
                            {sub} ({subCount})
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Open Book Questions Flow (White paper, pure black text, zero boxes) */}
                  {displayedQuestions.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-base text-[#000000] font-urdu">
                        اس انتخاب یا تلاش کے مطابق کوئی مصدقہ سوال موجود نہیں ہے۔
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {displayedQuestions.map((item, idx) => {
                        const logicalPage =
                          (chapterPageMap.map[item.mainCategoryId]?.startPage || 7) +
                          Math.floor(idx / 3);
                        const prevItem = idx > 0 ? displayedQuestions[idx - 1] : null;
                        const showChapterHeaderInFull =
                          sectionMode === 'full' &&
                          (!prevItem || prevItem.mainCategoryId !== item.mainCategoryId);

                        return (
                          <React.Fragment key={item.id}>
                            {showChapterHeaderInFull && (
                              <div className="pt-4 pb-2 text-center">
                                <h3 className="text-2xl font-bold text-[#000000] font-urdu">
                                  باب {item.mainCategoryId}: {item.mainCategory}
                                </h3>
                              </div>
                            )}

                            <article className="book-open-qa-entry print-avoid-break">
                              {/* Quiet metadata + Social Post / 4-Option Template Actions */}
                              <div className="book-open-qa-indent flex flex-wrap items-center justify-between gap-2 text-xs text-[#000000]/75 font-ui tabular-nums mb-1">
                                <div>
                                  <span>سوال {idx + 1}</span>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span className="font-mono-tabular">{item.id}</span>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{item.subcategory}</span>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{item.rulingClassification}</span>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>صفحہ {logicalPage}</span>
                                </div>

                                <div className="no-print flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenSinglePageExport(item, idx + 1)}
                                    className="qa-custom-btn-sm inline-flex items-center gap-1 font-medium text-white bg-[#14532D] rounded-md hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
                                    title="سوشل میڈیا پروفیشنل ورٹیکل پوسٹ کا پیش منظر دیکھیں اور ڈاؤن لوڈ کریں"
                                  >
                                    <FileOutput className="w-3.5 h-3.5" />
                                    سوشل پوسٹ و ڈاؤن لوڈ
                                  </button>
                                  {onExportMcqPost && hasFourMcqOptions(item) && (
                                    <button
                                      type="button"
                                      onClick={() => onExportMcqPost(item)}
                                      className="qa-custom-btn-sm inline-flex items-center gap-1 font-medium text-[#000000] bg-[#F5F5F5] border border-[#D4D4D4] rounded-md hover:bg-[#EAEAEA] transition-colors whitespace-nowrap shrink-0"
                                      title="دیے گئے 4 آپشن ٹیمپلیٹ میں سوشل میڈیا پوسٹ تیار اور ایکسپورٹ کریں"
                                    >
                                      <Share2 className="w-3.5 h-3.5" />
                                      4 آپشن ٹیمپلیٹ
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Question (Hanging label, Pure Black) */}
                              <div className="book-open-qa-row">
                                <span className="book-open-qa-question font-bold font-urdu leading-relaxed whitespace-nowrap">
                                  سوال:
                                </span>
                                <h3 className="book-open-qa-question font-bold font-urdu leading-relaxed m-0">
                                  <FormattedIslamicText text={item.bookQuestion} />
                                </h3>
                              </div>

                              {/* Answer (Hanging label, Pure Black) */}
                              <div className="book-open-qa-row mt-0.5">
                                <span className="book-open-qa-answer font-bold font-urdu leading-relaxed whitespace-nowrap">
                                  جواب:
                                </span>
                                <div className="book-open-qa-answer font-urdu leading-relaxed text-justify">
                                  <FormattedIslamicText text={item.bookAnswer} />
                                </div>
                              </div>

                              {/* Arabic Text + Translation (Open on White Paper, Pure Black) */}
                              {item.arabicText && (
                                <div className="book-open-qa-indent mt-2 space-y-1">
                                  <p className="book-open-qa-arabic font-arabic leading-loose text-[#000000]">
                                    {item.arabicText}
                                  </p>
                                  {item.urduTranslation && (
                                    <p className="book-open-qa-answer font-urdu text-[#000000]">
                                      <span className="font-bold ml-1.5">ترجمہ:</span>
                                      <FormattedIslamicText text={item.urduTranslation} />
                                    </p>
                                  )}
                                </div>
                              )}

                              {/* References & Explanation (Open on White Paper, Pure Black) */}
                              {(item.quranReference ||
                                item.hadithReference ||
                                item.hanafiFiqhReference ||
                                item.explanationNote) && (
                                <div className="book-open-qa-indent book-open-qa-ref mt-2 space-y-0.5 font-urdu-tight text-[#000000]">
                                  {item.quranReference && (
                                    <div>
                                      <span className="font-bold ml-1.5">قرآنی حوالہ:</span>
                                      <FormattedIslamicText text={item.quranReference} />
                                    </div>
                                  )}
                                  {item.hadithReference && (
                                    <div>
                                      <span className="font-bold ml-1.5">حدیث حوالہ:</span>
                                      <FormattedIslamicText text={item.hadithReference} />
                                    </div>
                                  )}
                                  {item.hanafiFiqhReference && (
                                    <div>
                                      <span className="font-bold ml-1.5">فقہی حوالہ:</span>
                                      <FormattedIslamicText text={item.hanafiFiqhReference} />
                                    </div>
                                  )}
                                  {item.explanationNote && (
                                    <div>
                                      <span className="font-bold ml-1.5">مختصر وضاحت:</span>
                                      <FormattedIslamicText text={item.explanationNote} />
                                    </div>
                                  )}
                                </div>
                              )}
                            </article>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  )}

                  {/* Book Sheet Footer: Author + WhatsApp */}
                  <div className="mt-10 pt-4">
                    <AuthorWhatsappBar variant="post" className="border-t-0 text-[#000000]" />
                  </div>
                </section>

                {/* Chapter Pagination */}
                {sectionMode === 'chapter' && (
                  <div className="no-print flex items-center justify-between pt-2">
                    <button
                      type="button"
                      disabled={selectedCategoryId <= 1}
                      onClick={() => handleOpenChapter(selectedCategoryId - 1)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white text-[#000000] border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] disabled:opacity-40 disabled:pointer-events-none font-ui"
                    >
                      <ChevronRight className="w-4 h-4" />
                      پچھلا باب
                    </button>
                    <span className="text-xs text-[#000000] font-ui tabular-nums">
                      باب {selectedCategoryId} از {CATEGORIES.length}
                    </span>
                    <button
                      type="button"
                      disabled={selectedCategoryId >= CATEGORIES.length}
                      onClick={() => handleOpenChapter(selectedCategoryId + 1)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white text-[#000000] border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] disabled:opacity-40 disabled:pointer-events-none font-ui"
                    >
                      اگلا باب
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 4. SUBJECT INDEX (Open White-Paper Book Sheet) */}
            {sectionMode === 'index' && (
              <section className="book-open-sheet bg-white text-[#000000]">
                <div className="book-open-running-header text-xs sm:text-sm font-ui tabular-nums">
                  <span className="text-right">{BOOK_METADATA.title}</span>
                  <span className="text-center font-bold">صفحہ {chapterPageMap.indexPage}</span>
                  <span className="text-left">اشاریہ مضامین</span>
                </div>
                <div className="pb-4 border-b border-[#000000]">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#000000] font-urdu">
                    اشاریہ مضامین (Subject Index)
                  </h2>
                </div>
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                  {subjectIndexEntries.map((entry) => (
                    <button
                      key={`${entry.categoryId}-${entry.subcategory}`}
                      type="button"
                      onClick={() => handleOpenChapter(entry.categoryId, entry.subcategory)}
                      className="text-right py-1.5 hover:underline transition-colors flex items-baseline justify-between gap-3 text-[#000000]"
                    >
                      <div className="min-w-0 truncate">
                        <span className="text-base font-bold font-urdu-tight">
                          {entry.subcategory}
                        </span>{' '}
                        <span className="text-xs font-ui">
                          ({entry.categoryTitle} · {entry.questionIds.length})
                        </span>
                      </div>
                      <span className="text-xs font-bold tabular-nums font-ui shrink-0">
                        صفحہ {entry.pageNumber}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* 5. AUTHENTIC SOURCES & REFERENCE LIST (Open White-Paper Book Sheet) */}
            {sectionMode === 'sources' && (
              <section className="book-open-sheet bg-white text-[#000000]">
                <div className="book-open-running-header text-xs sm:text-sm font-ui tabular-nums">
                  <span className="text-right">{BOOK_METADATA.title}</span>
                  <span className="text-center font-bold">صفحہ {chapterPageMap.sourcesPage}</span>
                  <span className="text-left">مصادر و مراجع</span>
                </div>
                <div className="pb-4 border-b border-[#000000]">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#000000] font-urdu">
                    فہرستِ مصادر و مراجع (Reference List)
                  </h2>
                  <p className="text-sm text-[#000000] font-urdu-tight mt-1">
                    اس کتاب اور سوال و جواب کے ذخیرے میں درج ذیل مستند اسلامی و فقہی مصادر سے استفادہ کیا گیا ہے۔
                  </p>
                </div>
                <div className="mt-5 space-y-4">
                  {AUTHENTIC_SOURCES.map((src, idx) => (
                    <div key={src.id} className="py-1 text-[#000000]">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-lg font-bold font-urdu-tight">
                          {idx + 1}. {src.title}
                        </h3>
                        <span className="text-xs font-ui">{src.category}</span>
                      </div>
                      <p className="text-sm font-ui mt-0.5">{src.author}</p>
                      <p className="text-sm font-urdu-tight mt-0.5">{src.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Single Q&A Export & Export Settings Modal */}
        <SinglePageExportModal
          isOpen={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          question={exportModalQuestion?.record || null}
          questionNumber={exportModalQuestion?.number || 1}
          settings={exportSettings}
          onUpdateSettings={handleUpdateExportSettings}
          onPrintSingleQuestion={handlePrintSingleQuestion}
          bookScopeQuestions={exportScope.questions}
          bookScopeLabel={exportScope.label}
          bookScopeSlug={exportScope.slug}
          onPrintBook={handleOpenPrePrintPreview}
          onOpenMcqTemplate={onExportMcqPost}
        />

        {/* A4 Book Pre-Print Preview & Settings Modal */}
        <PrePrintPreviewModal
          isOpen={prePrintOpen}
          onClose={() => setPrePrintOpen(false)}
          questions={exportScope.questions}
          scopeLabel={exportScope.label}
          scopeSlug={exportScope.slug}
          settings={exportSettings}
          onUpdateSettings={handleUpdateExportSettings}
          onExecutePrint={handleExecuteA4BookPrint}
        />
      </div>

      {/* Hidden Print-Only Full Book A4 Paginated Sheet (3-4 questions per A4 page) */}
      {printingA4Book && a4PrintBook && (
        <div className="a4-book-print-root hidden" dir="rtl">
          {a4PrintBook.pages.map((page) => (
            <A4BookPageView
              key={page.pageNumber}
              page={page}
              totalPages={a4PrintBook.totalPages}
              settings={exportSettings}
            />
          ))}
        </div>
      )}

      {/* Hidden Print-Only Clean Vertical Social Media Post Sheet (A4 plain-page design) */}
      {singlePrintTarget && (
        <div className="single-print-sheet hidden bg-white text-[#1C1917]" dir="rtl">
          <article
            className={`social-print-post-card ${
              exportSettings.templateTextAlign === 'center' ? 'text-center' : 'text-right'
            }`}
          >
            <header className="text-center border-b-2 border-[#B48A3E] pb-3">
              <h1 className="text-2xl font-bold text-[#14532D] font-urdu">
                {BOOK_METADATA.title} · {BOOK_METADATA.subtitle}
              </h1>
              {exportSettings.includeChapterHeader ? (
                <div className="text-sm text-[#57534E] font-ui tabular-nums mt-0.5">
                  {singlePrintTarget.record.mainCategory} — {singlePrintTarget.record.subcategory} · سوال نمبر{' '}
                  {singlePrintTarget.number} ({singlePrintTarget.record.id})
                </div>
              ) : (
                <div className="text-sm text-[#57534E] font-ui tabular-nums mt-0.5">
                  سوال نمبر {singlePrintTarget.number} ({singlePrintTarget.record.id})
                </div>
              )}
            </header>

            <div className="flex-1 flex flex-col justify-center gap-4 py-2">
              <div className="bg-[#F2F7F3] border-r-4 border-[#14532D] rounded-lg px-5 py-3.5">
                <h2 className="qa-post-question font-bold font-urdu leading-relaxed">
                  سوال: <FormattedIslamicText text={singlePrintTarget.record.bookQuestion} />
                </h2>
              </div>

              <div className="qa-post-answer font-urdu leading-loose">
                <span className="font-bold ml-1.5">جواب:</span>
                <FormattedIslamicText text={singlePrintTarget.record.bookAnswer} />
              </div>

              {exportSettings.includeArabicAndTranslation && singlePrintTarget.record.arabicText && (
                <div className="qa-post-arabic-box rounded-lg px-4 py-3 border border-[#B48A3E] space-y-2">
                  <p className="qa-post-arabic font-arabic leading-loose text-center" lang="ar">
                    {singlePrintTarget.record.arabicText}
                  </p>
                  {singlePrintTarget.record.urduTranslation && (
                    <p className="qa-post-text font-urdu pt-2 border-t border-dashed border-[#D6D0C4]">
                      <span className="font-bold ml-1.5">ترجمہ:</span>
                      <FormattedIslamicText text={singlePrintTarget.record.urduTranslation} />
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3">
              {(exportSettings.includeReferences &&
                (singlePrintTarget.record.quranReference ||
                  singlePrintTarget.record.hadithReference ||
                  singlePrintTarget.record.hanafiFiqhReference)) ||
              (exportSettings.includeExplanation && singlePrintTarget.record.explanationNote) ? (
                <div className="qa-post-ref pt-2.5 border-t space-y-1 font-urdu-tight">
                  {exportSettings.includeReferences && singlePrintTarget.record.quranReference && (
                    <div>
                      <span className="qa-post-ref-label font-bold ml-1.5">قرآنی حوالہ:</span>
                      <FormattedIslamicText text={singlePrintTarget.record.quranReference} />
                    </div>
                  )}
                  {exportSettings.includeReferences && singlePrintTarget.record.hadithReference && (
                    <div>
                      <span className="qa-post-ref-label font-bold ml-1.5">حدیث حوالہ:</span>
                      <FormattedIslamicText text={singlePrintTarget.record.hadithReference} />
                    </div>
                  )}
                  {exportSettings.includeReferences &&
                    singlePrintTarget.record.hanafiFiqhReference && (
                      <div>
                        <span className="qa-post-ref-label font-bold ml-1.5">فقہی حوالہ:</span>
                        <FormattedIslamicText text={singlePrintTarget.record.hanafiFiqhReference} />
                      </div>
                    )}
                  {exportSettings.includeExplanation && singlePrintTarget.record.explanationNote && (
                    <div>
                      <span className="qa-post-ref-label font-bold ml-1.5">مختصر وضاحت:</span>
                      <FormattedIslamicText text={singlePrintTarget.record.explanationNote} />
                    </div>
                  )}
                </div>
              ) : null}

              {exportSettings.includeAuthorWhatsappFooter && (
                <AuthorWhatsappBar variant="post" className="mt-1 pt-2.5 border-t-2 border-[#14532D]" />
              )}
            </div>
          </article>
        </div>
      )}
    </>
  );
};
