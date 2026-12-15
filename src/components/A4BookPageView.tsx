import React from 'react';
import { BOOK_METADATA } from '../data/categories';
import { PageExportSettings } from '../utils/bookExporter';
import { BookPage } from '../utils/bookPagination';
import { FormattedIslamicText } from './FormattedIslamicText';

interface A4BookPageViewProps {
  page: BookPage;
  totalPages: number;
  settings: PageExportSettings;
  className?: string;
}

const WhatsAppBadgeSvg: React.FC = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <circle cx="16" cy="16" r="15" fill="#16A34A" />
    <path
      d="M22.36 18.88c-.34-.17-2.02-1-2.34-1.11-.31-.12-.54-.17-.77.17-.23.34-.88 1.11-1.08 1.34-.2.23-.4.26-.74.09-.34-.17-1.45-.53-2.76-1.7-1.02-.91-1.71-2.04-1.91-2.38-.2-.34-.02-.52.15-.69.15-.15.34-.4.51-.6.17-.2.23-.34.34-.57.11-.23.06-.43-.03-.6-.09-.17-.77-1.85-1.05-2.54-.28-.67-.56-.58-.77-.59h-.66c-.23 0-.6.08-.91.43-.31.34-1.2 1.17-1.2 2.86 0 1.69 1.23 3.32 1.4 3.55.17.23 2.42 3.7 5.87 5.19.82.35 1.46.57 1.96.73.82.26 1.57.22 2.16.13.66-.1 2.02-.83 2.31-1.63.28-.8.28-1.48.2-1.63-.09-.15-.31-.23-.66-.4z"
      fill="#FFFFFF"
    />
  </svg>
);

export const A4BookPageView: React.FC<A4BookPageViewProps> = ({
  page,
  totalPages,
  settings,
  className = '',
}) => {
  const renderRunningHeader = (sectionLabel: string, isDoubleRule = false) => (
    <header className={`a4-book-header ${isDoubleRule ? 'a4-book-header-double' : ''}`}>
      <span className="a4-book-header-right">{BOOK_METADATA.title}</span>
      <span className="a4-book-header-center tabular-nums">صفحہ {page.pageNumber}</span>
      <span className="a4-book-header-left">{sectionLabel}</span>
    </header>
  );

  const renderFooter = () => (
    <footer className="a4-book-footer">
      <div className="flex items-center gap-2 text-[#000000]">
        {settings.includeAuthorWhatsappFooter ? (
          <>
            <strong className="font-urdu-tight font-normal">{BOOK_METADATA.author}</strong>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#000000] font-mono-tabular font-bold">
              <WhatsAppBadgeSvg />
              <span dir="ltr">{BOOK_METADATA.whatsapp}</span>
            </span>
          </>
        ) : (
          <span>{BOOK_METADATA.title}</span>
        )}
      </div>
      <div className="tabular-nums font-ui text-[#000000]">
        صفحہ {page.pageNumber} از {totalPages} (A4)
      </div>
    </footer>
  );

  if (page.type === 'cover') {
    return (
      <section className={`a4-book-page ${className}`}>
        <div className="a4-cover-inner">
          <img
            src={BOOK_METADATA.coverImage}
            alt={BOOK_METADATA.title}
            referrerPolicy="no-referrer"
            className="max-h-[192mm] w-auto rounded-md mb-4 object-contain"
          />
          <h1 className="text-[25px] font-bold text-[#000000] font-urdu m-0 mb-1">
            {BOOK_METADATA.title}: {BOOK_METADATA.subtitle}
          </h1>
          <p className="text-[16px] text-[#000000] font-urdu m-0 mb-1.5">{page.scopeLabel}</p>
          <div className="text-[12.5px] text-[#000000] font-ui tabular-nums">
            {BOOK_METADATA.edition} · مجموعی مصدقہ سوالات: {page.totalQuestions} · کل A4 صفحات:{' '}
            {totalPages}
          </div>
        </div>
        {renderFooter()}
      </section>
    );
  }

  if (page.type === 'toc') {
    const isFinalTocPage = page.partIndex === page.totalParts;
    return (
      <section className={`a4-book-page ${className}`}>
        {renderRunningHeader(`فہرستِ مضامین (${page.partIndex}/${page.totalParts})`, true)}
        <div className="a4-book-body a4-toc-body">
          <h2 className="a4-toc-main-title">فہرستِ مضامین</h2>
          <div className="a4-toc-table-wrap">
            <table className="a4-toc-table">
              <thead>
                <tr>
                  <th className="a4-toc-col-num">باب نمبر</th>
                  <th className="a4-toc-col-subject">مضمون (کیٹیگری اور ذیلی موضوعات)</th>
                  <th className="a4-toc-col-page">صفحہ</th>
                </tr>
              </thead>
              <tbody>
                {page.entries.map((entry, idx) => (
                  <tr key={`${entry.kind}-${entry.categoryId}-${idx}`}>
                    <td className="a4-toc-cell-num">{entry.rowLabel}</td>
                    <td className="a4-toc-cell-subject">
                      <div className="a4-toc-row-title">
                        {entry.title}
                        {entry.kind === 'chapter' && (
                          <span className="a4-toc-row-count tabular-nums">
                            {' '}
                            ({entry.count} سوالات)
                          </span>
                        )}
                      </div>
                      {entry.subcategories.length > 0 && (
                        <div className="a4-toc-row-subs">
                          {entry.subcategories.map((sub) => sub.name).join(' ، ')}
                        </div>
                      )}
                    </td>
                    <td className="a4-toc-cell-page tabular-nums">{entry.startPage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {isFinalTocPage && (
            <div className="a4-end-stars" aria-hidden="true">
              ☆☆☆
            </div>
          )}
        </div>
        {renderFooter()}
      </section>
    );
  }

  if (page.type === 'uploaded-foreword') {
    return (
      <section className={`a4-book-page ${className}`}>
        {renderRunningHeader(`${page.foreword.headerLabel} (${page.forewordIndex}/${page.totalForewordPages})`)}
        <div className="a4-foreword-wrap">
          {page.foreword.sections.map((sec, sIdx) => (
            <div key={sIdx} className="space-y-1.5">
              {sec.bismillah && (
                <div className="a4-foreword-bismillah" lang="ar">
                  {sec.bismillah}
                </div>
              )}
              {sec.heading && <h2 className="a4-foreword-heading">{sec.heading}</h2>}
              {sec.subheading && <h3 className="a4-foreword-subheading">{sec.subheading}</h3>}
              {sec.paragraphs.map((p, pIdx) => (
                <p key={pIdx} className="a4-foreword-para">
                  <FormattedIslamicText text={p} />
                </p>
              ))}
              {sec.subParagraphs &&
                sec.subParagraphs.map((sp, spIdx) => (
                  <p key={spIdx} className="a4-foreword-warning-title">
                    {sp}
                  </p>
                ))}
              {sec.signatureLines && sec.signatureLines.length > 0 && (
                <div className="a4-foreword-signature">
                  {sec.signatureLines.map((line, lIdx) => (
                    <div key={lIdx}>{line}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {renderFooter()}
      </section>
    );
  }

  if (page.type === 'subject-index') {
    return (
      <section className={`a4-book-page ${className}`}>
        {renderRunningHeader(`اشاریہ مضامین (${page.partIndex}/${page.totalParts})`)}
        <div className="a4-book-body">
          <h2 className="a4-section-title">اشاریہ مضامین (موضوعاتی فہرست)</h2>
          <div className="a4-index-grid">
            {page.entries.map((entry) => (
              <div key={`${entry.categoryId}-${entry.subcategory}`} className="a4-index-row">
                <div className="min-w-0 truncate text-[#000000]">
                  <strong>{entry.subcategory}</strong>{' '}
                  <span>
                    ({entry.categoryTitle} · {entry.count})
                  </span>
                </div>
                <span className="tabular-nums font-ui font-semibold text-[#000000] shrink-0">
                  صفحہ {entry.pageNumber}
                </span>
              </div>
            ))}
          </div>
        </div>
        {renderFooter()}
      </section>
    );
  }

  if (page.type === 'sources') {
    return (
      <section className={`a4-book-page ${className}`}>
        {renderRunningHeader(`مصادر و مراجع (${page.partIndex}/${page.totalParts})`)}
        <div className="a4-book-body">
          <h2 className="a4-section-title">مستند مصادر و مراجع</h2>
          <div className="space-y-2">
            {page.sources.map((src) => (
              <div key={src.id} className="py-1 text-[#000000]">
                <div className="text-[13.5px] font-bold">
                  {src.index}. {src.title}{' '}
                  <span className="font-normal">({src.author})</span>
                </div>
                <div className="text-[11.5px]">{src.description}</div>
              </div>
            ))}
          </div>
        </div>
        {renderFooter()}
      </section>
    );
  }

  // Questions page (classic sample layout: hanging سوال/جواب labels, white paper, black ink, 3-4 Q&As filling A4 page)
  const isFullBalancedPage = page.items.length >= 3;

  return (
    <section className={`a4-book-page ${className}`}>
      {renderRunningHeader(`باب ${page.chapterId}: ${page.chapterTitle}`)}
      <div
        className={`a4-book-body a4-book-qa-flow ${
          isFullBalancedPage ? 'a4-book-qa-balanced' : 'a4-book-qa-trailing'
        }`}
      >
        {page.items.map((item) => {
          const q = item.question;
          const refs: Array<{ label: string; value: string }> = [];
          if (settings.includeReferences) {
            if (q.quranReference) refs.push({ label: 'قرآن', value: q.quranReference });
            if (q.hadithReference) refs.push({ label: 'حدیث', value: q.hadithReference });
            if (q.hanafiFiqhReference) refs.push({ label: 'فقہ', value: q.hanafiFiqhReference });
          }

          return (
            <React.Fragment key={q.id}>
              {item.isFirstInChapter && (
                <div className="a4-chapter-banner">
                  <h2>
                    باب {item.chapterId}: {item.chapterTitle}
                  </h2>
                  <span>{item.chapterDescription}</span>
                </div>
              )}
              <article className="a4-qa-entry">
                {settings.includeChapterHeader && (
                  <div className="a4-qa-meta tabular-nums">
                    <span>
                      سوال {item.questionNumber} ({q.id}) · {q.subcategory}
                    </span>
                    <span>
                      {q.rulingClassification} · {q.rulingBasis}
                    </span>
                  </div>
                )}

                <div className="a4-qa-row a4-qa-question-row">
                  <span className="a4-qa-label">سوال:</span>
                  <h3 className="a4-qa-question">
                    <FormattedIslamicText text={q.bookQuestion} />
                  </h3>
                </div>

                <div className="a4-qa-row a4-qa-answer-row">
                  <span className="a4-qa-label">جواب:</span>
                  <div className="a4-qa-answer">
                    <FormattedIslamicText text={q.bookAnswer} />
                  </div>
                </div>

                {settings.includeArabicAndTranslation && q.arabicText && (
                  <div className="a4-arabic-block">
                    <div className="a4-arabic-text" lang="ar">
                      {q.arabicText}
                    </div>
                    {q.urduTranslation && (
                      <div className="a4-tr-text">
                        <strong>ترجمہ:</strong> <FormattedIslamicText text={q.urduTranslation} />
                      </div>
                    )}
                  </div>
                )}

                {(refs.length > 0 || (settings.includeExplanation && q.explanationNote)) && (
                  <div className="a4-refs-block">
                    {refs.length > 0 && (
                      <div>
                        {refs.map((r, rIdx) => (
                          <React.Fragment key={r.label}>
                            {rIdx > 0 && <span className="mx-1.5">·</span>}
                            <span>
                              <strong>{r.label}:</strong> <FormattedIslamicText text={r.value} />
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                    {settings.includeExplanation && q.explanationNote && (
                      <div>
                        <strong>وضاحت:</strong> <FormattedIslamicText text={q.explanationNote} />
                      </div>
                    )}
                  </div>
                )}
              </article>
            </React.Fragment>
          );
        })}
        {!isFullBalancedPage && (
          <div className="a4-end-stars" aria-hidden="true">
            ☆☆☆
          </div>
        )}
      </div>
      {renderFooter()}
    </section>
  );
};
