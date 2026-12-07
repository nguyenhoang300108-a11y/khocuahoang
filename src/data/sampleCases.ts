export interface SampleClinicalCase {
  id: string;
  title: string;
  specialty: string;
  drugsText: string;
  patientContext: string;
  learningFocus: string;
}

export const SAMPLE_CLINICAL_CASES: SampleClinicalCase[] = [
  {
    id: 'cardio-anticoag',
    title: 'Tim mạch & Kháng đông — Kháng tiểu cầu',
    specialty: 'Tim mạch',
    drugsText: 'Warfarin 5mg\nAspirin 81mg\nClopidogrel 75mg\nOmeprazole 20mg',
    patientContext: 'Nam 66 tuổi, rung nhĩ kèm đặt stent mạch vành, tiền sử đau thượng vị',
    learningFocus: 'Ức chế CYP2C19 làm giảm hoạt hóa Clopidogrel & hiệp đồng xuất huyết ba thuốc',
  },
  {
    id: 'statin-cyp3a4',
    title: 'Rối loạn lipid máu & Kháng sinh / Kháng nấm',
    specialty: 'Nội tổng quát',
    drugsText: 'Simvastatin 40mg\nClarithromycin 500mg\nAmlodipine 5mg\nItraconazole 100mg',
    patientContext: 'Nữ 58 tuổi, tăng huyết áp, rối loạn lipid máu, mới kê điều trị nhiễm khuẩn/nấm',
    learningFocus: 'Ức chế mạnh CYP3A4 làm tăng vọt nồng độ Simvastatin, nguy cơ tiêu cơ vân',
  },
  {
    id: 'neuro-pain',
    title: 'Tâm thần & Giảm đau đa mô thức',
    specialty: 'Thần kinh',
    drugsText: 'Fluoxetine 20mg\nTramadol 50mg\nIbuprofen 400mg\nLithium 300mg',
    patientContext: 'Bệnh nhân điều trị trầm cảm ổn định, nhập viện vì đau khớp cấp tính',
    learningFocus: 'Nguy cơ Hội chứng Serotonin, ức chế CYP2D6 giảm hiệu quả Tramadol & độc tính Lithium do NSAID',
  },
  {
    id: 'diabetes-renal',
    title: 'Đái tháo đường & Bệnh thận mạn',
    specialty: 'Nội tiết',
    drugsText: 'Metformin 850mg\nEnalapril 10mg\nSpironolactone 25mg\nCiprofloxacin 500mg',
    patientContext: 'Bệnh nhân ĐTĐ type 2, tăng huyết áp, suy thận mạn eGFR 40 mL/phút',
    learningFocus: 'Tăng kali máu do ACEi + Spironolactone và rối loạn đường huyết do Fluoroquinolone',
  },
];

export const DATABASE_SOURCES = [
  {
    name: 'NIH NLM RxNorm & RxClass',
    scope: 'Chuẩn hóa hoạt chất quốc tế (RxCUI), phân loại ATC và cơ chế tác dụng (MoA / EPC)',
    authority: 'Thư viện Y khoa Quốc gia Hoa Kỳ',
  },
  {
    name: 'OpenFDA Drug Labeling & DailyMed SPL',
    scope: 'Dữ liệu nhãn thuốc chính thức của FDA: mục Tương tác thuốc, Chống chỉ định và Boxed Warning',
    authority: 'Cục Quản lý Thực phẩm & Dược phẩm Hoa Kỳ',
  },
  {
    name: 'Tra cứu Y văn & Cơ sở dữ liệu Lâm sàng',
    scope: 'Đối chiếu cập nhật từ Drugs.com, DrugBank, Medscape và Dược thư Quốc gia Việt Nam',
    authority: 'Tổng hợp bằng chứng theo thời gian thực',
  },
  {
    name: 'Tác nhân Dược sĩ Lâm sàng AI',
    scope: 'Phân tầng mức độ nghiêm trọng (Nhẹ / Trung bình / Nghiêm trọng) và giải thích cơ chế ADME/PD',
    authority: 'Hỗ trợ đào tạo sinh viên Dược',
  },
];

export const MECHANISM_PRIMER = [
  {
    type: 'Dược động học (PK)',
    pathway: 'Chuyển hóa qua hệ Cytochrome P450 (CYP3A4, CYP2C9, CYP2C19, CYP2D6)',
    description:
      'Thuốc ức chế enzyme làm tăng nồng độ và độc tính của thuốc nền; ngược lại, chất cảm ứng enzyme (Rifampicin, Carbamazepine) làm giảm hiệu lực điều trị.',
  },
  {
    type: 'Dược động học (PK)',
    pathway: 'Hấp thu tiêu hóa & Chất vận chuyển P-gp / OATP1B1',
    description:
      'Tạo phức chelat không tan với ion kim loại (Ca2+, Fe2+, Mg2+, Al3+) hoặc thay đổi pH dạ dày, cạnh tranh bơm đẩy P-glycoprotein ở ruột và thận.',
  },
  {
    type: 'Dược lực học (PD)',
    pathway: 'Hiệp đồng tác dụng bất lợi & Đối kháng tại thụ thể',
    description:
      'Cộng hợp độc tính trên cùng cơ quan đích như xuất huyết tiêu hóa, kéo dài khoảng QTc gây xoắn đỉnh, tăng kali máu hoặc hội chứng Serotonin.',
  },
];
