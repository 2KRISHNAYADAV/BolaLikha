"""Registry of all 22 scheduled Indian languages + English (23 total).

Verified against docs.sarvam.ai:
- All 23 languages are supported by Saaras v4 STT (`POST /speech-to-text` & Batch).
- 11 languages have live-verified Bulbul TTS voice synthesis:
  - hi-IN uses bulbul:v4-flash (`simran_hi_conversation`)
  - en, ta, te, kn, ml, bn, od, mr, gu, pa use bulbul:v3
- The remaining 12 scheduled languages support speech transcription (Saaras v4),
  native-script claims/questions (Sarvam 105B), and honest Hindi TTS fallback.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class LanguageInfo:
    code: str            # short UI/session code ("hi", "ta", "as", ...)
    bcp47: str           # Sarvam API BCP-47 code ("hi-IN", "ta-IN", "as-IN", ...)
    name_english: str
    name_native: str
    region: str          # "popular" | "south" | "east" | "west_north" | "northeast" | "more"
    tts_supported: bool
    tts_model: str       # valid Bulbul model (or fallback hi-IN model)
    tts_speaker: str     # valid Bulbul speaker (or fallback hi-IN speaker)


SUPPORTED_LANGUAGES: list[LanguageInfo] = [
    # --- 11 Languages with live-verified Bulbul TTS (Voice + Text) ---
    LanguageInfo("hi", "hi-IN", "Hindi", "हिन्दी", "popular", True, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("en", "en-IN", "English", "English", "popular", True, "bulbul:v3", "shubh"),
    # South
    LanguageInfo("ta", "ta-IN", "Tamil", "தமிழ்", "south", True, "bulbul:v3", "ratan"),
    LanguageInfo("te", "te-IN", "Telugu", "తెలుగు", "south", True, "bulbul:v3", "shubh"),
    LanguageInfo("kn", "kn-IN", "Kannada", "ಕನ್ನಡ", "south", True, "bulbul:v3", "shubh"),
    LanguageInfo("ml", "ml-IN", "Malayalam", "മലയാളം", "south", True, "bulbul:v3", "shubh"),
    # East
    LanguageInfo("bn", "bn-IN", "Bengali", "বাংলা", "east", True, "bulbul:v3", "roopa"),
    LanguageInfo("od", "od-IN", "Odia", "ଓଡ଼ିଆ", "east", True, "bulbul:v3", "shubh"),
    # West & North
    LanguageInfo("mr", "mr-IN", "Marathi", "मराठी", "west_north", True, "bulbul:v3", "shubh"),
    LanguageInfo("gu", "gu-IN", "Gujarati", "ગુજરાતી", "west_north", True, "bulbul:v3", "shubh"),
    LanguageInfo("pa", "pa-IN", "Punjabi", "ਪੰਜਾਬੀ", "west_north", True, "bulbul:v3", "shubh"),

    # --- 12 Additional Saaras v4 Scheduled Languages (Speech + Text; Hindi audio fallback) ---
    LanguageInfo("as", "as-IN", "Assamese", "অসমীয়া", "northeast", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("mni", "mni-IN", "Manipuri", "মৈতৈলোন্", "northeast", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("brx", "brx-IN", "Bodo", "बर'", "northeast", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("ne", "ne-IN", "Nepali", "नेपाली", "northeast", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("ur", "ur-IN", "Urdu", "اردو", "west_north", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("ks", "ks-IN", "Kashmiri", "کٲشُر", "west_north", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("doi", "doi-IN", "Dogri", "डोगरी", "west_north", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("kok", "kok-IN", "Konkani", "कोंकणी", "west_north", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("mai", "mai-IN", "Maithili", "मैथिली", "east", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("sat", "sat-IN", "Santali", "ᱥᱟᱱᱛᱟᱲᱤ", "east", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("sd", "sd-IN", "Sindhi", "سنڌي", "more", False, "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("sa", "sa-IN", "Sanskrit", "संस्कृतम्", "more", False, "bulbul:v4-flash", "simran_hi_conversation"),
]

BY_CODE: dict[str, LanguageInfo] = {lang.code: lang for lang in SUPPORTED_LANGUAGES}
BY_BCP47: dict[str, LanguageInfo] = {lang.bcp47: lang for lang in SUPPORTED_LANGUAGES}


def get_language_by_code(code: str) -> LanguageInfo:
    return BY_CODE.get(code, BY_CODE["hi"])


def get_language_by_bcp47(bcp47: str) -> LanguageInfo:
    return BY_BCP47.get(bcp47, BY_CODE["hi"])
