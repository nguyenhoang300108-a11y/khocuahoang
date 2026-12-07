import { useEffect, useState } from 'react';
import { Activity, BookOpen, Plus, Search } from 'lucide-react';
import { SAMPLE_CLINICAL_CASES, type SampleClinicalCase } from '../data/sampleCases';
import type { DrugSuggestion } from '../types/pharmacology';

interface MedicationInputPanelProps {
  drugsInput: string;
  onDrugsInputChange: (value: string) => void;
  patientContext: string;
  onPatientContextChange: (value: string) => void;
  parsedDrugs: string[];
  isLoading: boolean;
  onAnalyze: () => void;
  onSelectSample: (sample: SampleClinicalCase) => void;
}

export function MedicationInputPanel({
  drugsInput,
  onDrugsInputChange,
  patientContext,
  onPatientContextChange,
  parsedDrugs,
  isLoading,
  onAnalyze,
  onSelectSample,
}: MedicationInputPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<DrugSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/drugs/suggest?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { suggestions?: DrugSuggestion[] };
          setSuggestions(data.suggestions ?? []);
        }
      } catch {
        // Ignore aborted requests
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleInsertSuggestedDrug = (drugName: string) => {
    const current = drugsInput.trim();
    const separator = current.length === 0 ? '' : current.includes('\n') ? '\n' : ', ';
    onDrugsInputChange(`${current}${separator}${drugName}`);
    setSearchQuery('');
    setSuggestions([]);
  };

  return (
    <aside
      id="tra-cuu"
      className="w-full lg:w-[410px] shrink-0 space-y-6"
      aria-label="Nhập danh sách thuốc và ca lâm sàng"
    >
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Đơn thuốc bệnh nhân đang dùng
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Nhập tên hoạt chất hoặc biệt dược, phân tách bằng dấu phẩy hoặc xuống dòng.
          </p>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="drug-list-input"
                className="text-xs font-semibold text-slate-700"
              >
                Danh sách thuốc
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {parsedDrugs.length} thuốc được nhận diện
              </span>
            </div>

            <textarea
              id="drug-list-input"
              rows={5}
              value={drugsInput}
              onChange={(e) => onDrugsInputChange(e.target.value)}
              placeholder={'Ví dụ:\nWarfarin 5mg\nAspirin 81mg\nOmeprazole 20mg\nClopidogrel 75mg'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 transition-colors"
            />
          </div>

          <div className="relative">
            <label
              htmlFor="rxnorm-quick-search"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Tìm &amp; thêm nhanh hoạt chất từ NIH RxNorm
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="rxnorm-quick-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Gõ tên thuốc tiếng Anh (vd: atorvastatin, metformin)..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
            </div>

            {(isSearching || suggestions.length > 0) && (
              <div className="mt-1.5 rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                {isSearching && suggestions.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-500">
                    Đang tra cứu trên RxNorm...
                  </div>
                ) : (
                  suggestions.map((item) => (
                    <button
                      key={`${item.name}-${item.rxcui ?? 'na'}`}
                      type="button"
                      onClick={() => handleInsertSuggestedDrug(item.name)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-50 transition-colors"
                    >
                      <span className="truncate font-medium text-slate-800">
                        {item.name}
                      </span>
                      <span className="flex items-center gap-1 text-blue-700 font-medium whitespace-nowrap shrink-0">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Thêm
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="patient-context-input"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Thông tin bệnh nhân bổ sung (tùy chọn)
            </label>
            <input
              id="patient-context-input"
              type="text"
              value={patientContext}
              onChange={(e) => onPatientContextChange(e.target.value)}
              placeholder="Vd: Nam 68 tuổi, eGFR 42 mL/phút, tiền sử xuất huyết tiêu hóa"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <button
            type="button"
            onClick={onAnalyze}
            disabled={isLoading || parsedDrugs.length < 2}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 active:bg-blue-900 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap"
          >
            <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isLoading ? 'Đang phân tích tương tác...' : 'Phân tích'}</span>
          </button>

          {parsedDrugs.length === 1 && (
            <p className="text-xs text-amber-700">
              Cần nhập ít nhất 2 loại thuốc để kiểm tra tương tác thuốc - thuốc.
            </p>
          )}
        </div>
      </section>

      <section
        id="ca-lam-sang"
        className="rounded-xl border border-slate-200 bg-white"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5">
          <BookOpen className="h-4 w-4 text-slate-600 shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900">
            Ca lâm sàng mẫu cho sinh viên Dược
          </h3>
        </div>

        <div className="divide-y divide-slate-200">
          {SAMPLE_CLINICAL_CASES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample)}
              className="block w-full px-5 py-3.5 text-left hover:bg-slate-50/90 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-slate-900">
                  {sample.title}
                </span>
                <span className="text-xs text-blue-700 font-medium whitespace-nowrap shrink-0">
                  Nạp đơn
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 line-clamp-1">
                {sample.specialty} · {sample.drugsText.replace(/\n/g, ', ')}
              </p>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {sample.learningFocus}
              </p>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}
