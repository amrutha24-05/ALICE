export interface SupportedLanguage {
  code: string;
  locale: string;
  name: string;
  nativeName: string;
  scriptHint: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  {
    code: 'en',
    locale: 'en-IN',
    name: 'English',
    nativeName: 'English',
    scriptHint: 'clear everyday English',
  },
  {
    code: 'te',
    locale: 'te-IN',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    scriptHint: 'Telugu script (తెలుగు)',
  },
  {
    code: 'hi',
    locale: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    scriptHint: 'Devanagari script (हिन्दी)',
  },
  {
    code: 'ta',
    locale: 'ta-IN',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    scriptHint: 'Tamil script (தமிழ்)',
  },
  {
    code: 'kn',
    locale: 'kn-IN',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    scriptHint: 'Kannada script (ಕನ್ನಡ)',
  },
  {
    code: 'ml',
    locale: 'ml-IN',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    scriptHint: 'Malayalam script (മലയാളം)',
  },
  {
    code: 'bn',
    locale: 'bn-IN',
    name: 'Bengali',
    nativeName: 'বাংলা',
    scriptHint: 'Bengali script (বাংলা)',
  },
  {
    code: 'mr',
    locale: 'mr-IN',
    name: 'Marathi',
    nativeName: 'मराठी',
    scriptHint: 'Devanagari script (मराठी)',
  },
  {
    code: 'gu',
    locale: 'gu-IN',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    scriptHint: 'Gujarati script (ગુજરાતી)',
  },
  {
    code: 'pa',
    locale: 'pa-IN',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    scriptHint: 'Gurmukhi script (ਪੰਜਾਬੀ)',
  },
  {
    code: 'or',
    locale: 'or-IN',
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    scriptHint: 'Odia script (ଓଡ଼ିଆ)',
  },
];

export function resolveSupportedLanguage(input: unknown): SupportedLanguage | null {
  if (typeof input !== 'string') {
    return null;
  }
  const normalized = input.trim().replace(/_/g, '-').toLowerCase();
  return (
    SUPPORTED_LANGUAGES.find(
      (lang) =>
        lang.code.toLowerCase() === normalized ||
        lang.locale.toLowerCase() === normalized
    ) || null
  );
}
