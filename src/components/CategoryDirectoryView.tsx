import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronLeft, Search } from 'lucide-react';
import { BOOK_METADATA, CATEGORIES } from '../data/categories';
import { IslamicQuestionRecord } from '../types/islamicDb';

interface CategoryDirectoryViewProps {
  verifiedQuestions: IslamicQuestionRecord[];
  chapterPageMap: {
    map: Record<number, { startPage: number; count: number }>;
    indexPage: number;
    sourcesPage: number;
  };
  onOpenChapter: (catId: number, sub?: string) => void;
  onOpenSection: (mode: 'index' | 'sources') => void;
}

export const CategoryDirectoryView: React.FC<CategoryDirectoryViewProps> = ({
  verifiedQuestions,
  chapterPageMap,
  onOpenChapter,
  onOpenSection,
}) => {
  const [filterText, setFilterText] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<number>>(
    () => new Set(CATEGORIES.map((c) => c.id))
  );

  // Build live subcategory counts (including any dynamic subcategory strings)
  const subcategoryStats = useMemo(() => {
    const map = new Map<number, Map<string, number>>();
    for (const cat of CATEGORIES) {
      const subMap = new Map<string, number>();
      for (const s of cat.subcategories) {
        subMap.set(s, 0);
      }
      map.set(cat.id, subMap);
    }
    for (const q of verifiedQuestions) {
      const subMap = map.get(q.mainCategoryId);
      if (subMap) {
        subMap.set(q.subcategory, (subMap.get(q.subcategory) || 0) + 1);
      }
    }
    return map;
  }, [verifiedQuestions]);

  const totalSubcategories = useMemo(() => {
    let total = 0;
    subcategoryStats.forEach((m) => {
      total += m.size;
    });
    return total;
  }, [subcategoryStats]);

  const filteredCategories = useMemo(() => {
    const term = filterText.trim().toLowerCase();
    if (!term) return CATEGORIES;

    return CATEGORIES.filter((cat) => {
      if (
        cat.title.toLowerCase().includes(term) ||
        cat.englishTitle.toLowerCase().includes(term) ||
        cat.description.toLowerCase().includes(term)
      ) {
        return true;
      }
      const subMap = subcategoryStats.get(cat.id);
      if (!subMap) return false;
      for (const sub of subMap.keys()) {
        if (sub.toLowerCase().includes(term)) return true;
      }
      return false;
    });
  }, [filterText, subcategoryStats]);

  const toggleExpand = (catId: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) {
        next.delete(catId);
      } else {
        next.add(catId);
      }
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(CATEGORIES.map((c) => c.id)));
  const collapseAll = () => setExpandedIds(new Set());

  return (
    <section className="book-open-sheet bg-white text-[#000000] space-y-5">
      {/* Classic 3-part book running header with double hairline */}
      <div className="book-open-running-header book-open-running-header-double text-xs sm:text-sm font-ui tabular-nums">
        <span className="text-right">{BOOK_METADATA.title}</span>
        <span className="text-center font-bold">صفحہ 2 تا 3</span>
        <span className="text-left">فہرستِ مضامین</span>
      </div>

      <div className="text-center">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#000000] font-urdu m-0">
          فہرستِ مضامین
        </h2>
        <p className="text-xs sm:text-sm text-[#000000] font-ui tabular-nums mt-1">
          16 بنیادی ابواب · {totalSubcategories} ذیلی موضوعات · {verifiedQuestions.length} مصدقہ سوالات
        </p>
      </div>

      {/* Directory Controls & Search */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#000000]/60 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="کیٹیگری یا ذیلی کیٹیگری تلاش کریں (مثلاً: وضو، زکوٰۃ، انبیاء، سیرت، میراث)..."
            className="w-full pr-10 pl-4 py-2 text-sm bg-white text-[#000000] border border-[#000000]/30 rounded-md focus:outline-none focus:border-[#000000] font-ui"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={expandAll}
            className="px-3 py-2 text-xs font-medium text-[#000000] bg-white border border-[#000000]/30 rounded-md hover:bg-[#F5F5F5] transition-colors font-ui whitespace-nowrap"
          >
            ذیلی موضوعات کھولیں
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="px-3 py-2 text-xs font-medium text-[#000000] bg-white border border-[#000000]/30 rounded-md hover:bg-[#F5F5F5] transition-colors font-ui whitespace-nowrap"
          >
            سب سمیٹیں
          </button>
        </div>
      </div>

      {/* Framed 3-Column Classic Table (Sample 1 Layout) */}
      {filteredCategories.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#000000] font-urdu">
          تلاش کے مطابق کوئی باب یا ذیلی موضوع نہیں ملا۔
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="a4-toc-table w-full">
            <thead>
              <tr>
                <th className="a4-toc-col-num">باب نمبر</th>
                <th className="a4-toc-col-subject">مضمون (کیٹیگری اور ذیلی موضوعات)</th>
                <th className="a4-toc-col-page">صفحہ</th>
              </tr>
            </thead>
            <tbody>
              {!filterText.trim() && (
                <tr>
                  <td className="a4-toc-cell-num">مقدمہ</td>
                  <td className="a4-toc-cell-subject">
                    <div className="font-bold text-base font-urdu-tight">
                      پیش لفظ، تعارفِ مصنف، انتساب و قانونی انتباہ
                    </div>
                  </td>
                  <td className="a4-toc-cell-page tabular-nums">4</td>
                </tr>
              )}
              {filteredCategories.map((cat) => {
                const info = chapterPageMap.map[cat.id];
                const subMap = subcategoryStats.get(cat.id) || new Map<string, number>();
                const term = filterText.trim().toLowerCase();
                const catMatchesDirectly =
                  !term ||
                  cat.title.toLowerCase().includes(term) ||
                  cat.englishTitle.toLowerCase().includes(term) ||
                  cat.description.toLowerCase().includes(term);

                const subEntries = Array.from(subMap.entries()).filter(([subName]) =>
                  catMatchesDirectly ? true : subName.toLowerCase().includes(term)
                );
                const isExpanded = Boolean(term) || expandedIds.has(cat.id);

                return (
                  <tr key={cat.id}>
                    <td className="a4-toc-cell-num">باب {cat.id}</td>
                    <td className="a4-toc-cell-subject">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenChapter(cat.id)}
                          className="text-right font-bold text-base sm:text-lg font-urdu-tight text-[#000000] hover:underline"
                        >
                          {cat.title}{' '}
                          <span className="font-normal text-xs font-ui tabular-nums">
                            ({info?.count || 0} سوالات)
                          </span>
                        </button>
                        <div className="no-print flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenChapter(cat.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#000000] border border-[#000000]/30 rounded hover:bg-[#F5F5F5] transition-colors font-ui"
                          >
                            <BookOpen className="w-3 h-3" />
                            پڑھیں
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleExpand(cat.id)}
                            aria-label={isExpanded ? 'ذیلی موضوعات سمیٹیں' : 'ذیلی موضوعات کھولیں'}
                            className="p-1 text-[#000000] hover:bg-[#F5F5F5] rounded transition-colors"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {isExpanded && subEntries.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-urdu-tight text-[#000000]">
                          {subEntries.map(([subName, subCount], idx) => (
                            <React.Fragment key={subName}>
                              {idx > 0 && (
                                <span aria-hidden="true" className="text-[#000000]/45">
                                  ·
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenChapter(cat.id, subName)}
                                className="inline-flex items-center gap-1 hover:underline text-right"
                              >
                                <span>{subName}</span>
                                <span className="text-[11px] font-ui tabular-nums">
                                  ({subCount})
                                </span>
                                <ChevronLeft className="w-3 h-3 opacity-50" />
                              </button>
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="a4-toc-cell-page tabular-nums">
                      <button
                        type="button"
                        onClick={() => onOpenChapter(cat.id)}
                        className="font-bold hover:underline"
                      >
                        {info?.startPage || 7}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!filterText.trim() && (
                <>
                  <tr>
                    <td className="a4-toc-cell-num">اشاریہ</td>
                    <td className="a4-toc-cell-subject">
                      <button
                        type="button"
                        onClick={() => onOpenSection('index')}
                        className="font-bold text-base font-urdu-tight hover:underline text-right"
                      >
                        اشاریہ مضامین (موضوعاتی فہرست)
                      </button>
                    </td>
                    <td className="a4-toc-cell-page tabular-nums">
                      <button
                        type="button"
                        onClick={() => onOpenSection('index')}
                        className="font-bold hover:underline"
                      >
                        {chapterPageMap.indexPage}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="a4-toc-cell-num">مصادر</td>
                    <td className="a4-toc-cell-subject">
                      <button
                        type="button"
                        onClick={() => onOpenSection('sources')}
                        className="font-bold text-base font-urdu-tight hover:underline text-right"
                      >
                        فہرستِ مصادر و مراجع (Reference List)
                      </button>
                    </td>
                    <td className="a4-toc-cell-page tabular-nums">
                      <button
                        type="button"
                        onClick={() => onOpenSection('sources')}
                        className="font-bold hover:underline"
                      >
                        {chapterPageMap.sourcesPage}
                      </button>
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="a4-end-stars" aria-hidden="true">
        ☆☆☆
      </div>
    </section>
  );
};
