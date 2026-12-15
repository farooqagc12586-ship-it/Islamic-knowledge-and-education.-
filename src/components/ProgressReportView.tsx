import React, { useMemo } from 'react';
import { AUTHENTIC_SOURCES, BOOK_METADATA, CATEGORIES } from '../data/categories';
import { INITIAL_MASTER_QUESTIONS } from '../data/initialQuestions';
import { IslamicQuestionRecord } from '../types/islamicDb';
import { RejectedDuplicateLog } from '../utils/databaseEngine';

interface ProgressReportViewProps {
  questions: IslamicQuestionRecord[];
  rejectedLogs: RejectedDuplicateLog[];
}

export const ProgressReportView: React.FC<ProgressReportViewProps> = ({
  questions,
  rejectedLogs,
}) => {
  const initialCount = INITIAL_MASTER_QUESTIONS.length;
  const totalCount = questions.length;
  const newlyAddedCount = Math.max(0, totalCount - initialCount);
  const verifiedCount = questions.filter((q) => q.verificationStatus === 'Verified').length;
  const pendingCount = questions.filter(
    (q) => q.verificationStatus === 'Pending Scholarly Review'
  ).length;
  const remainingToMinTarget = Math.max(0, BOOK_METADATA.totalTargetMin - verifiedCount);

  const categoryBreakdown = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const catRecords = questions.filter((q) => q.mainCategoryId === cat.id);
      const verified = catRecords.filter((q) => q.verificationStatus === 'Verified').length;
      const pending = catRecords.filter(
        (q) => q.verificationStatus === 'Pending Scholarly Review'
      ).length;
      const remaining = Math.max(0, cat.targetCount - verified);
      return {
        ...cat,
        total: catRecords.length,
        verified,
        pending,
        remaining,
      };
    });
  }, [questions]);

  const batchSummary = useMemo(() => {
    const map = new Map<number, { total: number; verified: number; pending: number }>();
    for (const q of questions) {
      const entry = map.get(q.batchNumber) || { total: 0, verified: 0, pending: 0 };
      entry.total += 1;
      if (q.verificationStatus === 'Verified') entry.verified += 1;
      if (q.verificationStatus === 'Pending Scholarly Review') entry.pending += 1;
      map.set(q.batchNumber, entry);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [questions]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-5 border-b border-[#E4DFD3]">
        <div className="text-xs text-[#78716C] font-ui">
          تحقیقی پیش رفت کی رپورٹ · بیچ وار ڈیٹابیس مانیٹرنگ
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1917] font-urdu mt-1">
          ترقیاتی پیش رفت، زمرہ وار اعداد و شمار اور تکرار کا ریکارڈ
        </h1>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-[#E4DFD3] rounded-xl p-5">
          <div className="text-xs text-[#78716C] font-ui">کل محفوظ سوالات</div>
          <div className="text-2xl font-bold text-[#1C1917] mt-1 tabular-nums font-mono-tabular">
            {totalCount}
          </div>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-xl p-5">
          <div className="text-xs text-[#78716C] font-ui">نئے شامل شدہ سوالات</div>
          <div className="text-2xl font-bold text-[#14532D] mt-1 tabular-nums font-mono-tabular">
            {newlyAddedCount}
          </div>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-xl p-5">
          <div className="text-xs text-[#78716C] font-ui">مصدقہ (شائع شدہ)</div>
          <div className="text-2xl font-bold text-[#14532D] mt-1 tabular-nums font-mono-tabular">
            {verifiedCount}
          </div>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-xl p-5">
          <div className="text-xs text-[#78716C] font-ui">زیرِ نظر ثانی</div>
          <div className="text-2xl font-bold text-[#B45309] mt-1 tabular-nums font-mono-tabular">
            {pendingCount}
          </div>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-xl p-5">
          <div className="text-xs text-[#78716C] font-ui">مسترد متکرر سوالات</div>
          <div className="text-2xl font-bold text-[#991B1B] mt-1 tabular-nums font-mono-tabular">
            {rejectedLogs.length}
          </div>
        </div>
        <div className="bg-white border border-[#E4DFD3] rounded-xl p-5">
          <div className="text-xs text-[#78716C] font-ui">3,000 ہدف میں باقی</div>
          <div className="text-2xl font-bold text-[#44403C] mt-1 tabular-nums font-mono-tabular">
            {remainingToMinTarget}
          </div>
        </div>
      </div>

      {/* Category-Wise Totals Table */}
      <section className="bg-white border border-[#E4DFD3] rounded-xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
          <h2 className="text-xl font-bold text-[#1C1917] font-urdu">
            تمام 16 بنیادی زمروں کی تفصیلی رپورٹ
          </h2>
          <span className="text-xs text-[#78716C] font-ui tabular-nums">
            مجموعی توسیعی ہدف: 3,000 – 5,000 مصدقہ سوالات
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E4DFD3] text-xs text-[#78716C] font-ui">
                <th className="py-3 px-3 font-semibold">#</th>
                <th className="py-3 px-3 font-semibold">بنیادی زمرہ</th>
                <th className="py-3 px-3 font-semibold">مصدقہ سوالات</th>
                <th className="py-3 px-3 font-semibold">زیرِ نظر ثانی</th>
                <th className="py-3 px-3 font-semibold">ہدف</th>
                <th className="py-3 px-3 font-semibold">باقی ہدف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] font-ui">
              {categoryBreakdown.map((row) => (
                <tr key={row.id} className="hover:bg-[#FBF9F5]">
                  <td className="py-3 px-3 tabular-nums text-[#78716C]">{row.id}</td>
                  <td className="py-3 px-3 font-semibold text-[#1C1917]">{row.title}</td>
                  <td className="py-3 px-3 tabular-nums font-mono-tabular text-[#14532D] font-semibold">
                    {row.verified}
                  </td>
                  <td className="py-3 px-3 tabular-nums font-mono-tabular text-[#B45309]">
                    {row.pending}
                  </td>
                  <td className="py-3 px-3 tabular-nums font-mono-tabular text-[#57534E]">
                    {row.targetCount}
                  </td>
                  <td className="py-3 px-3 tabular-nums font-mono-tabular text-[#57534E]">
                    {row.remaining}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Batch Breakdown & Duplicate Prevention Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E4DFD3] rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-[#1C1917] pb-3 border-b border-[#EFECE4] font-urdu">
            بیچ وار (Batch-wise) ریکارڈ
          </h3>
          <div className="divide-y divide-[#EFECE4] text-sm font-ui">
            {batchSummary.map(([batchNum, stats]) => (
              <div key={batchNum} className="py-3 flex items-center justify-between">
                <span className="font-semibold text-[#1C1917] tabular-nums">
                  بیچ نمبر {batchNum}
                </span>
                <span className="text-[#57534E] tabular-nums">
                  کل: {stats.total} · مصدقہ: {stats.verified} · زیرِ نظر ثانی: {stats.pending}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#E4DFD3] rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-[#1C1917] pb-3 border-b border-[#EFECE4] font-urdu">
            تکرار سے بچاؤ کا ریکارڈ (Duplicate Prevention Log)
          </h3>
          {rejectedLogs.length === 0 ? (
            <p className="text-sm text-[#57534E] font-urdu-tight">
              ابھی تک کوئی متکرر سوال مسترد نہیں ہوا۔ جب کوئی نیا یا درآمد شدہ سوال موجودہ سوال سے مشابہ ہوگا تو یہاں محفوظ ہو جائے گا۔
            </p>
          ) : (
            <div className="divide-y divide-[#EFECE4] max-h-72 overflow-y-auto text-sm font-ui">
              {rejectedLogs.map((log) => (
                <div key={log.id} className="py-3 space-y-1">
                  <div className="text-xs text-[#991B1B] font-semibold tabular-nums">
                    مسترد ({Math.round(log.similarityScore * 100)}% مشابہت) · مطابقت:{' '}
                    {log.matchedQuestionId}
                  </div>
                  <div className="text-[#1C1917]">{log.attemptedQuestion}</div>
                  <div className="text-xs text-[#78716C]">{log.reason}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Authentic Sources Summary */}
      <section className="bg-white border border-[#E4DFD3] rounded-xl p-6 sm:p-8 space-y-4">
        <h3 className="text-lg font-bold text-[#1C1917] pb-3 border-b border-[#EFECE4] font-urdu">
          مستند مراجع اور فقہی مصادر
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm font-ui">
          {AUTHENTIC_SOURCES.map((src) => (
            <div key={src.id} className="p-4 rounded-lg bg-[#FBF9F5] border border-[#EFECE4]">
              <div className="font-bold text-[#14532D]">{src.title}</div>
              <div className="text-xs text-[#78716C] mt-1">{src.author}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
