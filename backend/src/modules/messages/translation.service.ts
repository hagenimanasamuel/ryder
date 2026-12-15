import type { Locale } from '@prisma/client';
import { env } from '../../config/env.js';

interface PhraseEntry {
  en: string;
  rw: string;
  ar: string;
  keywords: string[];
}

const PHRASEBOOK: PhraseEntry[] = [
  {
    en: 'Hello, how are you?',
    rw: 'Muraho, amakuru?',
    ar: 'مرحباً، كيف حالك؟',
    keywords: ['hello', 'hi', 'muraho', 'amakuru', 'mwaramutse', 'mwiriwe', 'مرحبا', 'أهلا', 'السلام'],
  },
  {
    en: 'Where are you right now?',
    rw: 'Uri hehe ubu?',
    ar: 'أين أنت الآن؟',
    keywords: ['where are you', 'uri hehe', 'uri he', 'hehe', 'أين أنت', 'فينك'],
  },
  {
    en: 'I am at the main gate.',
    rw: 'Ndi ku irembo rikuru.',
    ar: 'أنا عند البوابة الرئيسية.',
    keywords: ['main gate', 'at the gate', 'ku irembo', 'irembo', 'عند البوابة', 'البوابة'],
  },
  {
    en: 'I am waiting for you.',
    rw: 'Ndagutegereje.',
    ar: 'أنا في انتظارك.',
    keywords: ['waiting', 'ntegereje', 'ndategereje', 'ndagutegereje', 'انتظار', 'أنتظر'],
  },
  {
    en: 'I am on my way and will arrive in a few minutes.',
    rw: 'Ndi mu nzira, ndagerayo mu minota mike.',
    ar: 'أنا في الطريق وسأصل خلال دقائق قليلة.',
    keywords: ['on my way', 'coming', 'minutes', 'ndaje', 'mu nzira', 'minota', 'في الطريق', 'دقائق'],
  },
  {
    en: 'Please wait 5 minutes for me.',
    rw: 'Nyamuneka untegereze iminota 5.',
    ar: 'من فضلك انتظرني 5 دقائق.',
    keywords: ['wait 5', '5 minutes', 'tegereza', 'iminota', 'انتظرني'],
  },
  {
    en: 'How many seats are available?',
    rw: 'Hari imyanya ingahe isigaye?',
    ar: 'كم عدد المقاعد المتاحة؟',
    keywords: ['how many seats', 'seats available', 'imyanya ingahe', 'imyanya', 'مقاعد', 'مقعد'],
  },
  {
    en: 'I want to book a seat.',
    rw: 'Nshaka gufata umwanya.',
    ar: 'أريد حجز مقعد.',
    keywords: ['book a seat', 'request a seat', 'nshaka umwanya', 'gufata umwanya', 'حجز مقعد', 'مقعد'],
  },
  {
    en: 'Where can you pick me up?',
    rw: 'Ushobora kumfatira hehe?',
    ar: 'أين يمكنك استلامي / أخذي من الطريق؟',
    keywords: ['pick me up', 'pickup', 'kumfatira', 'aho gufatira', 'استلام', 'تأخذني'],
  },
  {
    en: 'I shared my pickup location on the map.',
    rw: 'Nasangiye aho ndi ku ikarita.',
    ar: 'لقد شاركت موقع التقاءي على الخريطة.',
    keywords: ['shared my location', 'location', 'map', 'ikarita', 'aho ndi', 'موقعي', 'الخريطة'],
  },
  {
    en: 'When are you departing?',
    rw: 'Urahaguruka ryari?',
    ar: 'متى ستغادر؟',
    keywords: ['when', 'depart', 'leaving', 'ryari', 'uhaguruka', 'urahaguruka', 'متى تغادر', 'المغادرة'],
  },
  {
    en: 'I am ready to leave now.',
    rw: 'Niteguye guhaguruka ubu.',
    ar: 'أنا مستعد للمغادرة الآن.',
    keywords: ['ready to leave', 'leaving now', 'niteguye', 'guhaguruka ubu', 'مستعد للمغادرة'],
  },
  {
    en: 'How much is the price per seat?',
    rw: 'Igiciro ku mwanya ni angahe?',
    ar: 'كم سعر المقعد الواحد؟',
    keywords: ['price', 'how much', 'igiciro', 'angahe', 'amafaranga', 'كم السعر', 'سعر'],
  },
  {
    en: 'Thank you very much.',
    rw: 'Murakoze cyane.',
    ar: 'شكراً جزيلاً.',
    keywords: ['thank you', 'thanks', 'murakoze', 'urakoze', 'شكرا', 'شكراً'],
  },
  {
    en: 'Yes, confirmed.',
    rw: 'Yego, byemejwe.',
    ar: 'نعم، تم التأكيد.',
    keywords: ['yes', 'confirmed', 'okay', 'ok', 'yego', 'byemejwe', 'نعم', 'حسنا', 'مؤكد'],
  },
  {
    en: 'Sorry, the car is full now.',
    rw: 'Mbabarira, imodoka yuzuye ubu.',
    ar: 'عذراً، السيارة ممتلئة الآن.',
    keywords: ['sorry', 'full', 'no seats', 'yuzuye', 'mbabarira', 'عذرا', 'ممتلئة'],
  },
];

const TOKEN_DICTIONARY: Array<{ en: string; rw: string; ar: string }> = [
  { en: 'car', rw: 'imodoka', ar: 'سيارة' },
  { en: 'driver', rw: 'umushoferi', ar: 'سائق' },
  { en: 'passenger', rw: 'umugenzi', ar: 'راكب' },
  { en: 'seat', rw: 'umwanya', ar: 'مقعد' },
  { en: 'seats', rw: 'imyanya', ar: 'مقاعد' },
  { en: 'now', rw: 'ubu', ar: 'الآن' },
  { en: 'today', rw: 'uyu munsi', ar: 'اليوم' },
  { en: 'tomorrow', rw: 'ejo', ar: 'غداً' },
  { en: 'morning', rw: 'mu gitondo', ar: 'صباحاً' },
  { en: 'afternoon', rw: 'nimugoroba', ar: 'مساءً' },
  { en: 'gate', rw: 'irembo', ar: 'بوابة' },
  { en: 'road', rw: 'umuhanda', ar: 'طريق' },
  { en: 'near', rw: 'hafi ya', ar: 'بالقرب من' },
  { en: 'wait', rw: 'tegereza', ar: 'انتظر' },
  { en: 'coming', rw: 'ndaje', ar: 'قادم' },
  { en: 'here', rw: 'hano', ar: 'هنا' },
  { en: 'there', rw: 'hariya', ar: 'هناك' },
  { en: 'yes', rw: 'yego', ar: 'نعم' },
  { en: 'no', rw: 'oya', ar: 'لا' },
  { en: 'please', rw: 'nyamuneka', ar: 'من فضلك' },
  { en: 'thanks', rw: 'murakoze', ar: 'شكراً' },
  { en: 'price', rw: 'igiciro', ar: 'السعر' },
  { en: 'location', rw: 'aho uri', ar: 'الموقع' },
  { en: 'minutes', rw: 'iminota', ar: 'دقائق' },
];

export function detectLocaleFromText(text: string, fallback: Locale = 'en'): Locale {
  if (/[\u0600-\u06FF]/.test(text)) {
    return 'ar';
  }
  const lower = text.toLowerCase();
  const rwHints = [
    'muraho',
    'amakuru',
    'murakoze',
    'urakoze',
    'yego',
    'oya',
    'ndaje',
    'ntegereje',
    'imyanya',
    'umwanya',
    'imodoka',
    'irembo',
    'hehe',
    'ryari',
    'nshaka',
    'nyamuneka',
    'iminota',
    'mu nzira',
    'igiciro',
    'umushoferi',
  ];
  if (rwHints.some((hint) => lower.includes(hint))) {
    return 'rw';
  }
  return fallback;
}

function builtInTranslate(text: string, targetLocale: Locale): string {
  const normalized = text.trim().toLowerCase();
  const matchedPhrases: string[] = [];

  for (const entry of PHRASEBOOK) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      matchedPhrases.push(entry[targetLocale]);
    }
  }

  if (matchedPhrases.length > 0) {
    return Array.from(new Set(matchedPhrases)).join(' ');
  }

  // Word-level fallback replacement across known mobility terms
  const words = text.split(/\s+/);
  let replacedAny = false;
  const translatedWords = words.map((rawWord) => {
    const clean = rawWord.toLowerCase().replace(/[.,!?؟،]/g, '');
    const match = TOKEN_DICTIONARY.find(
      (item) =>
        item.en.toLowerCase() === clean ||
        item.rw.toLowerCase() === clean ||
        item.ar === clean
    );
    if (match) {
      replacedAny = true;
      return match[targetLocale];
    }
    return rawWord;
  });

  return replacedAny ? translatedWords.join(' ') : text;
}

export async function translateMessageText(
  text: string,
  sourceLocaleHint: Locale,
  targetLocale: Locale
): Promise<{
  translatedText: string;
  detectedSourceLocale: Locale;
  provider: 'external' | 'built-in';
}> {
  const detected = detectLocaleFromText(text, sourceLocaleHint);

  if (detected === targetLocale) {
    return {
      translatedText: text,
      detectedSourceLocale: detected,
      provider: 'built-in',
    };
  }

  if (env.TRANSLATE_API_URL) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(env.TRANSLATE_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: text,
          source: detected,
          target: targetLocale,
          format: 'text',
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = (await res.json()) as { translatedText?: string };
        if (json.translatedText) {
          return {
            translatedText: json.translatedText,
            detectedSourceLocale: detected,
            provider: 'external',
          };
        }
      }
    } catch {
      // Fallback to built-in translator when external translation service is unreachable
    }
  }

  return {
    translatedText: builtInTranslate(text, targetLocale),
    detectedSourceLocale: detected,
    provider: 'built-in',
  };
}
