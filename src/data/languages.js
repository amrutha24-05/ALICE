export const HOME_LANGUAGES = [
  {
    code: 'en',
    locale: 'en-IN',
    name: 'English',
    nativeName: 'English',
    region: 'India / Global',
    testPhrase: 'Hello, ALICE voice output is working clearly.',
  },
  {
    code: 'te',
    locale: 'te-IN',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    region: 'Andhra Pradesh & Telangana',
    testPhrase: 'నమస్కారం, ఆలిస్ వాయిస్ అవుట్‌పుట్ పనిచేస్తోంది.',
  },
  {
    code: 'hi',
    locale: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    region: 'India',
    testPhrase: 'नमस्ते, एलिस की आवाज़ सही से काम कर रही है।',
  },
  {
    code: 'ta',
    locale: 'ta-IN',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    region: 'Tamil Nadu',
    testPhrase: 'வணக்கம், ஆலிஸ் குரல் வெளியீடு செயல்படுகிறது.',
  },
  {
    code: 'kn',
    locale: 'kn-IN',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    region: 'Karnataka',
    testPhrase: 'ನಮಸ್ಕಾರ, ಆಲಿಸ್ ಧ್ವನಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿದೆ.',
  },
  {
    code: 'ml',
    locale: 'ml-IN',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    region: 'Kerala',
    testPhrase: 'നമസ്കാരം, ആലിസ് ശബ്ദം പ്രവർത്തിക്കുന്നു.',
  },
  {
    code: 'bn',
    locale: 'bn-IN',
    name: 'Bengali',
    nativeName: 'বাংলা',
    region: 'West Bengal',
    testPhrase: 'নমস্কার, অ্যালিসের ভয়েস ঠিকভাবে কাজ করছে।',
  },
  {
    code: 'mr',
    locale: 'mr-IN',
    name: 'Marathi',
    nativeName: 'मराठी',
    region: 'Maharashtra',
    testPhrase: 'नमस्कार, ॲलिसचा आवाज व्यवस्थित काम करत आहे.',
  },
  {
    code: 'gu',
    locale: 'gu-IN',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    region: 'Gujarat',
    testPhrase: 'નમસ્તે, આલિસ અવાજ બરાબર કામ કરી રહ્યો છે.',
  },
  {
    code: 'pa',
    locale: 'pa-IN',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    region: 'Punjab',
    testPhrase: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਐਲਿਸ ਦੀ ਆਵਾਜ਼ ਸਹੀ ਕੰਮ ਕਰ ਰਹੀ ਹੈ।',
  },
  {
    code: 'or',
    locale: 'or-IN',
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    region: 'Odisha',
    testPhrase: 'ନମସ୍କାର, ଆଲିସ୍ ଭଏସ୍ ଠିକ୍ ଭାବରେ କାମ କରୁଛି।',
  },
];

export const TRAVEL_LANGUAGES = [...HOME_LANGUAGES];

export function getLanguageByCode(code) {
  return (
    TRAVEL_LANGUAGES.find((lang) => lang.code === code) || TRAVEL_LANGUAGES[0]
  );
}

export function getLocaleForLanguage(code) {
  return getLanguageByCode(code).locale;
}
