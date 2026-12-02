import type {
  AmmarDatabaseSnapshot,
  AppSettings,
  AuditEvent,
  Contribution,
  ExecutionStage,
  InKindReservation,
  InternalMessage,
  InventoryItem,
  MaintenanceTask,
  Mosque,
  MosqueReview,
  MosqueZoneId,
  Need,
  NotificationItem,
  PriorityLevel,
  RecurringPledge,
  ReviewStatus,
  UserAccount,
  UserProfilePrefs,
} from './schema';

export const SCHEMA_VERSION = 1;

export const ZONE_LABELS: Record<MosqueZoneId, string> = {
  dome: 'القبة',
  minaret: 'المئذنة',
  entrance: 'المدخل',
  windows: 'النوافذ',
  court: 'الساحة',
  men: 'مصلى الرجال',
  women: 'مصلى النساء',
  wudu: 'منطقة الوضوء',
  ac: 'المكيفات',
  water: 'برادة المياه',
  carpet: 'السجاد',
  books: 'المصاحف',
  lights: 'الإضاءة',
  speaker: 'السماعات',
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  critical: 'عاجل جدًا',
  high: 'عاجل',
  medium: 'متوسط',
  normal: 'عادي',
};

export const EXECUTION_STAGE_LABELS: Record<ExecutionStage, string> = {
  open: 'بانتظار التمويل',
  funded: 'مكتمل التمويل',
  purchased: 'تم الشراء',
  received: 'تم الاستلام',
  installed: 'تم التركيب',
  completed: 'مكتمل التنفيذ',
};

export const ROLE_LABELS = {
  visitor: { title: 'زائر', subtitle: 'استكشاف المساجد والأطلس والنماذج ثلاثية الأبعاد' },
  donor: { title: 'متبرع', subtitle: 'المحفظة الافتراضية والمساهمات وجواز الأثر' },
  manager: { title: 'مدير مسجد', subtitle: 'الاحتياجات والاستلام والمخزون والصيانة' },
  admin: { title: 'سوبر أدمن', subtitle: 'الاعتماد والإحصائيات والإدارة الشاملة' },
} as const;

export const CATEGORY_CONFIG: Record<
  string,
  { zone: MosqueZoneId; unit: string; defaultCost: number; items: string[] }
> = {
  'مكيفات': {
    zone: 'ac',
    unit: 'وحدة',
    defaultCost: 3200,
    items: [
      'مكيف شباك',
      'مكيف سبليت',
      'صيانة مكيف',
      'صيانة مكيف سبليت',
      'غاز مكيف',
      'ريموت مكيف',
      'فلتر مكيف',
      'كمبروسر',
      'مروحة سقف',
      'مروحة جدارية',
    ],
  },
  'مياه': {
    zone: 'water',
    unit: 'كرتون / وحدة',
    defaultCost: 250,
    items: [
      'كراتين مياه 330 مل',
      'كراتين مياه 200 مل',
      'كراتين مياه',
      'برادة مياه',
      'فلتر مياه',
      'كاسات بلاستيك',
      'كاسات ورق',
      'ثلاجة مياه',
    ],
  },
  'عطور': {
    zone: 'entrance',
    unit: 'عبوة / طقم',
    defaultCost: 500,
    items: [
      'عود فاخر',
      'بخور',
      'معطر جو',
      'مسك',
      'عود معطر للسجاد',
      'فواحة كهربائية',
      'عود كمبودي',
      'عود هندي',
      'مبخرة كهربائية',
      'مبخرة فحم',
    ],
  },
  'سجاد': {
    zone: 'carpet',
    unit: 'متر / طقم',
    defaultCost: 1200,
    items: [
      'سجاد جديد',
      'غسيل سجاد',
      'فرشة سجاد',
      'سجاد موكيت',
      'سجاد صلاة فردي',
      'سجاد نساء',
    ],
  },
  'مصاحف وكتب': {
    zone: 'books',
    unit: 'نسخة / حامل',
    defaultCost: 800,
    items: [
      'مصحف كبير',
      'مصحف صغير',
      'حامل مصحف',
      'كتب أذكار',
      'كرسي مصحف',
      'مصحف برايل',
      'كتب تفسير',
      'رف مصاحف',
    ],
  },
  'صوتيات': {
    zone: 'speaker',
    unit: 'جهاز',
    defaultCost: 2500,
    items: [
      'سماعة داخلية',
      'سماعة خارجية',
      'ميكروفون إمام',
      'ميكروفون لاسلكي',
      'بطارية ميكروفون',
      'جهاز تحكم بالصوت',
      'سلك سماعة',
      'جهاز تسجيل خطبة',
    ],
  },
  'نظافة': {
    zone: 'wudu',
    unit: 'عبوة',
    defaultCost: 350,
    items: [
      'صابون يدين',
      'معقم',
      'منظف أرضيات',
      'كلوركس',
      'مكانس',
      'مساحات',
      'أكياس زبالة',
      'قفازات',
      'إسفنج',
      'ديتول',
      'معطر حمامات',
    ],
  },
  'مناديل': {
    zone: 'women',
    unit: 'ربطة',
    defaultCost: 250,
    items: ['مناديل ورقية', 'مناديل مبللة', 'رول حمام', 'مناديل جيب', 'مناديل وجه'],
  },
  'صيانة عامة': {
    zone: 'court',
    unit: 'عملية',
    defaultCost: 900,
    items: ['صيانة التهوية', 'بلاط مكسور', 'شباك مكسور', 'تسرب السقف', 'عزل السطح'],
  },
  'فرش': {
    zone: 'women',
    unit: 'قطعة',
    defaultCost: 600,
    items: ['ستائر مصلى النساء', 'فرش مدخل المسجد', 'وسائد الاستناد'],
  },
  'كهرباء': {
    zone: 'lights',
    unit: 'قطعة',
    defaultCost: 700,
    items: ['فيش', 'سلك', 'طبلون كهرباء', 'قاطع', 'مولد كهرباء', 'لوحة طاقة شمسية'],
  },
  'سباكة': {
    zone: 'wudu',
    unit: 'نقطة',
    defaultCost: 480,
    items: ['سباكة حمامات', 'صيانة مغسلة', 'سيفون', 'حنفية موفرة للمياه'],
  },
  'إضاءة': {
    zone: 'lights',
    unit: 'وحدة',
    defaultCost: 300,
    items: ['لمبة', 'نجفة', 'إضاءة ممرات', 'مصباح جداري'],
  },
  'أبواب': {
    zone: 'entrance',
    unit: 'باب',
    defaultCost: 450,
    items: ['صيانة باب', 'قفل باب', 'مقبض باب'],
  },
  'دهانات': {
    zone: 'dome',
    unit: 'جناح',
    defaultCost: 720,
    items: ['دهان جدار', 'دهان واجهة', 'طلاء الأروقة'],
  },
  'أثاث': {
    zone: 'men',
    unit: 'قطعة',
    defaultCost: 900,
    items: [
      'كراسي كبار السن',
      'طاولات',
      'دولاب أحذية',
      'علاقة عبايات',
      'مظلة خارجية',
      'كرسي متحرك',
      'سلم',
      'سجادة باب',
    ],
  },
  'أخرى': {
    zone: 'minaret',
    unit: 'عنصر',
    defaultCost: 240,
    items: ['لوحة إرشادية', 'علامات بارزة للمكفوفين', 'بطاقات تعليمية'],
  },
  'تجهيزات رمضان': {
    zone: 'court',
    unit: 'حزمة',
    defaultCost: 1100,
    items: ['تمور وضيافة إفطار صائم', 'إضاءة فوانيس الساحة', 'تجهيز معتكف', 'مبردات مياه موسمية'],
  },
};

export const defaultSettings = (): AppSettings => ({
  theme: 'light',
  quality: 'auto',
  motion: true,
  elderlyMode: false,
  season: 'standard',
  accent: '#234E3F',
  fontScale: 1,
  heroTitle: 'عمّار — عنايةٌ ببيوت الله',
  heroHighlight: 'تُرى أثرًا حيًّا.',
  heroSubtitle:
    'استكشف مساجد المملكة في مشهد معماري ثلاثي الأبعاد وخرائط محلية تفاعلية، وتابع كل احتياج من لحظة طرحه حتى اكتمال التنفيذ دون اتصال بالإنترنت (بيانات عرض تجريبية).',
  enable3D: true,
  enableMaps: true,
  enableInKind: true,
  enableDemoFailureTest: false,
  manualLocation: null,
});

const emptyProfile = (): UserProfilePrefs => ({
  favorites: ['m01', 'm07', 'm11'],
  savedNeeds: ['n001', 'n037', 'n061'],
  viewedMosques: ['m01', 'm07', 'm11'],
  compareMosques: ['m01', 'm11'],
});

interface CityMosqueSeed {
  city: string;
  region: string;
  imageKey: string;
  sites: Array<[name: string, district: string, lat: number, lng: number]>;
}

// All 30 original coordinates & names preserved + 6 illustrative mosques in Dammam/Khobar and Abha
const MOSQUE_LOCATIONS: CityMosqueSeed[] = [
  {
    city: 'مكة المكرمة',
    region: 'منطقة مكة المكرمة',
    imageKey: 'hejazi',
    sites: [
      ['النور', 'العزيزية', 21.415, 39.85],
      ['الرحمة', 'الشوقية', 21.395, 39.83],
      ['الهدى', 'العوالي', 21.38, 39.86],
      ['التقوى', 'الشرائع', 21.48, 39.9],
      ['الإيمان', 'الزاهر', 21.445, 39.81],
    ],
  },
  {
    city: 'المدينة المنورة',
    region: 'منطقة المدينة المنورة',
    imageKey: 'madinah',
    sites: [
      ['النور', 'العزيزية', 24.48, 39.63],
      ['الرحمة', 'العوالي', 24.44, 39.66],
      ['الهداية', 'قربان', 24.46, 39.62],
      ['السلام', 'الحرة الشرقية', 24.49, 39.6],
      ['الأنصار', 'العهن', 24.47, 39.58],
    ],
  },
  {
    city: 'الرياض',
    region: 'منطقة الرياض',
    imageKey: 'najdi',
    sites: [
      ['النور', 'الياسمين', 24.82, 46.64],
      ['الرحمة', 'النرجس', 24.84, 46.66],
      ['الهدى', 'حطين', 24.77, 46.62],
      ['التقوى', 'الملقا', 24.8, 46.61],
      ['الإيمان', 'العارض', 24.86, 46.68],
    ],
  },
  {
    city: 'جدة',
    region: 'منطقة مكة المكرمة',
    imageKey: 'hejazi',
    sites: [
      ['النور', 'الروضة', 21.58, 39.17],
      ['الرحمة', 'النزهة', 21.6, 39.18],
      ['الهدى', 'الصفا', 21.59, 39.21],
      ['التقوى', 'السامر', 21.62, 39.2],
      ['الإيمان', 'أبحر الشمالية', 21.72, 39.12],
    ],
  },
  {
    city: 'الطائف',
    region: 'منطقة مكة المكرمة',
    imageKey: 'taif',
    sites: [
      ['النور', 'شهار', 21.3, 40.43],
      ['الرحمة', 'الحوية', 21.33, 40.45],
      ['الهدى', 'الوشحاء', 21.28, 40.41],
      ['التقوى', 'السحيلي', 21.25, 40.4],
      ['الإيمان', 'القيم', 21.31, 40.38],
    ],
  },
  {
    city: 'الهدا',
    region: 'منطقة مكة المكرمة',
    imageKey: 'taif',
    sites: [
      ['النور', 'الهدا - الشفا', 21.36, 40.38],
      ['الرحمة', 'الهدا - المحمدية', 21.355, 40.39],
      ['الهدى', 'الهدا - النزهة', 21.35, 40.4],
      ['التقوى', 'الكرا', 21.375, 40.35],
      ['الإيمان', 'الهدا - القديم', 21.365, 40.395],
    ],
  },
  {
    city: 'الدمام والخبر',
    region: 'المنطقة الشرقية',
    imageKey: 'eastern',
    sites: [
      ['الفجر', 'الشاطئ الغربي', 26.445, 50.105],
      ['البشائر', 'الحزام الذهبي', 26.318, 50.194],
      ['الفرقان', 'العليا - الخبر', 26.292, 50.178],
    ],
  },
  {
    city: 'أبها',
    region: 'منطقة عسير',
    imageKey: 'asir',
    sites: [
      ['الضياء', 'المفتاحة', 18.216, 42.495],
      ['الصفا', 'المنسك', 18.228, 42.532],
      ['السكينة', 'السودة', 18.273, 42.371],
    ],
  },
];

// Featured mosque needs matching the original brief exactly
const FEATURED_NEEDS: Record<
  number,
  Array<{ category: string; title: string; cost: number; qty: number; priority: PriorityLevel; desc: string }>
> = {
  // m01: مسجد النور — العزيزية، مكة المكرمة
  0: [
    {
      category: 'مكيفات',
      title: 'صيانة مكيف سبليت',
      cost: 3200,
      qty: 1,
      priority: 'critical',
      desc: 'تنظيف الوحدات وفحص الضاغط وإعادة شحن الفريون في مصلى الرجال لضمان تبريد متوازن في أوقات الذروة.',
    },
    {
      category: 'مياه',
      title: 'كراتين مياه 330 مل',
      cost: 250,
      qty: 10,
      priority: 'normal',
      desc: 'توفير 10 كراتين مياه شرب مبردة للمصلين والزوار في الساحة والمدخل.',
    },
    {
      category: 'عطور',
      title: 'عود فاخر',
      cost: 500,
      qty: 1,
      priority: 'normal',
      desc: 'تطييب مصلى الرجال والمدخل بالعود الفاخر في صلوات الجمعة والمناسبات.',
    },
    {
      category: 'سجاد',
      title: 'غسيل سجاد',
      cost: 1200,
      qty: 6,
      priority: 'medium',
      desc: 'غسيل وتعقيم 6 صفوف رئيسية من السجاد باستخدام أجهزة بخار مخصصة.',
    },
    {
      category: 'مصاحف وكتب',
      title: 'مصحف كبير',
      cost: 800,
      qty: 20,
      priority: 'medium',
      desc: 'تأمين 20 نسخة مصحف بحجم كبير وخط واضح لمساعدة كبار السن على القراءة.',
    },
  ],
  // m07: مسجد الرحمة — العوالي، المدينة المنورة
  6: [
    {
      category: 'صوتيات',
      title: 'سماعة داخلية',
      cost: 2500,
      qty: 1,
      priority: 'high',
      desc: 'استبدال سماعة الجدار الخلفي لتحسين وضوح الصوت ونقائه في آخر الصفوف.',
    },
    {
      category: 'مياه',
      title: 'كراتين مياه',
      cost: 300,
      qty: 15,
      priority: 'normal',
      desc: 'تأمين 15 كرتون مياه لنقطة الضيافة المجاورة لبوابة الوضوء.',
    },
    {
      category: 'عطور',
      title: 'بخور',
      cost: 600,
      qty: 4,
      priority: 'normal',
      desc: 'توفير 4 عبوات بخور مع المباخر لتهيئة الأجواء الروحانية قبل الصلوات.',
    },
    {
      category: 'نظافة',
      title: 'صابون يدين',
      cost: 350,
      qty: 10,
      priority: 'medium',
      desc: 'تزويد منطقة الوضوء والمغاسل بعبوات صابون ومعقم معتمد.',
    },
    {
      category: 'مصاحف وكتب',
      title: 'حامل مصحف',
      cost: 450,
      qty: 5,
      priority: 'medium',
      desc: 'توفير 5 حوامل خشبية مريحة للقراءة للمصلين وكبار السن.',
    },
  ],
  // m11: مسجد النور — الياسمين، الرياض
  10: [
    {
      category: 'مكيفات',
      title: 'مكيف شباك',
      cost: 1800,
      qty: 1,
      priority: 'medium',
      desc: 'تركيب وحدة مكيف جديدة في مصلى النساء لتعزيز التبريد.',
    },
    {
      category: 'مناديل',
      title: 'مناديل ورقية',
      cost: 250,
      qty: 10,
      priority: 'normal',
      desc: 'تعبئة حوامل المناديل في المدخل ومصلى النساء ومرافق الوضوء.',
    },
    {
      category: 'عطور',
      title: 'معطر جو',
      cost: 300,
      qty: 6,
      priority: 'normal',
      desc: 'تأمين عبوات معطر جو ثابت للممرات والرواق.',
    },
    {
      category: 'إضاءة',
      title: 'لمبة',
      cost: 150,
      qty: 5,
      priority: 'high',
      desc: 'استبدال 5 مصابيح LED دافئة في الممر الشرقي والمدخل.',
    },
    {
      category: 'أثاث',
      title: 'كراسي كبار السن',
      cost: 900,
      qty: 5,
      priority: 'medium',
      desc: 'توفير 5 كراسي صلاة مريحة وخفيفة الوزن لكبار السن وذوي الاحتياجات.',
    },
  ],
};

export function createSeedData(now = Date.UTC(2026, 11, 2, 11, 0, 0)): AmmarDatabaseSnapshot {
  const day = 86_400_000;
  const isoAgo = (days: number) => new Date(now - days * day).toISOString();

  const users: UserAccount[] = [
    {
      id: 'visitor',
      name: 'زائر عمّار',
      email: 'visitor@ammar.demo',
      role: 'visitor',
      city: 'الرياض',
      walletBalance: 0,
      openingBalance: 0,
      active: true,
      avatarColor: '#8A8375',
    },
    {
      id: 'donor',
      name: 'سارة العتيبي',
      email: 'sara.donor@ammar.demo',
      role: 'donor',
      city: 'مكة المكرمة',
      walletBalance: 15000,
      openingBalance: 15000,
      active: true,
      avatarColor: '#3A6B58',
    },
    {
      id: 'manager',
      name: 'عبدالله الحربي',
      email: 'manager@ammar.demo',
      role: 'manager',
      city: 'مكة المكرمة',
      mosqueId: 'm01',
      walletBalance: 0,
      openingBalance: 0,
      active: true,
      avatarColor: '#C2A26B',
    },
    {
      id: 'admin',
      name: 'مالك عمّار',
      email: 'aaiforgot2010@gmail.com',
      role: 'admin',
      city: 'الرياض',
      walletBalance: 0,
      openingBalance: 0,
      active: true,
      avatarColor: '#234E3F',
    },
    ...['عبدالعزيز السالم', 'نورة القحطاني', 'ريم الدوسري', 'سلمان الغامدي', 'فيصل الشهري', 'مريم الزهراني', 'خالد المالكي', 'هند البقمي'].map(
      (name, idx) => ({
        id: `donor-${idx + 1}`,
        name,
        email: `donor${idx + 1}@ammar.demo`,
        role: 'donor' as const,
        city: ['مكة المكرمة', 'المدينة المنورة', 'الرياض', 'جدة'][idx % 4],
        walletBalance: 6500,
        openingBalance: 6500,
        active: true,
        avatarColor: idx % 2 === 0 ? '#234E3F' : '#3A6B58',
      }),
    ),
  ];

  const mosques: Mosque[] = [];
  const needs: Need[] = [];
  const contributions: Contribution[] = [];
  const reservations: InKindReservation[] = [];
  const notifications: NotificationItem[] = [];
  const events: AuditEvent[] = [];
  const inventory: InventoryItem[] = [];
  const maintenance: MaintenanceTask[] = [];
  const reviews: MosqueReview[] = [];
  const messages: InternalMessage[] = [];
  const recurring: RecurringPledge[] = [];

  const categoryNames = Object.keys(CATEGORY_CONFIG);
  const prioritiesList: PriorityLevel[] = ['normal', 'medium', 'high', 'critical'];

  let mIndex = 0;
  let needCounter = 0;
  let contribCounter = 0;

  const styleKeys = ['hejazi', 'madinah', 'najdi', 'taif', 'eastern', 'asir'];
  for (let gIdx = 0; gIdx < MOSQUE_LOCATIONS.length; gIdx++) {
    const group = MOSQUE_LOCATIONS[gIdx];
    for (let sIdx = 0; sIdx < group.sites.length; sIdx++) {
      const [shortName, district, lat, lng] = group.sites[sIdx];
      mIndex += 1;
      const mosqueId = `m${String(mIndex).padStart(2, '0')}`;
      const mosqueName = `مسجد ${shortName}`;
      const capacity = 180 + ((mIndex * 95) % 620);
      const variedImageKey = sIdx === 0 ? group.imageKey : styleKeys[(mIndex + gIdx) % styleKeys.length];

      mosques.push({
        id: mosqueId,
        name: mosqueName,
        city: group.city,
        region: group.region,
        district,
        lat,
        lng,
        imageKey: variedImageKey,
        beforeImageKey: 'interior-before',
        afterImageKey: 'interior-after',
        capacity,
        builtYearHijri: 1408 + ((mIndex * 3) % 34),
        facilities: [
          'مصلى الرجال',
          ...(mIndex % 6 !== 5 ? ['مصلى النساء'] : []),
          'منطقة الوضوء',
          'مكتبة المصاحف',
          ...(mIndex % 3 !== 0 ? ['ساحة خارجية'] : []),
          ...(mIndex % 2 === 0 ? ['مواقف سيارات'] : []),
        ],
        description: `${mosqueName} في حي ${district} بمدينة ${group.city} — نموذج مسجد حيّ تجريبي يوضح حالة المرافق والاحتياجات وتطوّر الإعمار ثلاثي الأبعاد.`,
        hasWomenSection: mIndex % 6 !== 5,
        hasParking: mIndex % 2 === 0,
        wuduStations: 8 + (mIndex % 8),
        active: true,
        isIllustrative: true,
      });

      const featuredList = FEATURED_NEEDS[mIndex - 1];

      for (let j = 0; j < 6; j++) {
        needCounter += 1;
        const needId = `n${String(needCounter).padStart(3, '0')}`;
        const custom = featuredList?.[j];
        const category = custom?.category ?? categoryNames[(mIndex * 5 + j * 3) % categoryNames.length];
        const cfg = CATEGORY_CONFIG[category];
        const title = custom?.title ?? cfg.items[(mIndex + j) % cfg.items.length];
        const qty = custom?.qty ?? [1, 4, 8, 12, 5, 2][j];
        const cost = custom?.cost ?? Math.max(150, Math.round((cfg.defaultCost * (0.45 + ((mIndex + j) % 4) * 0.2)) / 50) * 50);

        const reviewStatus: ReviewStatus =
          j === 5 && mIndex % 7 === 3 ? 'pending' : j === 5 && mIndex % 11 === 0 ? 'rejected' : 'approved';

        const isCompleted =
          reviewStatus === 'approved' && ((j === 5 && mIndex % 3 === 1) || (j === 4 && mIndex % 8 === 2));

        const priority: PriorityLevel =
          custom?.priority ?? (j === 0 && mIndex % 4 === 1 ? 'critical' : prioritiesList[(mIndex + j) % 4]);

        const createdAt = isoAgo(30 + ((mIndex * 2 + j) % 25));

        const executionStage: ExecutionStage = isCompleted
          ? 'completed'
          : reviewStatus === 'approved' && j === 4 && mIndex % 6 === 1
            ? 'installed'
            : reviewStatus === 'approved' && j === 3 && mIndex % 9 === 0
              ? 'funded'
              : 'open';

        const timeline: Need['timeline'] = [
          {
            stage: 'submitted',
            label: 'تقديم الاحتياج',
            note: `رصد الاحتياج في ${ZONE_LABELS[cfg.zone]} وتقديمه للمراجعة`,
            actor: 'مدير المسجد',
            at: createdAt,
          },
        ];

        if (reviewStatus === 'approved') {
          timeline.push({
            stage: 'approved',
            label: 'اعتماد ونشر الاحتياج',
            note: 'تم التحقق من المواصفات ونشر الاحتياج في المنصة',
            actor: 'مالك عمّار',
            at: isoAgo(27 - (j % 4)),
          });
        }

        const isFeaturedCritical = mIndex === 1 && j === 0; // مسجد النور العزيزية صيانة مكيف: 1400 / 3200
        let raisedAmount = 0;

        if (reviewStatus === 'approved') {
          if (executionStage !== 'open') {
            raisedAmount = cost;
          } else if (isFeaturedCritical) {
            raisedAmount = 1400;
          } else {
            const ratios = [0, 0.25, 0.45, 0.65, 0.8, 0.15];
            raisedAmount = Math.floor((cost * ratios[(mIndex + j) % ratios.length]) / 50) * 50;
          }
        }

        if (raisedAmount > 0) {
          const splitA = Math.floor(raisedAmount * 0.55);
          const parts = [splitA, raisedAmount - splitA].filter((v) => v > 0);
          parts.forEach((amount, idxPart) => {
            contribCounter += 1;
            const isPrimaryDonor = mIndex <= 4 && j === 0 && idxPart === 0;
            const donorAcc = isPrimaryDonor ? users[1] : users[4 + ((mIndex + j + idxPart) % 8)];
            const anonymous = (mIndex + j + idxPart) % 5 === 0;
            const contribAt = isoAgo(16 - ((mIndex + j) % 8) - idxPart);

            contributions.push({
              id: `c-${needId}-${idxPart}`,
              receiptNo: `AMR-2026-${String(1000 + contribCounter)}`,
              userId: donorAcc.id,
              donorDisplayName: anonymous ? 'فاعل خير' : donorAcc.name,
              needId,
              mosqueId,
              amount,
              kind: 'wallet',
              anonymous,
              giftTo: idxPart === 1 && mIndex % 7 === 0 ? 'عن الوالدين' : '',
              recurringMonthly: isPrimaryDonor && mIndex === 1,
              createdAt: contribAt,
              status: 'succeeded',
            });
          });

          timeline.push({
            stage: 'contributed',
            label: 'مساهمات المجتمع',
            note: `بلغ إجمالي المساهمات ${raisedAmount} ر.س`,
            actor: 'المتبرعون',
            at: isoAgo(12),
          });
        }

        if (executionStage !== 'open') {
          timeline.push({
            stage: 'funded',
            label: 'اكتمال التمويل',
            note: 'اكتمل المبلغ المستهدف للاحتياج بنسبة 100%',
            actor: 'النظام المحلي',
            at: isoAgo(9),
          });
        }
        if (executionStage === 'installed' || executionStage === 'completed') {
          timeline.push(
            {
              stage: 'purchased',
              label: 'تأكيد الشراء',
              note: 'تم توفير البنود المطلوبة عبر المورد المعتمد',
              actor: 'إدارة المسجد',
              at: isoAgo(7),
            },
            {
              stage: 'received',
              label: 'استلام وتوثيق',
              note: 'تم استلام البنود ومطابقة الكميات في المسجد',
              actor: 'مدير المسجد',
              at: isoAgo(5),
            },
            {
              stage: 'installed',
              label: 'التركيب والتجهيز',
              note: `تم التركيب في ${ZONE_LABELS[cfg.zone]} وإجراء الفحص التشغيلي`,
              actor: 'الفريق الفني',
              at: isoAgo(3),
            },
          );
        }
        if (executionStage === 'completed') {
          timeline.push({
            stage: 'completed',
            label: 'اكتمال التنفيذ وظهور الأثر',
            note: 'تم توثيق الحالة بعد الإنجاز وتحديث النموذج ثلاثي الأبعاد',
            actor: 'مدير المسجد',
            at: isoAgo(1),
            photo: '/images/interior-after.webp',
          });
        }

        needs.push({
          id: needId,
          mosqueId,
          title,
          description:
            custom?.desc ??
            `احتياج تجريبي في ${ZONE_LABELS[cfg.zone]} بمسجد ${shortName} لتوفير (${title}) ومتابعة مراحل التركيب والتوثيق.`,
          category,
          zone: cfg.zone,
          quantity: qty,
          unitLabel: cfg.unit,
          cost,
          priority,
          reviewStatus,
          published: reviewStatus === 'approved',
          executionStage,
          photo: '/images/interior-before.webp',
          afterPhoto: executionStage === 'completed' ? '/images/interior-after.webp' : '',
          createdAt,
          updatedAt: isoAgo(1),
          seasonal: category === 'تجهيزات رمضان',
          timeline,
        });
      }

      // Inventory per mosque
      inventory.push(
        {
          id: `inv-${mosqueId}-1`,
          mosqueId,
          title: 'كراتين مياه 330 مل',
          category: 'مياه',
          quantity: 5 + (mIndex % 11),
          minThreshold: 10,
          unit: 'كرتون',
          updatedAt: isoAgo(2),
        },
        {
          id: `inv-${mosqueId}-2`,
          mosqueId,
          title: 'مناديل ورقية',
          category: 'مناديل',
          quantity: 4 + (mIndex % 9),
          minThreshold: 8,
          unit: 'ربطة',
          updatedAt: isoAgo(3),
        },
        {
          id: `inv-${mosqueId}-3`,
          mosqueId,
          title: 'مصاحف شريفة',
          category: 'مصاحف وكتب',
          quantity: 24 + (mIndex % 20),
          minThreshold: 20,
          unit: 'نسخة',
          updatedAt: isoAgo(4),
        },
      );

      // Maintenance tasks per mosque
      maintenance.push(
        {
          id: `mnt-${mosqueId}-1`,
          mosqueId,
          zone: 'ac',
          title: 'تنظيف فلاتر وحدات التكييف وفحص التبريد',
          dueDate: new Date(now + ((mIndex % 9) + 2) * day).toISOString().slice(0, 10),
          frequency: 'monthly',
          status: mIndex % 4 === 0 ? 'done' : 'open',
          notes: 'صيانة وقائية دورية قبل أوقات الذروة.',
          createdAt: isoAgo(10),
        },
        {
          id: `mnt-${mosqueId}-2`,
          mosqueId,
          zone: 'wudu',
          title: 'فحص حنفيات منطقة الوضوء وتصريف المياه',
          dueDate: new Date(now + ((mIndex % 6) + 4) * day).toISOString().slice(0, 10),
          frequency: 'quarterly',
          status: mIndex % 3 === 0 ? 'in_progress' : 'open',
          notes: 'تأكد من سلامة الموفرات وعدم وجود تسريب.',
          createdAt: isoAgo(6),
        },
      );
    }
  }

  // Seed in-kind reservations (12 rich records across statuses)
  const sampleReservationSeeds: Array<{ needIdx: number; status: InKindReservation['status']; daysOffset: number }> = [
    { needIdx: 1, status: 'active', daysOffset: 2 },
    { needIdx: 2, status: 'received', daysOffset: -3 },
    { needIdx: 7, status: 'active', daysOffset: 3 },
    { needIdx: 11, status: 'extended', daysOffset: 4 },
    { needIdx: 14, status: 'received', daysOffset: -5 },
    { needIdx: 19, status: 'active', daysOffset: 2 },
    { needIdx: 25, status: 'cancelled', daysOffset: -1 },
    { needIdx: 31, status: 'received', daysOffset: -6 },
  ];
  sampleReservationSeeds.forEach((item, idx) => {
    const need = needs[item.needIdx];
    if (!need) return;
    const code = `RSV-2026-${String(410 + idx)}`;
    reservations.push({
      id: `rsv-seed-${idx + 1}`,
      code,
      qrPayload: JSON.stringify({ code, needId: need.id, mosqueId: need.mosqueId, demo: true }),
      needId: need.id,
      mosqueId: need.mosqueId,
      userId: idx % 2 === 0 ? 'donor' : `donor-${(idx % 6) + 1}`,
      donorName: idx % 2 === 0 ? 'سارة العتيبي' : users[4 + (idx % 6)].name,
      quantity: Math.max(1, Math.min(need.quantity, 2 + (idx % 3))),
      estimatedValue: Math.round(need.cost * 0.4),
      deliveryMethod: idx % 2 === 0 ? 'self_dropoff' : 'courier_demo',
      status: item.status,
      expiresAt: new Date(now + item.daysOffset * day).toISOString(),
      createdAt: isoAgo(4 + idx),
      receivedAt: item.status === 'received' ? isoAgo(2) : undefined,
      proofPhoto: item.status === 'received' ? '/images/interior-after.webp' : undefined,
      receiptProofNo: item.status === 'received' ? `RCV-${2100 + idx}` : undefined,
      thankYouNote: item.status === 'received' ? 'جزاكم الله خيرًا، تم الاستلام والتوثيق بنجاح.' : undefined,
    });
  });

  // Seed sample reviews & internal messages
  reviews.push(
    {
      id: 'rev-1',
      mosqueId: 'm01',
      userId: 'donor',
      authorName: 'سارة العتيبي',
      rating: 5,
      comment: 'تجربة توثيق رائعة ووضوح كامل في عرض احتياجات مصلى الرجال وسجل الصيانة.',
      createdAt: isoAgo(5),
    },
    {
      id: 'rev-2',
      mosqueId: 'm07',
      userId: 'donor-1',
      authorName: 'عبدالعزيز السالم',
      rating: 5,
      comment: 'سرعة استجابة مدير المسجد في توثيق الاستلام عبر جواز الأثر أعطت ثقة كبيرة.',
      createdAt: isoAgo(3),
    },
    {
      id: 'rev-3',
      mosqueId: 'm11',
      userId: 'donor-2',
      authorName: 'نورة القحطاني',
      rating: 4,
      comment: 'الموقع منظم وهناك اهتمام واضح بكبار السن ومصلى النساء.',
      createdAt: isoAgo(2),
    },
  );

  messages.push(
    {
      id: 'msg-1',
      mosqueId: 'm01',
      senderId: 'donor',
      senderName: 'سارة العتيبي',
      senderRole: 'donor',
      subject: 'موعد تسليم كراتين المياه',
      body: 'السلام عليكم، هل يتواجد المشرف بعد صلاة العصر لاستلام المساهمة العينية؟',
      reply: 'وعليكم السلام، نعم بإذن الله، باب الخدمة الشرقي مفتوح من بعد العصر حتى العشاء.',
      repliedAt: isoAgo(1),
      createdAt: isoAgo(2),
    },
  );

  recurring.push({
    id: 'rec-1',
    userId: 'donor',
    needId: 'n001',
    mosqueId: 'm01',
    amount: 200,
    cadence: 'monthly',
    active: true,
    nextChargeAt: new Date(now + 25 * day).toISOString(),
    createdAt: isoAgo(5),
  });

  notifications.push(
    {
      id: 'notif-1',
      userId: 'donor',
      targetRole: 'donor',
      title: 'مرحبًا بك في عمّار (نسخة تجريبية)',
      body: 'رصيدك الافتراضي 15,000 ر.س جاهز لتجربة المساهمات وجواز الأثر والعمل دون إنترنت.',
      category: 'system',
      link: '/journey',
      read: false,
      createdAt: isoAgo(1),
    },
    {
      id: 'notif-2',
      userId: 'manager',
      targetRole: 'manager',
      title: 'حجز عيني جديد في مسجد النور',
      body: 'تم إنشاء حجز تجريبي برقم RSV-2026-410 لكراتين المياه — بانتظار الاستلام.',
      category: 'reservation',
      link: '/manager',
      read: false,
      createdAt: isoAgo(1),
    },
    {
      id: 'notif-3',
      userId: 'admin',
      targetRole: 'admin',
      title: 'احتياجات بانتظار المراجعة',
      body: 'توجد عدة احتياجات جديدة من مدراء المساجد جاهزة للاعتماد أو الرفض.',
      category: 'moderation',
      link: '/admin',
      read: false,
      createdAt: isoAgo(1),
    },
  );

  events.push(
    {
      id: 'evt-seed-1',
      action: 'SEED_INIT',
      summary: 'تهيئة قاعدة البيانات المحلية بـ 36 مسجدًا و216 احتياجًا تجريبيًا',
      actorId: 'admin',
      actorName: 'مالك عمّار',
      actorRole: 'admin',
      createdAt: isoAgo(15),
    },
    {
      id: 'evt-seed-2',
      action: 'NEED_COMPLETED',
      summary: 'اكتمال تنفيذ وتوثيق احتياج غسيل وتجديد السجاد في نموذج المسجد',
      actorId: 'manager',
      actorName: 'عبدالله الحربي',
      actorRole: 'manager',
      mosqueId: 'm01',
      needId: 'n006',
      createdAt: isoAgo(2),
    },
  );

  // Sync donor openingBalance with seed contributions
  for (const user of users) {
    const spent = contributions.filter((c) => c.userId === user.id).reduce((s, c) => s + c.amount, 0);
    user.openingBalance = user.walletBalance + spent;
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    revision: 1,
    activeRole: 'donor',
    activeUserId: 'donor',
    users,
    mosques,
    needs,
    contributions,
    reservations,
    notifications,
    events,
    inventory,
    maintenance,
    reviews,
    messages,
    recurring,
    categories: Object.fromEntries(Object.entries(CATEGORY_CONFIG).map(([k, v]) => [k, v.items])),
    drafts: {},
    profiles: Object.fromEntries(users.map((u) => [u.id, emptyProfile()])),
    settings: defaultSettings(),
  };
}
