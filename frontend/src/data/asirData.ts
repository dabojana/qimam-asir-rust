export type CityId =
  | 'all'
  | 'abha'
  | 'rijal-almaa'
  | 'balahmar'
  | 'balasmar'
  | 'namas'
  | 'tanomah';

export type PropertyType =
  | 'فيلا جبلية'
  | 'فيلا حديثة'
  | 'شاليه ومنتجع'
  | 'مجمع تجاري'
  | 'أرض استثمارية'
  | 'مزرعة ريفية';

export interface CityInfo {
  id: Exclude<CityId, 'all'>;
  name: string;
  lat: number;
  lng: number;
  elevationM: number;
  summerTempC: number;
  fogDaysPerYear: number;
  avgPricePerSqm: number;
  qoqGrowthPct: number;
  deals30d: number;
  tourismIndex: number;
  corridorOrder: number;
  tagline: string;
  color: string;
}

export interface DistrictZone {
  id: string;
  cityId: Exclude<CityId, 'all'>;
  cityName: string;
  name: string;
  lat: number;
  lng: number;
  elevationM: number;
  summerTempC: number;
  avgPricePerSqm: number;
  deals30d: number;
  qoqGrowthPct: number;
  tourismScore: number;
  tierLabel: string;
  tierColor: 'high' | 'mid' | 'growth';
}

export interface PropertyItem {
  id: string;
  title: string;
  cityId: Exclude<CityId, 'all'>;
  cityName: string;
  district: string;
  type: PropertyType;
  price: number; // SAR
  areaSqm: number;
  builtAreaSqm?: number;
  elevationM: number;
  summerTempC: number;
  fogDaysPerYear: number;
  expectedRoiPct: number;
  mojAvgPerSqm: number;
  airportDistanceKm: number;
  orientation: string;
  bedrooms?: number;
  bathrooms?: number;
  lat: number;
  lng: number;
  image?: string;
  isLandPlot?: boolean;
  surveyCode?: string;
  surveyDimensions?: string;
  falLicense: string;
  brokerLicense: string;
  deedStatus: string;
  description: string;
  features: string[];
  addedDaysAgo: number;
  badge?: string;
}

export interface MountainLandmark {
  id: string;
  name: string;
  cityId: Exclude<CityId, 'all'>;
  lat: number;
  lng: number;
  elevationM: number;
  category: string;
}

export type PoiCategory =
  | 'schools'
  | 'hospitals'
  | 'parks'
  | 'hotels'
  | 'services'
  | 'mosques'
  | 'cafes'
  | 'landmarks';

export interface NearbyPoi {
  id: string;
  name: string;
  category: PoiCategory;
  cityId: Exclude<CityId, 'all'>;
  lat: number;
  lng: number;
  rating: number;
  reviews: number;
}

export interface MojDealRecord {
  id: string;
  cityId: Exclude<CityId, 'all'>;
  cityName: string;
  district: string;
  category: 'سكني' | 'تجاري' | 'زراعي' | 'سياحي';
  areaSqm: number;
  pricePerSqm: number;
  totalValue: number;
  districtAvgPerSqm: number;
  timestampLabel: string;
  isNew?: boolean;
}

export const ASIR_CITIES: CityInfo[] = [
  {
    id: 'rijal-almaa',
    name: 'رجال ألمع',
    lat: 18.2116,
    lng: 42.2738,
    elevationM: 1680,
    summerTempC: 26.5,
    fogDaysPerYear: 95,
    avgPricePerSqm: 3890,
    qoqGrowthPct: 16.4,
    deals30d: 84,
    tourismIndex: 92,
    corridorOrder: 1,
    tagline: 'وجهة التراث العالمي والنزل الجبلية الفاخرة',
    color: '#059669',
  },
  {
    id: 'abha',
    name: 'أبها',
    lat: 18.2164,
    lng: 42.5053,
    elevationM: 2270,
    summerTempC: 23.2,
    fogDaysPerYear: 120,
    avgPricePerSqm: 4480,
    qoqGrowthPct: 10.6,
    deals30d: 280,
    tourismIndex: 90,
    corridorOrder: 2,
    tagline: 'العاصمة الإدارية والسياحية الأعلى سيولة',
    color: '#22C55E',
  },
  {
    id: 'balahmar',
    name: 'بلحمر',
    lat: 18.5835,
    lng: 42.3412,
    elevationM: 2420,
    summerTempC: 21.5,
    fogDaysPerYear: 142,
    avgPricePerSqm: 3390,
    qoqGrowthPct: 11.8,
    deals30d: 68,
    tourismIndex: 82,
    corridorOrder: 3,
    tagline: 'بوابة طريق السروات السياحي والتجاري',
    color: '#14B8A6',
  },
  {
    id: 'balasmar',
    name: 'بلسمر',
    lat: 18.7868,
    lng: 42.2562,
    elevationM: 2515,
    summerTempC: 21.0,
    fogDaysPerYear: 158,
    avgPricePerSqm: 3560,
    qoqGrowthPct: 12.9,
    deals30d: 62,
    tourismIndex: 85,
    corridorOrder: 4,
    tagline: 'غابات العرعر الكثيفة والمطلات الضبابية',
    color: '#64748B',
  },
  {
    id: 'tanomah',
    name: 'تنومة',
    lat: 18.9186,
    lng: 42.1685,
    elevationM: 2310,
    summerTempC: 21.8,
    fogDaysPerYear: 138,
    avgPricePerSqm: 3420,
    qoqGrowthPct: 13.4,
    deals30d: 71,
    tourismIndex: 87,
    corridorOrder: 5,
    tagline: 'مدرجات جبل منعا والمزارع الريفية الخضراء',
    color: '#F59E0B',
  },
  {
    id: 'namas',
    name: 'النماص',
    lat: 19.1225,
    lng: 42.1292,
    elevationM: 2540,
    summerTempC: 20.5,
    fogDaysPerYear: 168,
    avgPricePerSqm: 4250,
    qoqGrowthPct: 15.2,
    deals30d: 184,
    tourismIndex: 94,
    corridorOrder: 6,
    tagline: 'مدينة الضباب وأبرد مصايف السروات صيفاً',
    color: '#34D399',
  },
];

export const DISTRICT_ZONES: DistrictZone[] = [
  {
    id: 'abha-mahalah',
    cityId: 'abha',
    cityName: 'أبها',
    name: 'أبها — حي المحالة',
    lat: 18.2612,
    lng: 42.5668,
    elevationM: 2245,
    summerTempC: 23.5,
    avgPricePerSqm: 4790,
    deals30d: 148,
    qoqGrowthPct: 10.6,
    tourismScore: 84,
    tierLabel: 'ذروة سعرية (فوق 4,500 ر.س/م²)',
    tierColor: 'high',
  },
  {
    id: 'abha-manhal',
    cityId: 'abha',
    cityName: 'أبها',
    name: 'أبها — المنهل والحزام الدائري',
    lat: 18.2215,
    lng: 42.4922,
    elevationM: 2275,
    summerTempC: 23.0,
    avgPricePerSqm: 3920,
    deals30d: 132,
    qoqGrowthPct: 9.8,
    tourismScore: 88,
    tierLabel: 'متوسط نشط (3,500 – 4,500 ر.س/م²)',
    tierColor: 'mid',
  },
  {
    id: 'rijal-heritage',
    cityId: 'rijal-almaa',
    cityName: 'رجال ألمع',
    name: 'رجال ألمع — قرية رجال التراثية والشعبين',
    lat: 18.2116,
    lng: 42.2738,
    elevationM: 1680,
    summerTempC: 26.5,
    avgPricePerSqm: 3890,
    deals30d: 84,
    qoqGrowthPct: 16.4,
    tourismScore: 92,
    tierLabel: 'زخم سياحي مرتفع جداً',
    tierColor: 'high',
  },
  {
    id: 'balahmar-center',
    cityId: 'balahmar',
    cityName: 'بلحمر',
    name: 'بلحمر — مركز صبح وطريق السروات',
    lat: 18.5835,
    lng: 42.3412,
    elevationM: 2420,
    summerTempC: 21.5,
    avgPricePerSqm: 3390,
    deals30d: 68,
    qoqGrowthPct: 11.8,
    tourismScore: 82,
    tierLabel: 'فرصة نمو واعدة (أقل من 3,500 ر.س/م²)',
    tierColor: 'growth',
  },
  {
    id: 'balasmar-juniper',
    cityId: 'balasmar',
    cityName: 'بلسمر',
    name: 'بلسمر — مطل غابات العرعر',
    lat: 18.7868,
    lng: 42.2562,
    elevationM: 2515,
    summerTempC: 21.0,
    avgPricePerSqm: 3560,
    deals30d: 62,
    qoqGrowthPct: 12.9,
    tourismScore: 86,
    tierLabel: 'متوسط نشط ومناخ جبلي بارد',
    tierColor: 'mid',
  },
  {
    id: 'tanomah-manaa',
    cityId: 'tanomah',
    cityName: 'تنومة',
    name: 'تنومة — وادي ترج ومدرجات جبل منعا',
    lat: 18.9186,
    lng: 42.1685,
    elevationM: 2310,
    summerTempC: 21.8,
    avgPricePerSqm: 3420,
    deals30d: 71,
    qoqGrowthPct: 13.4,
    tourismScore: 87,
    tierLabel: 'فرصة نمو سياحي وزراعي',
    tierColor: 'growth',
  },
  {
    id: 'namas-khashram',
    cityId: 'namas',
    cityName: 'النماص',
    name: 'النماص — حي الخشرم (مطل جبل مرير)',
    lat: 19.1465,
    lng: 42.1195,
    elevationM: 2540,
    summerTempC: 20.5,
    avgPricePerSqm: 4650,
    deals30d: 86,
    qoqGrowthPct: 15.8,
    tourismScore: 95,
    tierLabel: 'ذروة سعرية (فوق 4,500 ر.س/م²)',
    tierColor: 'high',
  },
  {
    id: 'namas-center',
    cityId: 'namas',
    cityName: 'النماص',
    name: 'النماص — وسط المدينة وقمة الضباب',
    lat: 19.1185,
    lng: 42.1345,
    elevationM: 2515,
    summerTempC: 21.0,
    avgPricePerSqm: 3980,
    deals30d: 98,
    qoqGrowthPct: 14.5,
    tourismScore: 91,
    tierLabel: 'متوسط نشط وعائد مرتفع',
    tierColor: 'mid',
  },
];

export const PROPERTIES: PropertyItem[] = [
  {
    id: 'prop-namas-palace',
    title: 'قصر مطل السروات الحجري — النماص',
    cityId: 'namas',
    cityName: 'النماص',
    district: 'حي الخشرم (مطل جبل مرير)',
    type: 'فيلا جبلية',
    price: 3450000,
    areaSqm: 780,
    builtAreaSqm: 610,
    elevationM: 2540,
    summerTempC: 20.5,
    fogDaysPerYear: 168,
    expectedRoiPct: 9.4,
    mojAvgPerSqm: 4650,
    airportDistanceKm: 138,
    orientation: 'إطلالة غربية بانورامية على تهامة والضباب',
    bedrooms: 6,
    bathrooms: 7,
    lat: 19.1465,
    lng: 42.1195,
    image: '/images/villa_soudah_cliff.jpg',
    falLicense: 'FAL-7200419821',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني محدث ومفرز',
    description:
      'تحفة معمارية مبنية بحجر السروات الطبيعي على حافة مطل جبل مرير، مع تراس معلق بإطلالة مفتوحة على سحب تهامة ونظام تدفئة أرضية متكامل.',
    features: [
      'واجهة حجرية طبيعية معزولة حرارياً',
      'تراس زجاجي بانورامي معلق على الضباب',
      'تدفئة أرضية وموقد شتوي داخلي',
      'مصعد بانورامي وموقف لـ 4 سيارات',
      'جناح ضيافة مستقل بمدخل خاص',
    ],
    addedDaysAgo: 2,
    badge: 'الأكثر طلباً',
  },
  {
    id: 'prop-rijal-lodge',
    title: 'نُزل ومطل التراث الجبلي — رجال ألمع',
    cityId: 'rijal-almaa',
    cityName: 'رجال ألمع',
    district: 'قرية رجال التراثية والشعبين',
    type: 'شاليه ومنتجع',
    price: 3250000,
    areaSqm: 890,
    builtAreaSqm: 540,
    elevationM: 1680,
    summerTempC: 26.5,
    fogDaysPerYear: 95,
    expectedRoiPct: 12.2,
    mojAvgPerSqm: 3890,
    airportDistanceKm: 64,
    orientation: 'إطلالة جنوبية غربية على المدرجات الحجرية',
    bedrooms: 5,
    bathrooms: 6,
    lat: 18.2116,
    lng: 42.2738,
    image:
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
    falLicense: 'FAL-7200419904',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني محدث وترخيص سياحي جاهز',
    description:
      'نزل بوتيكي فاخر يمزج العمارة العسيرية الحجرية الأصيلة بالتشطيب الفندقي الحديث، بعائد موسمي استثنائي طوال العام قرب القرية التراثية.',
    features: [
      '4 أجنحة فندقية مستقلة بمطلات جبلية',
      'مسبح لا متناهي مدفأ بإطلالة الوادي',
      'تصميم مستوحى من القط العسيري والحجر المروي',
      'إشغال سياحي متوقع يتجاوز 72% سنوياً',
      'مساحة استقبال ومقهى خاص للنزلاء',
    ],
    addedDaysAgo: 1,
    badge: 'أعلى عائد سياحي',
  },
  {
    id: 'prop-abha-oasis',
    title: 'فيلا الواحة المعمارية — حي المحالة أبها',
    cityId: 'abha',
    cityName: 'أبها',
    district: 'حي المحالة',
    type: 'فيلا حديثة',
    price: 2890000,
    areaSqm: 625,
    builtAreaSqm: 520,
    elevationM: 2245,
    summerTempC: 23.5,
    fogDaysPerYear: 120,
    expectedRoiPct: 8.1,
    mojAvgPerSqm: 4790,
    airportDistanceKm: 14,
    orientation: 'واجهة شمالية شرقية على حديقة وممشى',
    bedrooms: 5,
    bathrooms: 6,
    lat: 18.2612,
    lng: 42.5668,
    image:
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=85',
    falLicense: 'FAL-7200419755',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني محدث وشهادة إتمام بناء',
    description:
      'فيلا سكنية فاخرة في قلب حي المحالة بأبها، صُممت بخطوط هندسية هادئة وفناء مركزي يربط المجالس والصالونات العائلية بالطبيعة المعتدلة طوال العام.',
    features: [
      'فناء مركزي بمسطح مائي وأشجار زيتون',
      'نظام منزل ذكي متكامل (إضاءة وتكييف وأمان)',
      'على بُعد 12 دقيقة من مطار أبها الدولي',
      'مطبخ رئيسي ومطبخ تحضيري مجهز بالكامل',
      'كود البناء السعودي وضمانات إنشائية 10 سنوات',
    ],
    addedDaysAgo: 3,
    badge: 'قرب المطار',
  },
  {
    id: 'prop-tanomah-farm',
    title: 'مزرعة ودار مدرجات جبل منعا — تنومة',
    cityId: 'tanomah',
    cityName: 'تنومة',
    district: 'وادي ترج ومدرجات جبل منعا',
    type: 'مزرعة ريفية',
    price: 2250000,
    areaSqm: 2850,
    builtAreaSqm: 340,
    elevationM: 2310,
    summerTempC: 21.8,
    fogDaysPerYear: 138,
    expectedRoiPct: 8.9,
    mojAvgPerSqm: 865,
    airportDistanceKm: 112,
    orientation: 'إطلالة شرقية على مدرجات جبل منعا',
    bedrooms: 4,
    bathrooms: 4,
    lat: 18.9186,
    lng: 42.1685,
    image: '/images/prop_tanomah_estate.jpg',
    falLicense: 'FAL-7200419612',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني زراعي وسكني موثق',
    description:
      'ملاذ ريفي فريد في تنومة يجمع بين الاستثمار الزراعي السياحي والسكن الهادئ بين مدرجات خضراء خصبة ومناخ جبلي معتدل طوال أشهر الصيف.',
    features: [
      'أكثر من 140 شجرة رمان ولوز وزيتون مثمرة',
      'بئر ارتوازي مرخص وشبكة ري بالتنقيط',
      'دار ضيافة حجرية مع قناة مائية هادئة',
      'جلسات خارجية وسط المدرجات الخضراء',
      'إمكانية التطوير إلى نزل ريفي سياحي',
    ],
    addedDaysAgo: 4,
  },
  {
    id: 'prop-balasmar-juniper',
    title: 'فيلا ومطل غابات العرعر — بلسمر',
    cityId: 'balasmar',
    cityName: 'بلسمر',
    district: 'مطل غابات العرعر',
    type: 'فيلا جبلية',
    price: 2580000,
    areaSqm: 820,
    builtAreaSqm: 495,
    elevationM: 2515,
    summerTempC: 21.0,
    fogDaysPerYear: 158,
    expectedRoiPct: 9.8,
    mojAvgPerSqm: 3560,
    airportDistanceKm: 88,
    orientation: 'إطلالة غربية مباشرة على غابات العرعر والوادي',
    bedrooms: 5,
    bathrooms: 5,
    lat: 18.7868,
    lng: 42.2562,
    image:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    falLicense: 'FAL-7200419540',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني محدث ومفرز',
    description:
      'فيلا جبلية معاصرة تعانق أشجار العرعر المعمرة على ارتفاع 2,515 متراً، مصممة بواجهات زجاجية واسعة لتجربة سكنية ومصيفية استثنائية.',
    features: [
      'محاطة بغابات العرعر الطبيعية من جهتين',
      'نوافذ دبل جلاس عازلة للصوت والبرودة',
      'سطح بانورامي مجهز للجلسات الصيفية',
      'سعر أقل من متوسط النطاق بـ 11%',
      'خزان مياه أرضي بسعة 60 طن',
    ],
    addedDaysAgo: 5,
  },
  {
    id: 'prop-balahmar-boulevard',
    title: 'مجمع بوليفارد السروات التجاري — بلحمر',
    cityId: 'balahmar',
    cityName: 'بلحمر',
    district: 'مركز صبح — طريق السروات',
    type: 'مجمع تجاري',
    price: 4650000,
    areaSqm: 1450,
    builtAreaSqm: 1120,
    elevationM: 2420,
    summerTempC: 21.5,
    fogDaysPerYear: 142,
    expectedRoiPct: 10.6,
    mojAvgPerSqm: 3390,
    airportDistanceKm: 58,
    orientation: 'واجهة مباشرة 45 متراً على طريق الطائف - أبها السياحي',
    lat: 18.5835,
    lng: 42.3412,
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85',
    falLicense: 'FAL-7200419488',
    brokerLicense: '1200018490',
    deedStatus: 'صك تجاري إلكتروني وعقود إيجار موثقة في إيجار',
    description:
      'مجمع تجاري ومطاعم ومقاهي حديثة على المحور السياحي الرئيسي الرابط بين أبها والنماص، مؤجر بنسبة 90% لعلامات تجارية نشطة.',
    features: [
      '8 معارض ومقاهي بواجهات زجاجية مزدوجة الارتفاع',
      'دخل إيجاري سنوي موثق يقارب 492,000 ر.س',
      'مواقف خارجية منظمة تتسع لـ 32 مركبة',
      'جلسات بوليفارد خارجية بإطلالة جبلية',
      'نمو حركة المسافرين الصيفية +24% سنوياً',
    ],
    addedDaysAgo: 6,
    badge: 'مدر للدخل فوراً',
  },
  {
    id: 'prop-abha-soudah-chalet',
    title: 'منتجع شاليهات قمة السودة — أبها',
    cityId: 'abha',
    cityName: 'أبها',
    district: 'طريق السودة السياحي',
    type: 'شاليه ومنتجع',
    price: 3780000,
    areaSqm: 960,
    builtAreaSqm: 580,
    elevationM: 2650,
    summerTempC: 19.8,
    fogDaysPerYear: 175,
    expectedRoiPct: 11.4,
    mojAvgPerSqm: 4180,
    airportDistanceKm: 32,
    orientation: 'إطلالة غربية على قمم السودة والسحاب',
    bedrooms: 4,
    bathrooms: 5,
    lat: 18.2742,
    lng: 42.3715,
    image:
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=85',
    falLicense: 'FAL-7200419991',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني محدث وموافق لنظام السياحة',
    description:
      'مجموعة شاليهات فاخرة بتصميم معماري جبلي حديث في أعلى نقطة سكنية قرب مشروع قمم السودة، بإطلالة مباشرة على الضباب طوال الصيف.',
    features: [
      'أعلى ارتفاع سكني في المحفظة (2,650 م)',
      '3 وحدات ضيافة فاخرة بجاكوزي خارجي دافئ',
      'قرب مباشر من مشاريع قمم السودة التطويرية',
      'مواقد حطب حجرية وتراسات خشبية معالجة',
      'طلب حجوزات صيفية قياسي',
    ],
    addedDaysAgo: 1,
    badge: 'جديد · الأعلى ارتفاعاً',
  },
  {
    id: 'prop-abha-manhal-land',
    title: 'مخطط تلال المنهل — أرض سكنية فاخرة بأبها',
    cityId: 'abha',
    cityName: 'أبها',
    district: 'حي المنهل والحزام الدائري',
    type: 'أرض استثمارية',
    price: 1320000,
    areaSqm: 660,
    elevationM: 2275,
    summerTempC: 23.0,
    fogDaysPerYear: 118,
    expectedRoiPct: 8.5,
    mojAvgPerSqm: 2150,
    airportDistanceKm: 19,
    orientation: 'زاوية شمالية شرقية على شارعين (20م + 15م)',
    lat: 18.2215,
    lng: 42.4922,
    isLandPlot: true,
    surveyCode: 'ABH-2275-G',
    surveyDimensions: '30م × 22م',
    falLicense: 'FAL-7200419320',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني محدث جاهز للإفراغ الفوري',
    description:
      'قطعة أرض سكنية زاوية مستوية في أرقى مخططات حي المنهل بأبها، مكتملة الخدمات (كهرباء، مياه، ألياف بصرية) ومثالية لبناء فيلا فاخرة أو دوبلكسين.',
    features: [
      'أرض زاوية على شارعين 20م و 15م',
      'مخطط مساحي معتمد وكروكي تنظيمي جاهز',
      'تبعد 5 دقائق عن الحزام الدائري والخدمات',
      'سعر متر أقل من متوسط العدل بـ 7%',
      'مؤهلة لإعفاء المسكن الأول للمواطن',
    ],
    addedDaysAgo: 7,
  },
  {
    id: 'prop-namas-fog-land',
    title: 'أرض قمة الضباب التجارية السكنية — النماص',
    cityId: 'namas',
    cityName: 'النماص',
    district: 'وسط النماص — طريق الملك فيصل',
    type: 'أرض استثمارية',
    price: 1680000,
    areaSqm: 1200,
    elevationM: 2515,
    summerTempC: 21.0,
    fogDaysPerYear: 162,
    expectedRoiPct: 11.2,
    mojAvgPerSqm: 1520,
    airportDistanceKm: 132,
    orientation: 'واجهة غربية 40 متراً على الشارع التجاري',
    lat: 19.1185,
    lng: 42.1345,
    isLandPlot: true,
    surveyCode: 'NMS-2515-H',
    surveyDimensions: '40م × 30م',
    falLicense: 'FAL-7200419285',
    brokerLicense: '1200018490',
    deedStatus: 'صك تجاري سكني إلكتروني معتمد',
    description:
      'أرض استثمارية استراتيجية على المحور الرئيسي في النماص بتصريح متعدد الاستخدام (فندقي / شقق مخدومة / تجاري)، بمساحة مثالية للمطورين.',
    features: [
      'تصريح بناء حتى 4 أدوار (متعدد الاستخدام)',
      'واجهة تجارية عريضة 40 متراً',
      'قرب تام من المنتزهات والمرافق الحكومية',
      'معدل نمو قيمة الأراضي بالحي +14.5% سنوياً',
      'مخطط مساحي معتمد ومرتفع الإطلالة',
    ],
    addedDaysAgo: 8,
  },
  {
    id: 'prop-tanomah-eco-resort',
    title: 'أكواخ ومطل شلالات الدهناء — تنومة',
    cityId: 'tanomah',
    cityName: 'تنومة',
    district: 'قرب منتزه المحفار وشلال الدهناء',
    type: 'شاليه ومنتجع',
    price: 2640000,
    areaSqm: 1180,
    builtAreaSqm: 410,
    elevationM: 2350,
    summerTempC: 21.4,
    fogDaysPerYear: 145,
    expectedRoiPct: 11.6,
    mojAvgPerSqm: 2380,
    airportDistanceKm: 108,
    orientation: 'إطلالة شمالية غربية على الوادي والغابات',
    bedrooms: 4,
    bathrooms: 5,
    lat: 18.9421,
    lng: 42.1524,
    image:
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=85',
    falLicense: 'FAL-7200419877',
    brokerLicense: '1200018490',
    deedStatus: 'صك إلكتروني محدث وترخيص نزل ريفي',
    description:
      'منتجع بيئي مصغر يضم 3 أكواخ خشبية وحجرية فاخرة مجهزة بالكامل على بعد دقائق من شلال الدهناء، جاهز للتشغيل الفوري في منصات الحجز.',
    features: [
      '3 أكواخ مستقلة بإطلالات زجاجية وتدفئة',
      'جلسات شواء وممشى طبيعي بين الصخور',
      'تصنيف تشغيل سياحي مرتفع (4.9 نجوم)',
      'إيراد موسمي صيفي قوي خلال 4 أشهر ذروة',
      'نظام طاقة شمسية مساند للحديقة والممرات',
    ],
    addedDaysAgo: 2,
    badge: 'جاهز للتشغيل',
  },
];

export const MOUNTAIN_LANDMARKS: MountainLandmark[] = [
  {
    id: 'lm-airport',
    name: 'مطار أبها الدولي',
    cityId: 'abha',
    lat: 18.2404,
    lng: 42.6566,
    elevationM: 2090,
    category: 'مطار دولي',
  },
  {
    id: 'lm-soudah',
    name: 'منتزه قمم السودة',
    cityId: 'abha',
    lat: 18.2736,
    lng: 42.3694,
    elevationM: 2990,
    category: 'منتزه جبلي',
  },
  {
    id: 'lm-rijal',
    name: 'قرية رجال ألمع التراثية',
    cityId: 'rijal-almaa',
    lat: 18.2108,
    lng: 42.2732,
    elevationM: 1680,
    category: 'معلم تراثي',
  },
  {
    id: 'lm-balahmar',
    name: 'مركز بلحمر السياحي',
    cityId: 'balahmar',
    lat: 18.5835,
    lng: 42.3412,
    elevationM: 2420,
    category: 'محور السروات',
  },
  {
    id: 'lm-balasmar',
    name: 'غابات العرعر — بلسمر',
    cityId: 'balasmar',
    lat: 18.7868,
    lng: 42.2562,
    elevationM: 2515,
    category: 'منتزه طبيعي',
  },
  {
    id: 'lm-manaa',
    name: 'جبل منعا — تنومة',
    cityId: 'tanomah',
    lat: 18.9261,
    lng: 42.1642,
    elevationM: 2610,
    category: 'قمة جبلية',
  },
  {
    id: 'lm-mreer',
    name: 'جبل مرير — النماص',
    cityId: 'namas',
    lat: 19.1525,
    lng: 42.1155,
    elevationM: 2580,
    category: 'مطل ضبابي',
  },
];

export const POI_CATEGORIES: { id: PoiCategory; label: string; emoji: string }[] = [
  { id: 'parks', label: 'المنتزهات والحدائق', emoji: '🌲' },
  { id: 'hotels', label: 'الفنادق', emoji: '🏨' },
  { id: 'services', label: 'الخدمات والمولات', emoji: '🛍️' },
  { id: 'schools', label: 'المدارس', emoji: '🏫' },
  { id: 'hospitals', label: 'المستشفيات', emoji: '🏥' },
  { id: 'mosques', label: 'المساجد', emoji: '🕌' },
  { id: 'cafes', label: 'المقاهي', emoji: '☕' },
  { id: 'landmarks', label: 'المعالم', emoji: '⛰️' },
];

export const NEARBY_POIS: NearbyPoi[] = [
  // Abha — Parks, Hotels & Services
  { id: 'poi-1', name: 'حديقة أبو خيال البانورامية', category: 'parks', cityId: 'abha', lat: 18.2112, lng: 42.4955, rating: 4.6, reviews: 1840 },
  { id: 'poi-2', name: 'منتزه السلام — أبها', category: 'parks', cityId: 'abha', lat: 18.2485, lng: 42.5490, rating: 4.4, reviews: 920 },
  { id: 'poi-abha-p3', name: 'حديقة الأندلس — أبها', category: 'parks', cityId: 'abha', lat: 18.2238, lng: 42.5175, rating: 4.5, reviews: 760 },
  { id: 'poi-abha-p4', name: 'حديقة الشلال — أبها', category: 'parks', cityId: 'abha', lat: 18.2150, lng: 42.5025, rating: 4.6, reviews: 1140 },
  { id: 'poi-abha-p5', name: 'ممشى الضباب — أبها', category: 'parks', cityId: 'abha', lat: 18.2088, lng: 42.4870, rating: 4.8, reviews: 2650 },
  { id: 'poi-abha-p6', name: 'منتزه قمم السودة الوطني', category: 'parks', cityId: 'abha', lat: 18.2736, lng: 42.3694, rating: 4.8, reviews: 3420 },
  { id: 'poi-abha-h1', name: 'فندق قصر أبها (Abha Palace)', category: 'hotels', cityId: 'abha', lat: 18.2115, lng: 42.4868, rating: 4.5, reviews: 2180 },
  { id: 'poi-abha-h2', name: 'فندق بلو إن بوتيك — أبها', category: 'hotels', cityId: 'abha', lat: 18.2189, lng: 42.4995, rating: 4.6, reviews: 940 },
  { id: 'poi-abha-h3', name: 'فندق سيتادينز أبها (Citadines)', category: 'hotels', cityId: 'abha', lat: 18.2468, lng: 42.5872, rating: 4.7, reviews: 1320 },
  { id: 'poi-abha-h4', name: 'فندق شفا أبها', category: 'hotels', cityId: 'abha', lat: 18.2192, lng: 42.5078, rating: 4.3, reviews: 680 },
  { id: 'poi-abha-h5', name: 'أجنحة المحالة الفندقية — أبها', category: 'hotels', cityId: 'abha', lat: 18.2575, lng: 42.5620, rating: 4.5, reviews: 410 },
  { id: 'poi-abha-h6', name: 'منتجع سحاب السودة الفندقي', category: 'hotels', cityId: 'abha', lat: 18.2715, lng: 42.3780, rating: 4.7, reviews: 520 },
  { id: 'poi-abha-s1', name: 'الراشد مول — أبها', category: 'services', cityId: 'abha', lat: 18.2378, lng: 42.5645, rating: 4.5, reviews: 4120 },
  { id: 'poi-abha-s2', name: 'عسير مول — طريق الملك فهد', category: 'services', cityId: 'abha', lat: 18.2498, lng: 42.5920, rating: 4.4, reviews: 3850 },
  { id: 'poi-abha-s3', name: 'أمانة منطقة عسير', category: 'services', cityId: 'abha', lat: 18.2180, lng: 42.5060, rating: 4.3, reviews: 510 },
  { id: 'poi-abha-s4', name: 'جامعة الملك خالد — القريقر', category: 'services', cityId: 'abha', lat: 18.2490, lng: 42.5595, rating: 4.5, reviews: 1620 },
  { id: 'poi-3', name: 'مستشفى عسير المركزي', category: 'hospitals', cityId: 'abha', lat: 18.2340, lng: 42.5315, rating: 4.2, reviews: 640 },
  { id: 'poi-abha-med2', name: 'مستشفى أبها الخاص العالمي', category: 'hospitals', cityId: 'abha', lat: 18.2588, lng: 42.5735, rating: 4.4, reviews: 890 },
  { id: 'poi-4', name: 'مدارس منارات أبها الأهلية', category: 'schools', cityId: 'abha', lat: 18.2555, lng: 42.5590, rating: 4.5, reviews: 310 },
  { id: 'poi-5', name: 'جامع الملك فيصل الكبير', category: 'mosques', cityId: 'abha', lat: 18.2255, lng: 42.5082, rating: 4.8, reviews: 1120 },
  { id: 'poi-6', name: 'مقهى مطل الضباب المختص', category: 'cafes', cityId: 'abha', lat: 18.2630, lng: 42.5612, rating: 4.7, reviews: 780 },
  { id: 'poi-7', name: 'المدينة العالية — أبها', category: 'landmarks', cityId: 'abha', lat: 18.2195, lng: 42.5011, rating: 4.7, reviews: 2410 },

  // Rijal Almaa
  { id: 'poi-8', name: 'متحف وقرية رجال التراثية', category: 'landmarks', cityId: 'rijal-almaa', lat: 18.2108, lng: 42.2732, rating: 4.8, reviews: 3120 },
  { id: 'poi-9', name: 'مقهى كوخ العسل الجبلي', category: 'cafes', cityId: 'rijal-almaa', lat: 18.2135, lng: 42.2768, rating: 4.7, reviews: 540 },
  { id: 'poi-10', name: 'مستشفى رجال ألمع العام', category: 'hospitals', cityId: 'rijal-almaa', lat: 18.2195, lng: 42.2815, rating: 4.1, reviews: 215 },
  { id: 'poi-11', name: 'منتزه العوص السياحي', category: 'parks', cityId: 'rijal-almaa', lat: 18.2212, lng: 42.2690, rating: 4.5, reviews: 410 },
  { id: 'poi-12', name: 'جامع الشعبين الكبير', category: 'mosques', cityId: 'rijal-almaa', lat: 18.2140, lng: 42.2790, rating: 4.7, reviews: 190 },
  { id: 'poi-13', name: 'مدرسة رجال النموذجية', category: 'schools', cityId: 'rijal-almaa', lat: 18.2165, lng: 42.2750, rating: 4.4, reviews: 120 },

  // Balahmar
  { id: 'poi-14', name: 'منتزه الشعف — بلحمر', category: 'parks', cityId: 'balahmar', lat: 18.5890, lng: 42.3385, rating: 4.6, reviews: 460 },
  { id: 'poi-15', name: 'مقهى إطلالة السروات', category: 'cafes', cityId: 'balahmar', lat: 18.5812, lng: 42.3440, rating: 4.5, reviews: 310 },
  { id: 'poi-16', name: 'مستشفى بلحمر العام', category: 'hospitals', cityId: 'balahmar', lat: 18.5780, lng: 42.3490, rating: 4.1, reviews: 180 },
  { id: 'poi-17', name: 'جامع صبح المركزي', category: 'mosques', cityId: 'balahmar', lat: 18.5855, lng: 42.3400, rating: 4.7, reviews: 145 },
  { id: 'poi-18', name: 'مجمع مدارس بلحمر', category: 'schools', cityId: 'balahmar', lat: 18.5800, lng: 42.3360, rating: 4.3, reviews: 95 },
  { id: 'poi-19', name: 'مطل عقبة بلحمر', category: 'landmarks', cityId: 'balahmar', lat: 18.5910, lng: 42.3310, rating: 4.6, reviews: 520 },

  // Balasmar
  { id: 'poi-20', name: 'منتزه حظوة وغابات العرعر', category: 'parks', cityId: 'balasmar', lat: 18.7910, lng: 42.2520, rating: 4.7, reviews: 690 },
  { id: 'poi-21', name: 'مستشفى بلسمر العام', category: 'hospitals', cityId: 'balasmar', lat: 18.7820, lng: 42.2610, rating: 4.2, reviews: 230 },
  { id: 'poi-22', name: 'مقهى رذاذ العرعر', category: 'cafes', cityId: 'balasmar', lat: 18.7880, lng: 42.2580, rating: 4.6, reviews: 340 },
  { id: 'poi-23', name: 'جامع بلسمر الكبير', category: 'mosques', cityId: 'balasmar', lat: 18.7850, lng: 42.2595, rating: 4.8, reviews: 210 },
  { id: 'poi-24', name: 'مدارس بلسمر الأهلية', category: 'schools', cityId: 'balasmar', lat: 18.7835, lng: 42.2545, rating: 4.4, reviews: 110 },
  { id: 'poi-25', name: 'قمة جبل هادا — بلسمر', category: 'landmarks', cityId: 'balasmar', lat: 18.7960, lng: 42.2485, rating: 4.7, reviews: 420 },

  // Tanomah
  { id: 'poi-26', name: 'منتزه المحفار وشلال الدهناء', category: 'parks', cityId: 'tanomah', lat: 18.9400, lng: 42.1550, rating: 4.8, reviews: 1480 },
  { id: 'poi-27', name: 'مستشفى تنومة العام', category: 'hospitals', cityId: 'tanomah', lat: 18.9165, lng: 42.1745, rating: 4.3, reviews: 290 },
  { id: 'poi-28', name: 'مقهى مدرجات منعا', category: 'cafes', cityId: 'tanomah', lat: 18.9210, lng: 42.1670, rating: 4.7, reviews: 510 },
  { id: 'poi-29', name: 'جامع سبت تنومة', category: 'mosques', cityId: 'tanomah', lat: 18.9175, lng: 42.1710, rating: 4.8, reviews: 260 },
  { id: 'poi-30', name: 'مجمع مدارس تنومة النموذجي', category: 'schools', cityId: 'tanomah', lat: 18.9145, lng: 42.1695, rating: 4.5, reviews: 140 },
  { id: 'poi-31', name: 'مطل جبل عكران — تنومة', category: 'landmarks', cityId: 'tanomah', lat: 18.9285, lng: 42.1605, rating: 4.7, reviews: 640 },

  // Namas
  { id: 'poi-32', name: 'منتزه جبل مرير والضباب', category: 'parks', cityId: 'namas', lat: 19.1510, lng: 42.1165, rating: 4.8, reviews: 1950 },
  { id: 'poi-33', name: 'حديقة السلام — النماص', category: 'parks', cityId: 'namas', lat: 19.1205, lng: 42.1325, rating: 4.4, reviews: 610 },
  { id: 'poi-34', name: 'مستشفى النماص العام', category: 'hospitals', cityId: 'namas', lat: 19.1155, lng: 42.1390, rating: 4.3, reviews: 380 },
  { id: 'poi-35', name: 'قصر المقر التراثي', category: 'landmarks', cityId: 'namas', lat: 19.1365, lng: 42.1260, rating: 4.7, reviews: 2230 },
  { id: 'poi-36', name: 'محمصة ومقهى سحاب النماص', category: 'cafes', cityId: 'namas', lat: 19.1255, lng: 42.1290, rating: 4.8, reviews: 870 },
  { id: 'poi-37', name: 'جامع الملك فهد — النماص', category: 'mosques', cityId: 'namas', lat: 19.1190, lng: 42.1355, rating: 4.8, reviews: 420 },
  { id: 'poi-38', name: 'مدارس النماص النموذجية', category: 'schools', cityId: 'namas', lat: 19.1235, lng: 42.1310, rating: 4.5, reviews: 195 },
];

export const MOJ_MONTHLY_TRENDS = [
  { month: 'يناير', abha: 4050, namas: 3690, rijal: 3340, tanomah: 3010, balasmar: 3140, balahmar: 3020 },
  { month: 'فبراير', abha: 4110, namas: 3760, rijal: 3420, tanomah: 3070, balasmar: 3200, balahmar: 3065 },
  { month: 'مارس', abha: 4160, namas: 3830, rijal: 3490, tanomah: 3120, balasmar: 3250, balahmar: 3110 },
  { month: 'أبريل', abha: 4210, namas: 3910, rijal: 3560, tanomah: 3180, balasmar: 3310, balahmar: 3160 },
  { month: 'مايو', abha: 4270, namas: 3980, rijal: 3630, tanomah: 3230, balasmar: 3360, balahmar: 3210 },
  { month: 'يونيو', abha: 4320, namas: 4060, rijal: 3710, tanomah: 3290, balasmar: 3420, balahmar: 3260 },
  { month: 'يوليو', abha: 4390, namas: 4140, rijal: 3790, tanomah: 3340, balasmar: 3480, balahmar: 3310 },
  { month: 'أغسطس', abha: 4430, namas: 4190, rijal: 3840, tanomah: 3380, balasmar: 3510, balahmar: 3345 },
  { month: 'سبتمبر', abha: 4450, namas: 4215, rijal: 3860, tanomah: 3400, balasmar: 3535, balahmar: 3365 },
  { month: 'أكتوبر', abha: 4465, namas: 4235, rijal: 3875, tanomah: 3410, balasmar: 3550, balahmar: 3380 },
  { month: 'نوفمبر', abha: 4480, namas: 4250, rijal: 3890, tanomah: 3420, balasmar: 3560, balahmar: 3390 },
];

export const INITIAL_MOJ_DEALS: MojDealRecord[] = [
  {
    id: 'MOJ-ASR-94821',
    cityId: 'namas',
    cityName: 'النماص',
    district: 'حي الخشرم (مطل مرير)',
    category: 'سكني',
    areaSqm: 720,
    pricePerSqm: 4420,
    totalValue: 3182400,
    districtAvgPerSqm: 4650,
    timestampLabel: 'منذ 4 دقائق',
  },
  {
    id: 'MOJ-ASR-94819',
    cityId: 'abha',
    cityName: 'أبها',
    district: 'حي المحالة',
    category: 'سكني',
    areaSqm: 600,
    pricePerSqm: 4710,
    totalValue: 2826000,
    districtAvgPerSqm: 4790,
    timestampLabel: 'منذ 11 دقيقة',
  },
  {
    id: 'MOJ-ASR-94814',
    cityId: 'rijal-almaa',
    cityName: 'رجال ألمع',
    district: 'قرية رجال التراثية',
    category: 'سياحي',
    areaSqm: 840,
    pricePerSqm: 3950,
    totalValue: 3318000,
    districtAvgPerSqm: 3890,
    timestampLabel: 'منذ 19 دقيقة',
  },
  {
    id: 'MOJ-ASR-94808',
    cityId: 'balahmar',
    cityName: 'بلحمر',
    district: 'مركز صبح — طريق السروات',
    category: 'تجاري',
    areaSqm: 1100,
    pricePerSqm: 3290,
    totalValue: 3619000,
    districtAvgPerSqm: 3390,
    timestampLabel: 'منذ 28 دقيقة',
  },
  {
    id: 'MOJ-ASR-94802',
    cityId: 'tanomah',
    cityName: 'تنومة',
    district: 'مدرجات جبل منعا',
    category: 'زراعي',
    areaSqm: 2200,
    pricePerSqm: 910,
    totalValue: 2002000,
    districtAvgPerSqm: 960,
    timestampLabel: 'منذ 41 دقيقة',
  },
  {
    id: 'MOJ-ASR-94795',
    cityId: 'balasmar',
    cityName: 'بلسمر',
    district: 'مطل غابات العرعر',
    category: 'سكني',
    areaSqm: 750,
    pricePerSqm: 3480,
    totalValue: 2610000,
    districtAvgPerSqm: 3560,
    timestampLabel: 'منذ 52 دقيقة',
  },
  {
    id: 'MOJ-ASR-94788',
    cityId: 'abha',
    cityName: 'أبها',
    district: 'حي المنهل',
    category: 'سكني',
    areaSqm: 650,
    pricePerSqm: 3840,
    totalValue: 2496000,
    districtAvgPerSqm: 3920,
    timestampLabel: 'منذ ساعة',
  },
  {
    id: 'MOJ-ASR-94780',
    cityId: 'namas',
    cityName: 'النماص',
    district: 'وسط المدينة',
    category: 'تجاري',
    areaSqm: 950,
    pricePerSqm: 4120,
    totalValue: 3914000,
    districtAvgPerSqm: 3980,
    timestampLabel: 'منذ ساعة وربع',
  },
];

export const PROPERTY_TYPES: PropertyType[] = [
  'فيلا جبلية',
  'فيلا حديثة',
  'شاليه ومنتجع',
  'مجمع تجاري',
  'أرض استثمارية',
  'مزرعة ريفية',
];
