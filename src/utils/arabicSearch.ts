const DIACRITICS_REGEX = /[\u064B-\u065F\u0670]/g;

export function normalizeArabic(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(DIACRITICS_REGEX, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ');
}

const SYNONYMS: Record<string, string[]> = {
  مكيف: ['تكييف', 'تبريد', 'مكيفات', 'سبليت', 'شباك', 'كمبروسر', 'مروحه'],
  مياه: ['ماء', 'شرب', 'براد', 'براده', 'كراتين', 'سقيا', 'سقايه'],
  مصحف: ['قران', 'مصاحف', 'كتب', 'اذكار', 'تفسير', 'حامل'],
  سجاد: ['فرش', 'موكيت', 'سجاده', 'مصلي'],
  عطر: ['عود', 'بخور', 'مسك', 'فواحه', 'معطر', 'مبخره'],
  صوت: ['سماعه', 'صوتيات', 'ميكروفون', 'مايك', 'خطبه'],
  وضوء: ['سباكه', 'مغسله', 'حنفيه', 'نظافه', 'صابون', 'حمامات'],
  اضاءه: ['اناره', 'لمبه', 'نجفه', 'كهرباء', 'مصباح'],
  كبار: ['كراسي', 'مسنين', 'متحرك', 'اثاث'],
  مكه: ['مكه المكرمه', 'العزيزيه', 'الشوقيه', 'العوالي', 'الشرائع', 'الزاهر'],
  المدينه: ['المدينه المنوره', 'قربان', 'العهن'],
  الرياض: ['الياسمين', 'النرجس', 'حطين', 'الملقا', 'العارض'],
};

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

export function expandArabicTokens(query: string): string[] {
  const normalized = normalizeArabic(query);
  if (!normalized) return [];
  const baseTokens = normalized.split(' ').filter(Boolean);
  const expanded = new Set<string>(baseTokens);

  for (const token of baseTokens) {
    for (const [key, group] of Object.entries(SYNONYMS)) {
      const normKey = normalizeArabic(key);
      const normGroup = group.map(normalizeArabic);
      if (token.includes(normKey) || normGroup.some((g) => g.includes(token) || token.includes(g))) {
        expanded.add(normKey);
        normGroup.forEach((g) => expanded.add(g));
      }
    }
  }
  return Array.from(expanded);
}

export function scoreArabicMatch(query: string, fields: string[]): number {
  const normQuery = normalizeArabic(query);
  if (!normQuery) return 1;

  const haystack = normalizeArabic(fields.join(' '));
  if (haystack.includes(normQuery)) return 100;

  const tokens = expandArabicTokens(query);
  const words = haystack.split(' ').filter(Boolean);
  let score = 0;

  for (const token of tokens) {
    if (haystack.includes(token)) {
      score += 30;
      continue;
    }
    if (token.length >= 3) {
      for (const w of words) {
        if (Math.abs(w.length - token.length) <= 2 && levenshtein(token, w) <= 1) {
          score += 18;
          break;
        }
      }
    }
  }
  return score;
}
