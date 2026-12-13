import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DrugDatabaseRecord,
  DrugSuggestion,
  FollowUpAnswerResponse,
  GroundingReference,
  InteractionAnalysisResponse,
} from '../src/types/pharmacology.ts';

const MANDATORY_MEDICAL_DISCLAIMER =
  'Lưu ý: Thông tin chỉ mang tính chất tham khảo học thuật, không thay thế tư vấn của bác sĩ hoặc dược sĩ.';

const CLINICAL_SYSTEM_INSTRUCTION =
  'Bạn là một Dược sĩ lâm sàng giàu kinh nghiệm tại Việt Nam. Nhiệm vụ của bạn là phân tích tương tác thuốc, phân loại rõ 3 mức độ (Nhẹ, Trung bình, Nghiêm trọng), giải thích cơ chế ngắn gọn bằng tiếng Việt dễ hiểu, đề xuất thời điểm uống thuốc hợp lý nếu có tương tác hấp thu. Nếu người dùng hỏi nội dung không liên quan đến y dược, hãy lịch sự từ chối. Luôn kết thúc bằng dòng cảnh báo: Lưu ý: Thông tin chỉ mang tính chất tham khảo học thuật, không thay thế tư vấn của bác sĩ hoặc dược sĩ.';

const INN_TO_USAN_MAP: Record<string, string> = {
  paracetamol: 'acetaminophen',
  salbutamol: 'albuterol',
  adrenaline: 'epinephrine',
  noradrenaline: 'norepinephrine',
  frusemide: 'furosemide',
  lignocaine: 'lidocaine',
  glibenclamide: 'glyburide',
  pethidine: 'meperidine',
  rifampicin: 'rifampin',
  cyclosporin: 'cyclosporine',
  ciclosporin: 'cyclosporine',
  cefuroxim: 'cefuroxime',
  cefixim: 'cefixime',
  amoxicilin: 'amoxicillin',
  azithromycin: 'azithromycin',
  clarithromycin: 'clarithromycin',
  omeprazol: 'omeprazole',
  esomeprazol: 'esomeprazole',
  pantoprazol: 'pantoprazole',
  simvastatin: 'simvastatin',
  atorvastatin: 'atorvastatin',
  rosuvastatin: 'rosuvastatin',
  metformin: 'metformin',
  aspirin: 'aspirin',
  warfarin: 'warfarin',
  clopidogrel: 'clopidogrel',
  amlodipin: 'amlodipine',
  losartan: 'losartan',
  enalapril: 'enalapril',
  lisinopril: 'lisinopril',
  spironolacton: 'spironolactone',
  digoxin: 'digoxin',
  amiodaron: 'amiodarone',
  fluconazol: 'fluconazole',
  itraconazol: 'itraconazole',
  ketoconazol: 'ketoconazole',
  ciprofloxacin: 'ciprofloxacin',
  levofloxacin: 'levofloxacin',
  ibuprofen: 'ibuprofen',
  diclofenac: 'diclofenac',
  meloxicam: 'meloxicam',
  celecoxib: 'celecoxib',
  prednisolon: 'prednisolone',
  methylprednisolon: 'methylprednisolone',
  dexamethason: 'dexamethasone',
  sildenafil: 'sildenafil',
  isosorbid: 'isosorbide',
  nitroglycerin: 'nitroglycerin',
  carbamazepin: 'carbamazepine',
  phenytoin: 'phenytoin',
  valproat: 'valproic acid',
  fluoxetin: 'fluoxetine',
  sertralin: 'sertraline',
  tramadol: 'tramadol',
  lithium: 'lithium',
  theophyllin: 'theophylline',
  allopurinol: 'allopurinol',
  colchicin: 'colchicine',
  domperidon: 'domperidone',
};

function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : 'gemini-2.5-flash';
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trên máy chủ.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function cleanDrugQuery(raw: string): string {
  // Remove dosage like 500mg, 5 mg, 81 mg, 10ml, percentages, tablet descriptors
  const cleaned = raw
    .replace(/\b\d+(\.\d+)?\s*(mg|mcg|ug|g|ml|iu|ui|%)\b/gi, '')
    .replace(/\b(viên|ống|gói|lọ|chai|hộp|sáng|trưa|chiều|tối|ngày|lần)\b/gi, '')
    .replace(/[()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return raw.trim();
  const lower = cleaned.toLowerCase();
  if (INN_TO_USAN_MAP[lower]) {
    return INN_TO_USAN_MAP[lower];
  }
  return cleaned;
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  return fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Accept: 'application/json',
    },
  });
}

async function lookupRxNorm(queryName: string): Promise<{
  rxcui: string | null;
  rxnormName: string | null;
  pharmacologicClass: string | null;
  atcCode: string | null;
}> {
  try {
    const encoded = encodeURIComponent(queryName);
    const exactRes = await fetchWithTimeout(
      `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encoded}&search=2`
    );

    let rxcui: string | null = null;
    let rxnormName: string | null = null;

    if (exactRes.ok) {
      const exactData = (await exactRes.json()) as {
        idGroup?: { rxnormId?: string[]; name?: string };
      };
      rxcui = exactData.idGroup?.rxnormId?.[0] ?? null;
      rxnormName = exactData.idGroup?.name ?? null;
    }

    if (!rxcui) {
      const approxRes = await fetchWithTimeout(
        `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encoded}&maxEntries=1`
      );
      if (approxRes.ok) {
        const approxData = (await approxRes.json()) as {
          approximateGroup?: {
            candidate?: Array<{ rxcui?: string; name?: string }>;
          };
        };
        const candidate = approxData.approximateGroup?.candidate?.[0];
        if (candidate?.rxcui) {
          rxcui = candidate.rxcui;
          rxnormName = candidate.name ?? null;
        }
      }
    }

    if (!rxcui) {
      return { rxcui: null, rxnormName: null, pharmacologicClass: null, atcCode: null };
    }

    let pharmacologicClass: string | null = null;
    let atcCode: string | null = null;

    const [propRes, classRes] = await Promise.allSettled([
      fetchWithTimeout(`https://rxnav.nlm.nih.gov/REST/rxcui/${rxcui}/properties.json`),
      fetchWithTimeout(`https://rxnav.nlm.nih.gov/REST/rxclass/class/byRxcui.json?rxcui=${rxcui}`),
    ]);

    if (propRes.status === 'fulfilled' && propRes.value.ok) {
      const propData = (await propRes.value.json()) as {
        properties?: { name?: string };
      };
      if (propData.properties?.name) {
        rxnormName = propData.properties.name;
      }
    }

    if (classRes.status === 'fulfilled' && classRes.value.ok) {
      const classData = (await classRes.value.json()) as {
        rxclassDrugInfoList?: {
          rxclassDrugInfo?: Array<{
            rxclassMinConceptItem?: {
              classId?: string;
              className?: string;
              classType?: string;
            };
          }>;
        };
      };
      const items = classData.rxclassDrugInfoList?.rxclassDrugInfo ?? [];
      const epc = items.find((i) => i.rxclassMinConceptItem?.classType === 'EPC');
      const moa = items.find((i) => i.rxclassMinConceptItem?.classType === 'MOA');
      const atc = items.find((i) => i.rxclassMinConceptItem?.classType === 'ATC1-4');

      pharmacologicClass =
        epc?.rxclassMinConceptItem?.className ??
        moa?.rxclassMinConceptItem?.className ??
        atc?.rxclassMinConceptItem?.className ??
        null;
      atcCode = atc?.rxclassMinConceptItem?.classId ?? null;
    }

    return { rxcui, rxnormName, pharmacologicClass, atcCode };
  } catch {
    return { rxcui: null, rxnormName: null, pharmacologicClass: null, atcCode: null };
  }
}

function extractRelevantInteractionSnippet(
  interactionTexts: string[] | undefined,
  otherDrugNames: string[]
): string | null {
  if (!interactionTexts || interactionTexts.length === 0) return null;
  const fullText = interactionTexts.join(' ').replace(/\s+/g, ' ').trim();
  if (!fullText) return null;

  // Try to locate sentences mentioning any of the other drugs in the regimen
  const sentences = fullText.split(/(?<=[.!?])\s+/);
  const matched = sentences.filter((s) =>
    otherDrugNames.some((other) => other.length >= 4 && s.toLowerCase().includes(other.toLowerCase()))
  );

  if (matched.length > 0) {
    return matched.slice(0, 4).join(' ').slice(0, 900);
  }
  return fullText.slice(0, 650);
}

async function lookupOpenFdaLabel(
  queryName: string,
  otherDrugNames: string[]
): Promise<{
  openFdaMatched: boolean;
  dailyMedUrl: string | null;
  openFdaUrl: string | null;
  boxedWarningExcerpt: string | null;
  interactionExcerpt: string | null;
  pharmClass: string | null;
  genericName: string | null;
}> {
  try {
    const safeTerm = queryName.replace(/["\\]/g, '').trim();
    const searchExpr = encodeURIComponent(
      `openfda.generic_name:"${safeTerm}"+openfda.brand_name:"${safeTerm}"+openfda.substance_name:"${safeTerm}"`
    );
    const url = `https://api.fda.gov/drug/label.json?search=${searchExpr}&limit=1`;
    const res = await fetchWithTimeout(url, 4500);
    if (!res.ok) {
      return {
        openFdaMatched: false,
        dailyMedUrl: null,
        openFdaUrl: null,
        boxedWarningExcerpt: null,
        interactionExcerpt: null,
        pharmClass: null,
        genericName: null,
      };
    }

    const data = (await res.json()) as {
      results?: Array<{
        set_id?: string;
        boxed_warning?: string[];
        drug_interactions?: string[];
        openfda?: {
          generic_name?: string[];
          pharm_class_epc?: string[];
        };
      }>;
    };

    const result = data.results?.[0];
    if (!result) {
      return {
        openFdaMatched: false,
        dailyMedUrl: null,
        openFdaUrl: null,
        boxedWarningExcerpt: null,
        interactionExcerpt: null,
        pharmClass: null,
        genericName: null,
      };
    }

    const setId = result.set_id ?? null;
    const dailyMedUrl = setId
      ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`
      : null;

    const boxedWarningExcerpt = result.boxed_warning?.[0]
      ? result.boxed_warning[0].replace(/\s+/g, ' ').trim().slice(0, 420)
      : null;

    const interactionExcerpt = extractRelevantInteractionSnippet(
      result.drug_interactions,
      otherDrugNames
    );

    return {
      openFdaMatched: true,
      dailyMedUrl,
      openFdaUrl: `https://api.fda.gov/drug/label.json?search=${searchExpr}&limit=1`,
      boxedWarningExcerpt,
      interactionExcerpt,
      pharmClass: result.openfda?.pharm_class_epc?.[0] ?? null,
      genericName: result.openfda?.generic_name?.[0] ?? null,
    };
  } catch {
    return {
      openFdaMatched: false,
      dailyMedUrl: null,
      openFdaUrl: null,
      boxedWarningExcerpt: null,
      interactionExcerpt: null,
      pharmClass: null,
      genericName: null,
    };
  }
}

export async function suggestDrugsFromRxNorm(query: string): Promise<DrugSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const normalizedQuery = cleanDrugQuery(trimmed);
  const suggestions: DrugSuggestion[] = [];
  const seen = new Set<string>();

  try {
    const [approxRes, spellRes] = await Promise.allSettled([
      fetchWithTimeout(
        `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(normalizedQuery)}&maxEntries=6`,
        3000
      ),
      fetchWithTimeout(
        `https://rxnav.nlm.nih.gov/REST/spellingsuggestions.json?name=${encodeURIComponent(normalizedQuery)}`,
        3000
      ),
    ]);

    if (approxRes.status === 'fulfilled' && approxRes.value.ok) {
      const data = (await approxRes.value.json()) as {
        approximateGroup?: {
          candidate?: Array<{ rxcui?: string; name?: string }>;
        };
      };
      for (const item of data.approximateGroup?.candidate ?? []) {
        if (item.name) {
          const key = item.name.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            suggestions.push({
              name: item.name,
              rxcui: item.rxcui,
              source: 'NIH RxNorm',
            });
          }
        }
      }
    }

    if (spellRes.status === 'fulfilled' && spellRes.value.ok) {
      const data = (await spellRes.value.json()) as {
        suggestionGroup?: {
          suggestionList?: { suggestion?: string[] };
        };
      };
      for (const name of data.suggestionGroup?.suggestionList?.suggestion ?? []) {
        const key = name.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          suggestions.push({
            name,
            source: 'NIH RxNorm',
          });
        }
      }
    }
  } catch {
    // Graceful fallback when external service times out
  }

  return suggestions.slice(0, 6);
}

export async function analyzeDrugInteractions(
  rawDrugs: string[],
  patientContext: string | null
): Promise<InteractionAnalysisResponse> {
  const ai = getGeminiClient();

  const cleanedEntries = rawDrugs.map((input) => ({
    inputName: input.trim(),
    queryName: cleanDrugQuery(input),
  }));

  const allQueryNames = cleanedEntries.map((e) => e.queryName);

  // Stage 1: Parallel retrieval from NIH NLM RxNorm, OpenFDA Drug Label API, and Google Search Grounding
  const dbLookupsPromise = Promise.all(
    cleanedEntries.map(async ({ inputName, queryName }): Promise<DrugDatabaseRecord> => {
      const otherNames = allQueryNames.filter((n) => n.toLowerCase() !== queryName.toLowerCase());
      const [rxnorm, openFda] = await Promise.all([
        lookupRxNorm(queryName),
        lookupOpenFdaLabel(queryName, otherNames),
      ]);

      return {
        inputName,
        standardizedName: rxnorm.rxnormName ?? openFda.genericName ?? queryName,
        rxcui: rxnorm.rxcui,
        rxnormName: rxnorm.rxnormName,
        pharmacologicClass: rxnorm.pharmacologicClass ?? openFda.pharmClass,
        atcCode: rxnorm.atcCode,
        openFdaMatched: openFda.openFdaMatched,
        dailyMedUrl: openFda.dailyMedUrl,
        openFdaUrl: openFda.openFdaUrl,
        boxedWarningExcerpt: openFda.boxedWarningExcerpt,
        interactionExcerpt: openFda.interactionExcerpt,
      };
    })
  );

  const modelName = getGeminiModel();
  const isGemini3Or4 = /^gemini-[34]/i.test(modelName);

  const searchPrompt = `Bạn là dược sĩ lâm sàng đang tra cứu tương tác thuốc trên các cơ sở dữ liệu dược lý uy tín (Drugs.com, DrugBank, DailyMed FDA, Medscape, Dược thư Quốc gia Việt Nam).
Danh sách thuốc bệnh nhân đang dùng: ${cleanedEntries.map((d) => d.inputName).join(', ')}.
${patientContext ? `Bối cảnh bệnh nhân: ${patientContext}.` : ''}
Hãy tìm kiếm và tổng hợp tất cả các cặp tương tác thuốc - thuốc tiềm ẩn giữa các thuốc trên, nêu rõ mức độ nghiêm trọng (Nhẹ, Trung bình, Nghiêm trọng), cơ chế dược động học/dược lực học, đề xuất thời điểm uống thuốc nếu có tương tác hấp thu và hướng xử trí theo y văn.`;

  const groundedSearchPromise = ai.models
    .generateContent({
      model: modelName,
      contents: searchPrompt,
      config: {
        systemInstruction: CLINICAL_SYSTEM_INSTRUCTION,
        temperature: 0.2,
        tools: [{ googleSearch: {} }],
        ...(isGemini3Or4 ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
      },
    })
    .catch(() => null);

  const [drugRecords, groundedSearchRes] = await Promise.all([
    dbLookupsPromise,
    groundedSearchPromise,
  ]);

  const groundingReferences: GroundingReference[] = [];
  const seenUrls = new Set<string>();

  for (const rec of drugRecords) {
    if (rec.dailyMedUrl && !seenUrls.has(rec.dailyMedUrl)) {
      seenUrls.add(rec.dailyMedUrl);
      groundingReferences.push({
        title: `DailyMed FDA SPL — ${rec.standardizedName}`,
        url: rec.dailyMedUrl,
        sourceType: 'DailyMed / FDA',
      });
    }
    if (rec.rxcui) {
      const rxUrl = `https://mor.nlm.nih.gov/RxNav/search?searchBy=RXCUI&searchTerm=${encodeURIComponent(rec.rxcui)}`;
      if (!seenUrls.has(rxUrl)) {
        seenUrls.add(rxUrl);
        groundingReferences.push({
          title: `NIH NLM RxNav — ${rec.standardizedName} (RxCUI ${rec.rxcui})`,
          url: rxUrl,
          sourceType: 'NIH RxNorm',
        });
      }
    }
  }

  const webChunks =
    groundedSearchRes?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of webChunks) {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title;
    if (uri && !seenUrls.has(uri)) {
      seenUrls.add(uri);
      groundingReferences.push({
        title: title || uri,
        url: uri,
        sourceType: 'Tài liệu Dược lý',
      });
    }
  }

  const evidenceContext = drugRecords
    .map((rec) => {
      const parts = [
        `- Thuốc nhập: "${rec.inputName}" | Chuẩn hóa: "${rec.standardizedName}"`,
        rec.rxcui ? `RxCUI: ${rec.rxcui}` : 'RxCUI: chưa đối chiếu tự động',
        rec.pharmacologicClass ? `Nhóm dược lý (RxClass/FDA): ${rec.pharmacologicClass}` : null,
        rec.atcCode ? `Mã ATC: ${rec.atcCode}` : null,
        rec.boxedWarningExcerpt ? `Cảnh báo hộp đen FDA: ${rec.boxedWarningExcerpt}` : null,
        rec.interactionExcerpt ? `Trích đoạn Tương tác thuốc FDA SPL: ${rec.interactionExcerpt}` : null,
      ].filter(Boolean);
      return parts.join(' | ');
    })
    .join('\n');

  const groundedNotes = groundedSearchRes?.text
    ? `\n--- BẰNG CHỨNG TRA CỨU TỪ CƠ SỞ DỮ LIỆU DƯỢC LÝ TRỰC TUYẾN ---\n${groundedSearchRes.text.slice(0, 6000)}`
    : '';

  const synthesisPrompt = `Hãy phân tích đơn thuốc sau và trình bày kết quả có cấu trúc bảng tóm tắt kèm các gạch đầu dòng rõ ràng dành cho sinh viên Dược:
Danh sách thuốc bệnh nhân đang dùng: ${cleanedEntries.map((e) => e.inputName).join('; ')}
${patientContext ? `Thông tin bệnh nhân bổ sung: ${patientContext}` : 'Thông tin bệnh nhân bổ sung: Không có'}

--- DỮ LIỆU ĐỐI CHIẾU TỪ NIH RXNORM & OPENFDA DRUG LABEL ---
${evidenceContext}
${groundedNotes}

Yêu cầu trình bày kết quả (trình bày dưới dạng bảng tóm tắt kèm gạch đầu dòng rõ ràng):
0. Nếu danh sách đầu vào không phải thuốc hoặc không liên quan đến y dược, hãy lịch sự từ chối trong overallSummary, trả về mảng rỗng cho normalizedDrugs và interactions, và kết thúc bằng dòng cảnh báo: ${MANDATORY_MEDICAL_DISCLAIMER}
1. Chuẩn hóa từng thuốc trong đơn (normalizedDrugs): tên hoạt chất chuẩn (INN/USAN), nhóm dược lý bằng tiếng Việt, enzyme chuyển hóa / chất vận chuyển / đích tác dụng chính (ví dụ: CYP3A4, CYP2C9, CYP2C19, P-gp, OATP1B1, COX-1...), và ghi chú lâm sàng ngắn gọn.
2. Kiểm tra TẤT CẢ các cặp tương tác thuốc - thuốc tiềm ẩn có ý nghĩa lâm sàng để đưa vào bảng tóm tắt (interactions). Nếu có trùng lặp nhóm tác dụng (ví dụ 2 NSAIDs hoặc 2 thuốc kéo dài QT), phải cảnh báo rõ. Nếu không có tương tác nào đáng kể, trả về mảng interactions rỗng và giải thích rõ trong overallSummary và summaryBullets.
3. Với mỗi dòng trong bảng tóm tắt tương tác (interactions):
   - Phân loại severity CHÍNH XÁC vào một trong 3 giá trị: "Nhẹ", "Trung bình", hoặc "Nghiêm trọng".
     + "Nghiêm trọng": Chống chỉ định phối hợp hoặc nguy cơ đe dọa tính mạng/tổn thương cơ quan nặng, cần tránh phối hợp hoặc can thiệp khẩn cấp.
     + "Trung bình": Cần theo dõi lâm sàng/cận lâm sàng chặt chẽ, cân nhắc hiệu chỉnh liều hoặc giãn cách thời gian uống thuốc.
     + "Nhẹ": Tương tác ít có ý nghĩa lâm sàng hoặc ảnh hưởng nhỏ, thường không cần đổi thuốc nhưng cần lưu ý cho bệnh nhân.
   - mechanismCategory: ghi ngắn gọn phân loại cơ chế (vd: "Dược động học · Ức chế CYP2C19", "Dược động học · Tương tác hấp thu", "Dược lực học · Hiệp đồng xuất huyết").
   - mechanismSummary: giải thích cơ chế ngắn gọn bằng tiếng Việt dễ hiểu (2-3 câu).
   - clinicalEffects: hậu quả lâm sàng có thể gặp ở bệnh nhân.
   - timingRecommendation: đề xuất thời điểm uống thuốc hợp lý nếu có tương tác hấp thu (ví dụ: "Uống cách nhau ít nhất 2–4 giờ", "Uống trước ăn 30 phút"). Nếu không phải tương tác hấp thu, ghi ngắn gọn thời điểm tối ưu hoặc "Không có tương tác hấp thu cần giãn cách giờ uống".
   - management: khuyến nghị xử trí cụ thể của dược sĩ lâm sàng.
   - evidenceLevel: mức độ bằng chứng.
   - databaseSource: tên các nguồn cơ sở dữ liệu xác nhận.
4. Viết overallSummary ngắn gọn (2-3 câu) tóm tắt nguy cơ tổng thể của đơn thuốc.
5. Tạo summaryBullets gồm 3-6 gạch đầu dòng rõ ràng, súc tích tóm tắt các điểm nhấn lâm sàng quan trọng nhất (mức độ rủi ro chính, cơ chế nổi bật, khuyến cáo thời điểm uống thuốc nếu có tương tác hấp thu).
6. Tạo monitoringPlan gồm 2-5 gạch đầu dòng các thông số lâm sàng & cận lâm sàng cần theo dõi.`;

  const synthesisResponse = await ai.models.generateContent({
    model: modelName,
    contents: synthesisPrompt,
    config: {
      systemInstruction: CLINICAL_SYSTEM_INSTRUCTION,
      temperature: 0.2,
      ...(isGemini3Or4 ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM } } : {}),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          normalizedDrugs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                inputName: { type: Type.STRING },
                genericName: { type: Type.STRING },
                pharmacologicClassVi: { type: Type.STRING },
                keyEnzymesOrTargets: { type: Type.STRING },
                clinicalNoteVi: { type: Type.STRING },
              },
              required: [
                'inputName',
                'genericName',
                'pharmacologicClassVi',
                'keyEnzymesOrTargets',
                'clinicalNoteVi',
              ],
            },
          },
          interactions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                drugA: { type: Type.STRING },
                drugB: { type: Type.STRING },
                severity: {
                  type: Type.STRING,
                  description: 'Must be exactly one of: Nhẹ, Trung bình, Nghiêm trọng',
                },
                mechanismCategory: { type: Type.STRING },
                mechanismSummary: { type: Type.STRING },
                clinicalEffects: { type: Type.STRING },
                timingRecommendation: { type: Type.STRING },
                management: { type: Type.STRING },
                evidenceLevel: { type: Type.STRING },
                databaseSource: { type: Type.STRING },
              },
              required: [
                'drugA',
                'drugB',
                'severity',
                'mechanismCategory',
                'mechanismSummary',
                'clinicalEffects',
                'timingRecommendation',
                'management',
                'evidenceLevel',
                'databaseSource',
              ],
            },
          },
          overallSummary: { type: Type.STRING },
          summaryBullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          monitoringPlan: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'normalizedDrugs',
          'interactions',
          'overallSummary',
          'summaryBullets',
          'monitoringPlan',
        ],
      },
    },
  });

  const rawJson = (synthesisResponse.text ?? '{}').trim();
  const parsed = JSON.parse(rawJson) as {
    normalizedDrugs?: Array<{
      inputName: string;
      genericName: string;
      pharmacologicClassVi: string;
      keyEnzymesOrTargets: string;
      clinicalNoteVi: string;
    }>;
    interactions?: Array<{
      drugA: string;
      drugB: string;
      severity: string;
      mechanismCategory: string;
      mechanismSummary: string;
      clinicalEffects: string;
      timingRecommendation: string;
      management: string;
      evidenceLevel: string;
      databaseSource: string;
    }>;
    overallSummary?: string;
    summaryBullets?: string[];
    monitoringPlan?: string[];
  };

  const severityOrder: Record<string, number> = {
    'Nghiêm trọng': 0,
    'Trung bình': 1,
    'Nhẹ': 2,
  };

  const normalizedSeverity = (val: string): 'Nghiêm trọng' | 'Trung bình' | 'Nhẹ' => {
    const lower = val.toLowerCase();
    if (lower.includes('nghiêm') || lower.includes('major') || lower.includes('severe')) {
      return 'Nghiêm trọng';
    }
    if (lower.includes('trung') || lower.includes('moderate')) {
      return 'Trung bình';
    }
    return 'Nhẹ';
  };

  const interactions = (parsed.interactions ?? [])
    .map((item, idx) => ({
      ...item,
      id: `interaction-${idx + 1}`,
      severity: normalizedSeverity(item.severity),
    }))
    .sort((a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3));

  const normalizedDrugs = (parsed.normalizedDrugs ?? []).map((item, idx) => {
    const matchingRecord = drugRecords[idx] ?? drugRecords.find(
      (r) => r.inputName.toLowerCase() === item.inputName.toLowerCase()
    );
    return {
      ...item,
      rxcui: matchingRecord?.rxcui ?? null,
      atcCode: matchingRecord?.atcCode ?? null,
      dailyMedUrl: matchingRecord?.dailyMedUrl ?? null,
      openFdaMatched: matchingRecord?.openFdaMatched ?? false,
    };
  });

  return {
    analyzedAt: new Date().toISOString(),
    patientContext,
    drugRecords,
    normalizedDrugs,
    interactions,
    overallSummary:
      parsed.overallSummary ??
      'Đã hoàn tất đối chiếu tương tác thuốc trên các cơ sở dữ liệu dược lý lâm sàng.',
    summaryBullets: parsed.summaryBullets ?? [],
    monitoringPlan: parsed.monitoringPlan ?? [],
    references: groundingReferences.slice(0, 12),
    medicalDisclaimer: MANDATORY_MEDICAL_DISCLAIMER,
  };
}

export async function askClinicalPharmacist(
  question: string,
  drugs: string[],
  patientContext: string | null,
  analysisSummary: string | null
): Promise<FollowUpAnswerResponse> {
  const ai = getGeminiClient();
  const modelName = getGeminiModel();
  const isGemini3Or4 = /^gemini-[34]/i.test(modelName);

  const prompt = `Sinh viên Dược đang phân tích đơn thuốc gồm: ${drugs.join(', ')}.
${patientContext ? `Bối cảnh bệnh nhân: ${patientContext}.` : ''}
${analysisSummary ? `Tóm tắt kết quả phân tích hiện tại: ${analysisSummary}` : ''}

Câu hỏi của người dùng: "${question}"

Yêu cầu trình bày kết quả:
- Nếu câu hỏi liên quan đến y dược, hãy trình bày kết quả dưới dạng bảng tóm tắt (Markdown table) kèm các gạch đầu dòng rõ ràng, giải thích cơ chế ngắn gọn bằng tiếng Việt dễ hiểu, và đề xuất thời điểm uống thuốc hợp lý nếu có tương tác hấp thu.
- Nếu câu hỏi không liên quan đến y dược, hãy lịch sự từ chối.
- Luôn kết thúc bằng dòng cảnh báo: ${MANDATORY_MEDICAL_DISCLAIMER}`;

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      systemInstruction: CLINICAL_SYSTEM_INSTRUCTION,
      temperature: 0.2,
      tools: [{ googleSearch: {} }],
      ...(isGemini3Or4 ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
    },
  });

  const references: GroundingReference[] = [];
  const seen = new Set<string>();
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of chunks) {
    if (chunk.web?.uri && !seen.has(chunk.web.uri)) {
      seen.add(chunk.web.uri);
      references.push({
        title: chunk.web.title || chunk.web.uri,
        url: chunk.web.uri,
        sourceType: 'Tài liệu Dược lý',
      });
    }
  }

  return {
    answer:
      response.text?.trim() ||
      `Không thể tạo câu trả lời vào lúc này. Vui lòng thử lại sau.\n\n${MANDATORY_MEDICAL_DISCLAIMER}`,
    references: references.slice(0, 6),
    medicalDisclaimer: MANDATORY_MEDICAL_DISCLAIMER,
  };
}
