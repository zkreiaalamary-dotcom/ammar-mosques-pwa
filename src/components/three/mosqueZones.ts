import type { MosqueZoneId } from '@/db/schema';

export interface ZoneCameraSpec {
  id: MosqueZoneId;
  label: string;
  anchor: [number, number, number];
  cameraPos: [number, number, number];
  interior: boolean;
  description: string;
}

export const MOSQUE_ZONE_SPECS: Record<MosqueZoneId, ZoneCameraSpec> = {
  dome: {
    id: 'dome',
    label: 'القبة المركزية',
    anchor: [0, 7.6, -1.5],
    cameraPos: [8, 10.5, 9],
    interior: false,
    description: 'قبة مضلّعة من الحجر الجيري مع هلال نحاسي مذهب وعزل حراري.',
  },
  minaret: {
    id: 'minaret',
    label: 'المئذنة',
    anchor: [-6.8, 10.8, 4.2],
    cameraPos: [-13, 12, 14],
    interior: false,
    description: 'مئذنة سعودية معاصرة بشرفات مثمنة وفانوس إضاءة ليلي.',
  },
  entrance: {
    id: 'entrance',
    label: 'المدخل الرئيسي',
    anchor: [0, 2.3, 4.5],
    cameraPos: [0, 3.6, 12],
    interior: false,
    description: 'بوابة قوسية مهيبة بأبواب خشبية مزخرفة وإضاءة ترحيبية.',
  },
  windows: {
    id: 'windows',
    label: 'النوافذ والمشربيات',
    anchor: [5.6, 2.6, -0.8],
    cameraPos: [12, 4.5, 5],
    interior: false,
    description: 'نوافذ مقوسة بمشربيات خشبية تخفف وهج الشمس وتسمح بدخول الضوء.',
  },
  court: {
    id: 'court',
    label: 'الساحة الخارجية',
    anchor: [0, 0.8, 8.2],
    cameraPos: [8, 7, 16],
    interior: false,
    description: 'ساحة رخامية تتوسطها نافورة مثمنة وأشجار نخيل مظللة.',
  },
  water: {
    id: 'water',
    label: 'برادة المياه',
    anchor: [4.8, 1.3, 6.4],
    cameraPos: [9.5, 3.2, 11.5],
    interior: false,
    description: 'محطة سقيا مبردة للمصلين والزوار على أطراف الساحة.',
  },
  men: {
    id: 'men',
    label: 'مصلى الرجال',
    anchor: [0, 1.5, -2.5],
    cameraPos: [6.2, 8.2, 6.2],
    interior: true,
    description: 'قاعة الصلاة الرئيسية باتجاه المحراب والمنبر وصفوف السجاد.',
  },
  women: {
    id: 'women',
    label: 'مصلى النساء',
    anchor: [-4.2, 1.8, 1.7],
    cameraPos: [-9.8, 7.8, 6.4],
    interior: true,
    description: 'جناح مستقل بمشربية خاصة وكراسي مريحة ومرافق مجهزة.',
  },
  wudu: {
    id: 'wudu',
    label: 'منطقة الوضوء',
    anchor: [7.1, 1.4, 2.2],
    cameraPos: [13.5, 6.8, 9.5],
    interior: true,
    description: 'مغاسل رخامية بحنفيات موفرة للمياه ومرافق نظافة متكاملة.',
  },
  ac: {
    id: 'ac',
    label: 'وحدات التكييف',
    anchor: [4.8, 3.3, -1.8],
    cameraPos: [1.5, 6.2, 4.8],
    interior: true,
    description: 'وحدات تبريد موزعة على الجدران لتلطيف هواء المصلى.',
  },
  carpet: {
    id: 'carpet',
    label: 'سجاد المصلى',
    anchor: [0.8, 0.55, 0.4],
    cameraPos: [4.8, 7.2, 5.6],
    interior: true,
    description: 'سجاد أخضر مريمي منسوج بخطوط صفوف ذهبية مريحة للمصلين.',
  },
  books: {
    id: 'books',
    label: 'مكتبة المصاحف',
    anchor: [-4.8, 1.8, -3.2],
    cameraPos: [-0.8, 5.5, 3.5],
    interior: true,
    description: 'رفوف خشبية منظمة تضم المصاحف الكبيرة ومصاحف برايل وكتب الأذكار.',
  },
  lights: {
    id: 'lights',
    label: 'الإضاءة والثريات',
    anchor: [0, 4.4, -1.2],
    cameraPos: [4.5, 6.8, 4.6],
    interior: true,
    description: 'ثريا نحاسية مركزية وإضاءة معمارية دافئة للأروقة والصفوف.',
  },
  speaker: {
    id: 'speaker',
    label: 'النظام الصوتي',
    anchor: [-2.9, 3.3, -5.2],
    cameraPos: [1.4, 5.8, 2.8],
    interior: true,
    description: 'سماعات جدارية عالية الوضوح متصلة بالمحراب.',
  },
};

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}
