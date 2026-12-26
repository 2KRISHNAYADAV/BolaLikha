import type { LanguageCode, VerdictLabel } from "../api/client";

export type RegionKey = "popular" | "south" | "east" | "west_north";

export interface LangOption {
  code: LanguageCode;
  bcp47: string;
  nameEnglish: string;
  nameNative: string;
  region: RegionKey;
}

export const REGION_LABELS: Record<RegionKey, string> = {
  popular: "Popular",
  south: "South India",
  east: "East India",
  west_north: "West & North India",
};

export const LANGUAGE_OPTIONS: LangOption[] = [
  { code: "hi", bcp47: "hi-IN", nameEnglish: "Hindi", nameNative: "हिन्दी", region: "popular" },
  { code: "en", bcp47: "en-IN", nameEnglish: "English", nameNative: "English", region: "popular" },
  { code: "ta", bcp47: "ta-IN", nameEnglish: "Tamil", nameNative: "தமிழ்", region: "south" },
  { code: "te", bcp47: "te-IN", nameEnglish: "Telugu", nameNative: "తెలుగు", region: "south" },
  { code: "kn", bcp47: "kn-IN", nameEnglish: "Kannada", nameNative: "ಕನ್ನಡ", region: "south" },
  { code: "ml", bcp47: "ml-IN", nameEnglish: "Malayalam", nameNative: "മലയാളം", region: "south" },
  { code: "bn", bcp47: "bn-IN", nameEnglish: "Bengali", nameNative: "বাংলা", region: "east" },
  { code: "od", bcp47: "od-IN", nameEnglish: "Odia", nameNative: "ଓଡ଼ିଆ", region: "east" },
  { code: "mr", bcp47: "mr-IN", nameEnglish: "Marathi", nameNative: "मराठी", region: "west_north" },
  { code: "gu", bcp47: "gu-IN", nameEnglish: "Gujarati", nameNative: "ગુજરાતી", region: "west_north" },
  { code: "pa", bcp47: "pa-IN", nameEnglish: "Punjabi", nameNative: "ਪੰਜਾਬੀ", region: "west_north" },
];

export function getLangOption(code: LanguageCode): LangOption {
  return LANGUAGE_OPTIONS.find((l) => l.code === code) ?? LANGUAGE_OPTIONS[0];
}

export const TAGLINES: Record<LanguageCode, string> = {
  hi: "जो कहा गया, क्या वह कागज़ में लिखा है?",
  en: "They said it. Is it written?",
  ta: "அவர்கள் சொன்னது ஆவணத்தில் எழுதப்பட்டுள்ளதா?",
  te: "వారు చెప్పింది పత్రంలో రాసి ఉందా?",
  kn: "ಅವರು ಹೇಳಿದ್ದು ದಾಖಲೆಯಲ್ಲಿ ಬರೆದಿದೆಯೇ?",
  ml: "അവർ പറഞ്ഞത് രേഖയിൽ എഴുതിയിട്ടുണ്ടോ?",
  bn: "তারা যা বলেছে, তা কি কাগজে লেখা আছে?",
  od: "ସେମାନେ ଯାହା କହିଲେ, ତାହା କାଗଜରେ ଲେଖା ଅଛି କି?",
  mr: "ते जे म्हणाले, ते कागदपत्रात लिहिले आहे का?",
  gu: "તેમણે જે કહ્યું, તે દસ્તાવેજમાં લખ્યું છે?",
  pa: "ਉਨ੍ਹਾਂ ਨੇ ਜੋ ਕਿਹਾ, ਕੀ ਉਹ ਕਾਗਜ਼ ਵਿੱਚ ਲਿਖਿਆ ਹੈ?",
};

export const VERDICT_LABELS: Record<VerdictLabel, Record<LanguageCode, string>> = {
  written: {
    hi: "कागज़ में लिखा है",
    en: "WRITTEN",
    ta: "ஆவணத்தில் உள்ளது",
    te: "పత్రంలో రాసి ఉంది",
    kn: "ದಾಖಲೆಯಲ್ಲಿ ಇದೆ",
    ml: "രേഖയിലുണ്ട്",
    bn: "কাগজে লেখা আছে",
    od: "କାଗଜରେ ଲେଖା ଅଛି",
    mr: "कागदपत्रात लिहिले आहे",
    gu: "દસ્તાવેજમાં લખેલું છે",
    pa: "ਕਾਗਜ਼ ਵਿੱਚ ਲਿਖਿਆ ਹੈ",
  },
  contradicted: {
    hi: "कागज़ अलग बात कहता है",
    en: "PAPER SAYS OTHERWISE",
    ta: "ஆவணம் வேறு சொல்கிறது",
    te: "పత్రం వేరే విధంగా చెబుతోంది",
    kn: "ದಾಖಲೆ ಬೇರೆ ಹೇಳುತ್ತದೆ",
    ml: "രേഖ വ്യത്യസ്തമാണ്",
    bn: "কাগজ ভিন্ন কথা বলে",
    od: "କାଗଜ ଅଲଗା କଥା କହେ",
    mr: "कागदपत्र वेगळे सांगते",
    gu: "દસ્તાવેજ અલગ કહે છે",
    pa: "ਕਾਗਜ਼ ਵੱਖਰੀ ਗੱਲ ਕਹਿੰਦਾ ਹੈ",
  },
  not_found: {
    hi: "अपलोड पन्नों में नहीं मिला",
    en: "NOT FOUND IN UPLOADED PAGES",
    ta: "பதிவேற்றிய பக்கங்களில் இல்லை",
    te: "అప్‌లోడ్ చేసిన పేజీలలో లేదు",
    kn: "ಅಪ್‌ಲೋಡ್ ಪುಟಗಳಲ್ಲಿ ಸಿಗಲಿಲ್ಲ",
    ml: "അപ്‌ലോഡ് ചെയ്ത പേജുകളിൽ ഇല്ല",
    bn: "আপলোড করা পাতায় পাওয়া যায়নি",
    od: "ଅପଲୋଡ୍ ପୃଷ୍ଠାରେ ମିଳିଲା ନାହିଁ",
    mr: "अपलोड केलेल्या पानांत सापडले नाही",
    gu: "અપલોડ કરેલા પાનાંમાં મળ્યું નથી",
    pa: "ਅੱਪਲੋਡ ਪੰਨਿਆਂ ਵਿੱਚ ਨਹੀਂ ਮਿਲਿਆ",
  },
  unclear: {
    hi: "स्पष्ट नहीं है",
    en: "UNCLEAR",
    ta: "தெளிவாக இல்லை",
    te: "స్పష్టంగా లేదు",
    kn: "ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ",
    ml: "വ്യക്തമല്ല",
    bn: "স্পষ্ট নয়",
    od: "ସ୍ପଷ୍ଟ ନୁହେଁ",
    mr: "स्पष्ट नाही",
    gu: "સ્પષ્ટ નથી",
    pa: "ਸਪੱਸ਼ਟ ਨਹੀਂ ਹੈ",
  },
};

export const VERDICT_ICONS: Record<VerdictLabel, string> = {
  written: "✓",
  contradicted: "✕",
  not_found: "?",
  unclear: "!",
};

export const VERDICT_CLASSES: Record<VerdictLabel, string> = {
  written: "verdict-green",
  contradicted: "verdict-red",
  not_found: "verdict-amber",
  unclear: "verdict-grey",
};

export const STEP_LABELS_EN = ["Language", "Said", "Paper", "Confirm", "Report"];
export const STEP_LABELS_HI = ["भाषा", "कहा गया", "कागज़", "पुष्टि", "रिपोर्ट"];
