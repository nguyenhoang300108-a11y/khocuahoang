import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Info,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { DATABASE_SOURCES, MECHANISM_PRIMER } from '../data/sampleCases';
import type {
  FollowUpAnswerResponse,
  InteractionAnalysisResponse,
  InteractionSeverity,
} from '../types/pharmacology';

interface InteractionResultsPanelProps {
  result: InteractionAnalysisResponse | null;
  isLoading: boolean;
  error: string | null;
  parsedDrugs: string[];
  patientContext: string;
  onRetry: () => void;
}

const DEFAULT_DISCLAIMER =
  'Lưu ý: Thông tin chỉ mang tính chất tham khảo học thuật, không thay thế tư vấn của bác sĩ hoặc dược sĩ.';

function SeverityIndicator({ severity }: { severity: InteractionSeverity }) {
  if (severity === 'Nghiêm trọng') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 whitespace-nowrap shrink-0">
        <ShieldAlert className="h-3.5 w-3.5 text-rose-700 shrink-0" aria-hidden="true" />
        <span>Nghiêm trọng</span>
      </span>
    );
  }
  if (severity === 'Trung bình') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" aria-hidden="true" />
        <span>Trung bình</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 whitespace-nowrap shrink-0">
      <Info className="h-3.5 w-3.5 text-sky-700 shrink-0" aria-hidden="true" />
      <span>Nhẹ</span>
    </span>
  );
}

function MedicalDisclaimerBlock({ text }: { text: string }) {
  return (
    <section
      id="mien-tru"
      aria-label="Cảnh báo miễn trừ trách nhiệm y khoa"
      className="rounded-xl border border-slate-300 bg-slate-100/90 px-5 py-4"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 text-slate-700 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="text-xs font-bold tracking-wide text-slate-900">
            Cảnh báo miễn trừ trách nhiệm y khoa
          </h3>
          <p className="text-xs leading-relaxed text-slate-700">{text}</p>
        </div>
      </div>
    </section>
  );
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedClinicalMarkdown({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: Array<
    | { type: 'table'; headers: string[]; rows: string[][] }
    | { type: 'list'; items: string[] }
    | { type: 'paragraph'; text: string }
  > = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    // Markdown table block
    if (
      line.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|/.test(lines[i + 1].trim())
    ) {
      const parseCells = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseCells(line);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseCells(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Bullet list block
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    blocks.push({ type: 'paragraph', text: line });
    i += 1;
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-800">
      {blocks.map((block, idx) => {
        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
            >
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th key={hIdx} scope="col" className="px-3 py-2 font-semibold">
                        {renderInlineBold(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 align-top text-slate-800">
                          {renderInlineBold(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'list') {
          return (
            <ul key={idx} className="space-y-1.5 pl-1">
              {block.items.map((item, lIdx) => (
                <li key={lIdx} className="flex items-start gap-2">
                  <span className="font-mono text-slate-400" aria-hidden="true">
                    •
                  </span>
                  <span>{renderInlineBold(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        return <p key={idx}>{renderInlineBold(block.text)}</p>;
      })}
    </div>
  );
}

export function InteractionResultsPanel({
  result,
  isLoading,
  error,
  parsedDrugs,
  patientContext,
  onRetry,
}: InteractionResultsPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<'Tất cả' | InteractionSeverity>('Tất cả');
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const [followUpAnswer, setFollowUpAnswer] = useState<FollowUpAnswerResponse | null>(null);

  const handleFollowUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = followUpQuestion.trim();
    if (!q || !result || followUpLoading) return;

    setFollowUpLoading(true);
    setFollowUpError(null);
    try {
      const res = await fetch('/api/ask-pharmacist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          drugs: parsedDrugs,
          patientContext: patientContext || null,
          analysisSummary: result.overallSummary,
        }),
      });
      const data = (await res.json()) as FollowUpAnswerResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Không thể gửi câu hỏi tới Trợ lý Dược sĩ.');
      }
      setFollowUpAnswer(data);
    } catch (err) {
      setFollowUpError(
        err instanceof Error ? err.message : 'Đã xảy ra lỗi khi gửi câu hỏi.'
      );
    } finally {
      setFollowUpLoading(false);
    }
  };

  if (isLoading) {
    return (
      <main className="flex-1 min-w-0 space-y-6" aria-live="polite" aria-busy="true">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-slate-900">
            Đang đối chiếu cơ sở dữ liệu dược lý &amp; phân tích tương tác thuốc...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Hệ thống đang chuẩn hóa hoạt chất qua NIH RxNorm, truy xuất nhãn thuốc OpenFDA SPL và đánh giá cơ chế lâm sàng.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-lg border border-slate-200 bg-slate-100"
              />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {[1, 2].map((card) => (
            <div
              key={card}
              className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex-1 min-w-0 space-y-6">
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/70 p-6"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-rose-700 shrink-0" aria-hidden="true" />
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-rose-900">
                  Không thể hoàn tất phân tích tương tác thuốc
                </h2>
                <p className="mt-1 text-sm text-rose-800">{error}</p>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-50 transition-colors whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Thử phân tích lại</span>
              </button>
            </div>
          </div>
        </div>

        <MedicalDisclaimerBlock text={DEFAULT_DISCLAIMER} />
      </main>
    );
  }

  if (!result) {
    return (
      <main className="flex-1 min-w-0 space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-wide text-blue-700">
            Công cụ thực hành Dược lâm sàng
          </p>
          <h1 className="mt-2 max-w-2xl text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
            Trợ lý Tra cứu &amp; Cảnh báo Tương tác Thuốc
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Nhập danh sách các thuốc bệnh nhân đang sử dụng ở cột bên trái hoặc chọn một ca lâm sàng mẫu, sau đó nhấn{' '}
            <span className="font-semibold text-slate-900">Phân tích</span>. Hệ thống đối chiếu hoạt chất với các cơ sở dữ liệu dược lý chuẩn hóa, phát hiện cặp tương tác tiềm ẩn, phân loại mức độ nghiêm trọng và giải thích cơ chế dược động học / dược lực học.
          </p>

          <div
            id="co-so-du-lieu"
            className="mt-8 border-t border-slate-200 pt-6"
          >
            <div className="mb-4 flex items-center gap-2">
              <Database className="h-4 w-4 text-slate-700 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Cơ sở dữ liệu dược lý &amp; nguồn tham chiếu tích hợp
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 md:grid-cols-2">
              {DATABASE_SOURCES.map((source) => (
                <div key={source.name} className="bg-white p-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {source.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {source.scope}
                  </p>
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    {source.authority}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">
              Khung phân loại cơ chế tương tác trọng tâm
            </h2>
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {MECHANISM_PRIMER.map((item) => (
                <div key={item.pathway} className="px-4 py-3.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs">
                    <span className="font-semibold text-slate-900">{item.pathway}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono text-slate-500">{item.type}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <MedicalDisclaimerBlock text={DEFAULT_DISCLAIMER} />
      </main>
    );
  }

  const severeCount = result.interactions.filter((i) => i.severity === 'Nghiêm trọng').length;
  const moderateCount = result.interactions.filter((i) => i.severity === 'Trung bình').length;
  const mildCount = result.interactions.filter((i) => i.severity === 'Nhẹ').length;
  const fdaMatchedCount = result.drugRecords.filter((d) => d.openFdaMatched).length;

  const filteredInteractions =
    severityFilter === 'Tất cả'
      ? result.interactions
      : result.interactions.filter((item) => item.severity === severityFilter);

  return (
    <main className="flex-1 min-w-0 space-y-6">
      {/* 1. Summary Metrics & Clinical Overview */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-2 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Thuốc phân tích</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {result.normalizedDrugs.length}
              <span className="ml-1.5 text-xs font-sans font-normal text-slate-500">
                hoạt chất
              </span>
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Tương tác phát hiện</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {result.interactions.length}
              <span className="ml-1.5 text-xs font-sans font-normal text-slate-500">
                cặp
              </span>
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Mức Nghiêm trọng</p>
            <p
              className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                severeCount > 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {severeCount}
              <span className="ml-1.5 text-xs font-sans font-normal text-slate-500">
                cảnh báo đỏ
              </span>
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Khớp nhãn OpenFDA</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {fdaMatchedCount}/{result.drugRecords.length}
              <span className="ml-1.5 text-xs font-sans font-normal text-slate-500">
                hồ sơ SPL
              </span>
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Nhận định tổng quan của Dược sĩ lâm sàng
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {new Date(result.analyzedAt).toLocaleString('vi-VN')}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            {result.overallSummary}
          </p>

          {result.patientContext && (
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Bối cảnh bệnh nhân:</span>{' '}
              {result.patientContext}
            </p>
          )}

          {result.summaryBullets && result.summaryBullets.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-800">
                Điểm nhấn lâm sàng &amp; lưu ý dùng thuốc:
              </p>
              <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
                {result.summaryBullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-slate-400" aria-hidden="true">
                      •
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.monitoringPlan.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-800">
                Thông số lâm sàng &amp; cận lâm sàng ưu tiên theo dõi:
              </p>
              <ul className="mt-1.5 grid grid-cols-1 gap-1.5 text-xs text-slate-700 sm:grid-cols-2">
                {result.monitoringPlan.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-slate-400" aria-hidden="true">
                      •
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* 1b. Summary Interaction Table */}
      {result.interactions.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Bảng tóm tắt tương tác thuốc &amp; thời điểm uống thuốc đề xuất
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Cặp thuốc
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Mức độ
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Cơ chế ngắn gọn
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Thời điểm uống &amp; xử trí
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {result.interactions.map((item) => (
                  <tr key={`summary-${item.id}`} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 align-top font-semibold text-slate-900 whitespace-nowrap">
                      {item.drugA} × {item.drugB}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <SeverityIndicator severity={item.severity} />
                    </td>
                    <td className="px-4 py-3 align-top leading-relaxed text-slate-700 min-w-[220px]">
                      {item.mechanismSummary}
                    </td>
                    <td className="px-4 py-3 align-top leading-relaxed text-slate-800 min-w-[200px]">
                      {item.timingRecommendation && (
                        <div className="font-medium text-blue-800">
                          {item.timingRecommendation}
                        </div>
                      )}
                      <div className="mt-0.5 text-slate-600">{item.management}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 2. Severity Filter Tabs & Interaction List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Chi tiết các cặp tương tác thuốc tiềm ẩn
          </h2>

          <div
            role="tablist"
            aria-label="Lọc theo mức độ nghiêm trọng"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/75 p-1"
          >
            {(
              [
                { label: 'Tất cả', count: result.interactions.length },
                { label: 'Nghiêm trọng', count: severeCount },
                { label: 'Trung bình', count: moderateCount },
                { label: 'Nhẹ', count: mildCount },
              ] as const
            ).map((tab) => {
              const isActive = severityFilter === tab.label;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSeverityFilter(tab.label)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}{' '}
                  <span className="font-mono tabular-nums text-slate-500">
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredInteractions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center">
            <CheckCircle2
              className="mx-auto h-7 w-7 text-emerald-600"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {result.interactions.length === 0
                ? 'Không phát hiện tương tác thuốc có ý nghĩa lâm sàng'
                : `Không có cặp tương tác nào ở mức "${severityFilter}"`}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {result.interactions.length === 0
                ? 'Vẫn cần theo dõi đáp ứng điều trị, chức năng gan thận và các thuốc OTC bệnh nhân tự mua thêm.'
                : 'Chọn mục "Tất cả" để xem các mức độ tương tác khác trong đơn thuốc.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredInteractions.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/60 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <SeverityIndicator severity={item.severity} />
                    <h3 className="text-base font-bold text-slate-900">
                      {item.drugA} <span className="text-slate-400">×</span> {item.drugB}
                    </h3>
                  </div>

                  <span className="text-xs font-medium text-slate-600">
                    {item.mechanismCategory}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 px-5">
                  <div className="py-3.5 grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:gap-4">
                    <dt className="text-xs font-semibold text-slate-700 sm:col-span-3">
                      Cơ chế tương tác
                    </dt>
                    <dd className="text-sm leading-relaxed text-slate-800 sm:col-span-9">
                      {item.mechanismSummary}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:gap-4">
                    <dt className="text-xs font-semibold text-slate-700 sm:col-span-3">
                      Hậu quả lâm sàng
                    </dt>
                    <dd className="text-sm leading-relaxed text-slate-800 sm:col-span-9">
                      {item.clinicalEffects}
                    </dd>
                  </div>

                  {item.timingRecommendation && (
                    <div className="py-3.5 grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:gap-4">
                      <dt className="text-xs font-semibold text-slate-700 sm:col-span-3">
                        Thời điểm uống thuốc
                      </dt>
                      <dd className="text-sm leading-relaxed text-slate-800 sm:col-span-9">
                        {item.timingRecommendation}
                      </dd>
                    </div>
                  )}

                  <div className="py-3.5 grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:gap-4">
                    <dt className="text-xs font-semibold text-blue-800 sm:col-span-3">
                      Khuyến nghị xử trí
                    </dt>
                    <dd className="text-sm leading-relaxed font-medium text-slate-900 sm:col-span-9">
                      {item.management}
                    </dd>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-200 bg-slate-50/40 px-5 py-2.5 text-xs text-slate-500">
                  <span>{item.evidenceLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span>Nguồn: {item.databaseSource}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Normalized Drug Profile Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Hồ sơ chuẩn hóa hoạt chất &amp; dược động học từng thuốc
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Thuốc trong đơn
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Mã RxCUI / ATC
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Nhóm dược lý &amp; Enzyme / Đích
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Nhãn FDA / DailyMed
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {result.normalizedDrugs.map((drug, idx) => (
                <tr key={`${drug.inputName}-${idx}`} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 align-top">
                    <div className="font-semibold text-slate-900">
                      {drug.genericName}
                    </div>
                    <div className="mt-0.5 text-slate-500">
                      Nhập: {drug.inputName}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    <div>{drug.rxcui ? `RxCUI ${drug.rxcui}` : '—'}</div>
                    <div className="mt-0.5 text-slate-500">
                      {drug.atcCode ? `ATC ${drug.atcCode}` : 'ATC —'}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-slate-800">
                      {drug.pharmacologicClassVi}
                    </div>
                    <div className="mt-0.5 font-mono text-slate-600">
                      {drug.keyEnzymesOrTargets}
                    </div>
                    <div className="mt-1 text-slate-600 leading-relaxed">
                      {drug.clinicalNoteVi}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    {drug.dailyMedUrl ? (
                      <a
                        href={drug.dailyMedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                      >
                        <span>DailyMed SPL</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-slate-400">Tham chiếu y văn</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Follow-up Clinical Pharmacist Question */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5">
          <MessageSquare className="h-4 w-4 text-slate-700 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Hỏi đáp chuyên sâu với Dược sĩ lâm sàng về đơn thuốc này
          </h2>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleFollowUpSubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor="pharmacist-followup-input" className="sr-only">
              Đặt câu hỏi chuyên môn cho Dược sĩ lâm sàng
            </label>
            <input
              id="pharmacist-followup-input"
              type="text"
              value={followUpQuestion}
              onChange={(e) => setFollowUpQuestion(e.target.value)}
              placeholder="Vd: Có thể thay Omeprazole bằng PPI nào để tránh tương tác với Clopidogrel?"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
            <button
              type="submit"
              disabled={followUpLoading || followUpQuestion.trim().length < 3}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{followUpLoading ? 'Đang giải đáp...' : 'Hỏi Dược sĩ'}</span>
            </button>
          </form>

          {followUpError && (
            <p className="text-xs text-rose-700">{followUpError}</p>
          )}

          {followUpAnswer && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <FormattedClinicalMarkdown content={followUpAnswer.answer} />
              {followUpAnswer.references.length > 0 && (
                <div className="border-t border-slate-200 pt-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Nguồn trích dẫn: </span>
                  {followUpAnswer.references.map((ref, idx) => (
                    <span key={ref.url}>
                      {idx > 0 && <span aria-hidden="true"> · </span>}
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        {ref.title}
                      </a>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 5. Grounding & Database Citations */}
      {result.references.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Nguồn cơ sở dữ liệu dược lý đã đối chiếu
            </h2>
          </div>
          <ul className="divide-y divide-slate-100 px-5">
            {result.references.map((ref) => (
              <li
                key={ref.url}
                className="flex items-center justify-between gap-4 py-2.5 text-xs"
              >
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-blue-700 hover:underline truncate"
                >
                  <span className="truncate">{ref.title}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
                <span className="text-slate-500 whitespace-nowrap shrink-0">
                  {ref.sourceType}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 6. Mandatory Medical Disclaimer at the End of Results */}
      <MedicalDisclaimerBlock text={result.medicalDisclaimer || DEFAULT_DISCLAIMER} />
    </main>
  );
}
