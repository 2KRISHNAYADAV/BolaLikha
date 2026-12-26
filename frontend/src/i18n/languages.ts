import type { LanguageCode, VerdictLabel } from "../api/client";

export type RegionKey = "popular" | "south" | "east" | "west_north" | "northeast" | "more";

export interface LangOption {
  code: LanguageCode;
  bcp47: string;
  nameEnglish: string;
  nameNative: string;
  region: RegionKey;
  ttsSupported: boolean;
}

export const LANGUAGE_OPTIONS: LangOption[] = [
  // 11 Languages with live-verified Bulbul TTS (Voice + Text)
  { code: "hi", bcp47: "hi-IN", nameEnglish: "Hindi", nameNative: "हिन्दी", region: "popular", ttsSupported: true },
  { code: "en", bcp47: "en-IN", nameEnglish: "English", nameNative: "English", region: "popular", ttsSupported: true },
  { code: "ta", bcp47: "ta-IN", nameEnglish: "Tamil", nameNative: "தமிழ்", region: "south", ttsSupported: true },
  { code: "te", bcp47: "te-IN", nameEnglish: "Telugu", nameNative: "తెలుగు", region: "south", ttsSupported: true },
  { code: "kn", bcp47: "kn-IN", nameEnglish: "Kannada", nameNative: "ಕನ್ನಡ", region: "south", ttsSupported: true },
  { code: "ml", bcp47: "ml-IN", nameEnglish: "Malayalam", nameNative: "മലയാളം", region: "south", ttsSupported: true },
  { code: "bn", bcp47: "bn-IN", nameEnglish: "Bengali", nameNative: "বাংলা", region: "east", ttsSupported: true },
  { code: "od", bcp47: "od-IN", nameEnglish: "Odia", nameNative: "ଓଡ଼ିଆ", region: "east", ttsSupported: true },
  { code: "mr", bcp47: "mr-IN", nameEnglish: "Marathi", nameNative: "मराठी", region: "west_north", ttsSupported: true },
  { code: "gu", bcp47: "gu-IN", nameEnglish: "Gujarati", nameNative: "ગુજરાતી", region: "west_north", ttsSupported: true },
  { code: "pa", bcp47: "pa-IN", nameEnglish: "Punjabi", nameNative: "ਪੰਜਾਬੀ", region: "west_north", ttsSupported: true },

  // 12 Additional Saaras v4 Scheduled Languages (Speech + Text; Hindi audio fallback)
  { code: "as", bcp47: "as-IN", nameEnglish: "Assamese", nameNative: "অসমীয়া", region: "northeast", ttsSupported: false },
  { code: "mni", bcp47: "mni-IN", nameEnglish: "Manipuri", nameNative: "মৈতৈলোন্", region: "northeast", ttsSupported: false },
  { code: "brx", bcp47: "brx-IN", nameEnglish: "Bodo", nameNative: "बर'", region: "northeast", ttsSupported: false },
  { code: "ne", bcp47: "ne-IN", nameEnglish: "Nepali", nameNative: "नेपाली", region: "northeast", ttsSupported: false },
  { code: "ur", bcp47: "ur-IN", nameEnglish: "Urdu", nameNative: "اردو", region: "west_north", ttsSupported: false },
  { code: "ks", bcp47: "ks-IN", nameEnglish: "Kashmiri", nameNative: "کٲشُر", region: "west_north", ttsSupported: false },
  { code: "doi", bcp47: "doi-IN", nameEnglish: "Dogri", nameNative: "डोगरी", region: "west_north", ttsSupported: false },
  { code: "kok", bcp47: "kok-IN", nameEnglish: "Konkani", nameNative: "कोंकणी", region: "west_north", ttsSupported: false },
  { code: "mai", bcp47: "mai-IN", nameEnglish: "Maithili", nameNative: "मैथिली", region: "east", ttsSupported: false },
  { code: "sat", bcp47: "sat-IN", nameEnglish: "Santali", nameNative: "ᱥᱟᱱᱛᱟᱲᱤ", region: "east", ttsSupported: false },
  { code: "sd", bcp47: "sd-IN", nameEnglish: "Sindhi", nameNative: "سنڌي", region: "more", ttsSupported: false },
  { code: "sa", bcp47: "sa-IN", nameEnglish: "Sanskrit", nameNative: "संस्कृतम्", region: "more", ttsSupported: false },
];

export const VOICE_LANGUAGES = LANGUAGE_OPTIONS.filter((l) => l.ttsSupported);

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
  as: "তেওঁলোকে যি ক'লে, সেয়া কাগজত লিখা আছেনে?",
  mni: "মখোয়না হায়খিবা অদু কাগজদা ইরিব্রা?",
  brx: "बिसोरो बुंनायखौ बिलाइयाव लिरनाय दं नामा?",
  ne: "उनीहरूले भनेको कुरा कागजमा लेखिएको छ?",
  ur: "انہوں نے جو کہا، کیا وہ کاغذ پر لکھا ہے؟",
  ks: "تِمو یُس وون، کیاہ سُہ چُھ کاغذس پؠٹھ لِکھِتھ؟",
  doi: "उनें जे गलाया, क्या ओह् कागज पर लिखेआ ऐ?",
  kok: "तांणीं जें सांगलां, तें कागदार बरयलां काय?",
  mai: "ओ जे कहलनि, की ओ कागज पर लिखल अछि?",
  sat: "ᱩᱱᱠᱩ ᱡᱟᱦᱟᱸ ᱠᱚ ᱢᱮᱱ ᱠᱮᱫᱼᱟ, ᱚᱱᱟ ᱠᱟᱜᱚᱡᱽ ᱨᱮ ᱚᱞ ᱢᱮᱱᱟᱜᱼᱟ?",
  sd: "هنن جيڪو چيو، ڇا اهو ڪاغذ تي لکيل آهي؟",
  sa: "तैर्यदुक्तं किं तत्पत्रे लिखितमस्ति?",
};

const EN_VERDICTS: Record<VerdictLabel, string> = {
  written: "WRITTEN",
  contradicted: "PAPER SAYS OTHERWISE",
  not_found: "NOT FOUND IN UPLOADED PAGES",
  unclear: "UNCLEAR",
};

const LOCAL_VERDICTS: Partial<Record<LanguageCode, Record<VerdictLabel, string>>> = {
  hi: {
    written: "कागज़ में लिखा है",
    contradicted: "कागज़ अलग बात कहता है",
    not_found: "अपलोड पन्नों में नहीं मिला",
    unclear: "स्पष्ट नहीं है",
  },
  ta: {
    written: "ஆவணத்தில் உள்ளது",
    contradicted: "ஆவணம் வேறு சொல்கிறது",
    not_found: "பதிவேற்றிய பக்கங்களில் இல்லை",
    unclear: "தெளிவாக இல்லை",
  },
  te: {
    written: "పత్రంలో రాసి ఉంది",
    contradicted: "పత్రం వేరే విధంగా చెబుతోంది",
    not_found: "అప్‌లోడ్ చేసిన పేజీలలో లేదు",
    unclear: "స్పష్టంగా లేదు",
  },
  kn: {
    written: "ದಾಖಲೆಯಲ್ಲಿ ಇದೆ",
    contradicted: "ದಾಖಲೆ ಬೇರೆ ಹೇಳುತ್ತದೆ",
    not_found: "ಅಪ್‌ಲೋಡ್ ಪುಟಗಳಲ್ಲಿ ಸಿಗಲಿಲ್ಲ",
    unclear: "ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ",
  },
  ml: {
    written: "രേഖയിലുണ്ട്",
    contradicted: "രേഖ വ്യത്യസ്തമാണ്",
    not_found: "അപ്‌ലോഡ് ചെയ്ത പേജുകളിൽ ഇല്ല",
    unclear: "വ്യക്തമല്ല",
  },
  bn: {
    written: "কাগজে লেখা আছে",
    contradicted: "কাগজ ভিন্ন কথা বলে",
    not_found: "আপলোড করা পাতায় পাওয়া যায়নি",
    unclear: "স্পষ্ট নয়",
  },
  od: {
    written: "କାଗଜରେ ଲେଖା ଅଛି",
    contradicted: "କାଗଜ ଅଲଗା କଥା କହେ",
    not_found: "ଅପଲୋଡ୍ ପୃଷ୍ଠାରେ ମିଳିଲା ନାହିଁ",
    unclear: "ସ୍ପଷ୍ଟ ନୁହେଁ",
  },
  mr: {
    written: "कागदपत्रात लिहिले आहे",
    contradicted: "कागदपत्र वेगळे सांगते",
    not_found: "अपलोड केलेल्या पानांत सापडले नाही",
    unclear: "स्पष्ट नाही",
  },
  gu: {
    written: "દસ્તાવેજમાં લખેલું છે",
    contradicted: "દસ્તાવેજ અલગ કહે છે",
    not_found: "અપલોડ કરેલા પાનાંમાં મળ્યું નથી",
    unclear: "સ્પષ્ટ નથી",
  },
  pa: {
    written: "ਕਾਗਜ਼ ਵਿੱਚ ਲਿਖਿਆ ਹੈ",
    contradicted: "ਕਾਗਜ਼ ਵੱਖਰੀ ਗੱਲ ਕਹਿੰਦਾ ਹੈ",
    not_found: "ਅੱਪਲੋਡ ਪੰਨਿਆਂ ਵਿੱਚ ਨਹੀਂ ਮਿਲਿਆ",
    unclear: "ਸਪੱਸ਼ਟ ਨਹੀਂ ਹੈ",
  },
  as: {
    written: "কাগজত লিখা আছে",
    contradicted: "কাগজে বেলেগ কথা কয়",
    not_found: "আপলোড কৰা পৃষ্ঠাত পোৱা নগ'ল",
    unclear: "স্পষ্ট নহয়",
  },
  ur: {
    written: "کاغذ پر لکھا ہے",
    contradicted: "کاغذ مختلف بات کہتا ہے",
    not_found: "اپ لوڈ صفحات میں نہیں ملا",
    unclear: "واضح نہیں ہے",
  },
  ne: {
    written: "कागजमा लेखिएको छ",
    contradicted: "कागजले फरक कुरा भन्छ",
    not_found: "अपलोड पृष्ठमा भेटिएन",
    unclear: "स्पष्ट छैन",
  },
};

export function getVerdictLabel(verdict: VerdictLabel, lang: LanguageCode): string {
  return LOCAL_VERDICTS[lang]?.[verdict] ?? EN_VERDICTS[verdict];
}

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
