import { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { InteractionResultsPanel } from './components/InteractionResultsPanel';
import { MedicationInputPanel } from './components/MedicationInputPanel';
import { TopBar } from './components/TopBar';
import type { SampleClinicalCase } from './data/sampleCases';
import type { InteractionAnalysisResponse } from './types/pharmacology';

export function parseDrugsInput(input: string): string[] {
  const tokens = input
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    const key = token.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(token);
    }
  }
  return unique;
}

export default function App() {
  const [drugsInput, setDrugsInput] = useState<string>('');
  const [patientContext, setPatientContext] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InteractionAnalysisResponse | null>(null);
  const [headerImgError, setHeaderImgError] = useState<boolean>(false);

  const parsedDrugs = useMemo(() => parseDrugsInput(drugsInput), [drugsInput]);

  const handleAnalyze = async () => {
    if (parsedDrugs.length < 2 || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          drugs: parsedDrugs,
          patientContext: patientContext.trim() || null,
        }),
      });

      const data = (await response.json()) as InteractionAnalysisResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error || 'Không thể phân tích tương tác thuốc vào lúc này.'
        );
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi kết nối khi phân tích đơn thuốc.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSample = (sample: SampleClinicalCase) => {
    setDrugsInput(sample.drugsText);
    setPatientContext(sample.patientContext);
    setError(null);
  };

  const handleReset = () => {
    setDrugsInput('');
    setPatientContext('');
    setResult(null);
    setError(null);
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar onReset={handleReset} hasResult={result !== null} />

      <div className="border-b border-slate-200 bg-slate-50/80">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2 text-xs text-slate-600 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-semibold text-slate-900">Nguyễn Hoàng</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Mã số:{' '}
              <span className="font-mono font-medium tabular-nums text-slate-900">
                26240001
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-slate-500">
              Trợ lý Tra cứu &amp; Cảnh báo Tương tác Thuốc
            </span>
            <div className="h-11 w-11 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shrink-0">
              {!headerImgError ? (
                <img
                  src="/assets/aistudio/20261117_090330_3751060f.jpg"
                  alt="Mô hình giải phẫu y khoa"
                  referrerPolicy="no-referrer"
                  onError={() => setHeaderImgError(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-slate-500">
                  Y khoa
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        role="note"
        aria-label="Cảnh báo sử dụng"
        className="border-b border-amber-200 bg-amber-50/90"
      >
        <div className="mx-auto flex max-w-[1440px] items-start gap-2.5 px-4 py-2.5 text-xs leading-relaxed text-amber-950 sm:items-center sm:px-6 lg:px-8">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 text-amber-700 shrink-0 sm:mt-0"
            aria-hidden="true"
          />
          <p>
            <span className="font-semibold">Cảnh báo: </span>
            đây chỉ là trợ lí để tham khảo, không đảm bảo 100%. Khuyến cáo nên tới các trung tâm y tế để giữ an toàn
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex flex-col items-start gap-6 lg:flex-row lg:gap-8">
          <MedicationInputPanel
            drugsInput={drugsInput}
            onDrugsInputChange={setDrugsInput}
            patientContext={patientContext}
            onPatientContextChange={setPatientContext}
            parsedDrugs={parsedDrugs}
            isLoading={isLoading}
            onAnalyze={handleAnalyze}
            onSelectSample={handleSelectSample}
          />

          <InteractionResultsPanel
            result={result}
            isLoading={isLoading}
            error={error}
            parsedDrugs={parsedDrugs}
            patientContext={patientContext}
            onRetry={handleAnalyze}
          />
        </div>
      </div>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>
            Dược Lâm Sàng — Trợ lý học tập và tra cứu tương tác thuốc dành cho sinh viên Dược
          </span>
          <span>
            Đối chiếu dữ liệu: NIH NLM RxNorm · OpenFDA Drug Labeling · DailyMed SPL
          </span>
        </div>
      </footer>
    </div>
  );
}
