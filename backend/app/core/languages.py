"""Registry of the 11 supported Indian languages (+ English) across BolaLikha.

Every TTS (model, speaker) pair below was live-verified against Sarvam Bulbul:
- hi-IN uses bulbul:v4-flash (`simran_hi_conversation`)
- Other 10 languages use bulbul:v3 (supports all 11 languages including ml-IN and od-IN)
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class LanguageInfo:
    code: str          # short UI/session code ("hi", "ta", "bn", ...)
    bcp47: str         # Sarvam API BCP-47 code ("hi-IN", "ta-IN", "bn-IN", ...)
    name_english: str
    name_native: str
    region: str        # "popular" | "south" | "east" | "west_north"
    tts_model: str
    tts_speaker: str


SUPPORTED_LANGUAGES: list[LanguageInfo] = [
    # Popular
    LanguageInfo("hi", "hi-IN", "Hindi", "हिन्दी", "popular", "bulbul:v4-flash", "simran_hi_conversation"),
    LanguageInfo("en", "en-IN", "English", "English", "popular", "bulbul:v3", "shubh"),
    # South India
    LanguageInfo("ta", "ta-IN", "Tamil", "தமிழ்", "south", "bulbul:v3", "ratan"),
    LanguageInfo("te", "te-IN", "Telugu", "తెలుగు", "south", "bulbul:v3", "shubh"),
    LanguageInfo("kn", "kn-IN", "Kannada", "ಕನ್ನಡ", "south", "bulbul:v3", "shubh"),
    LanguageInfo("ml", "ml-IN", "Malayalam", "മലയാളം", "south", "bulbul:v3", "shubh"),
    # East India
    LanguageInfo("bn", "bn-IN", "Bengali", "বাংলা", "east", "bulbul:v3", "roopa"),
    LanguageInfo("od", "od-IN", "Odia", "ଓଡ଼ିଆ", "east", "bulbul:v3", "shubh"),
    # West & North India
    LanguageInfo("mr", "mr-IN", "Marathi", "मराठी", "west_north", "bulbul:v3", "shubh"),
    LanguageInfo("gu", "gu-IN", "Gujarati", "ગુજરાતી", "west_north", "bulbul:v3", "shubh"),
    LanguageInfo("pa", "pa-IN", "Punjabi", "ਪੰਜਾਬੀ", "west_north", "bulbul:v3", "shubh"),
]

BY_CODE: dict[str, LanguageInfo] = {lang.code: lang for lang in SUPPORTED_LANGUAGES}
BY_BCP47: dict[str, LanguageInfo] = {lang.bcp47: lang for lang in SUPPORTED_LANGUAGES}


def get_language_by_code(code: str) -> LanguageInfo:
    return BY_CODE.get(code, BY_CODE["hi"])


def get_language_by_bcp47(bcp47: str) -> LanguageInfo:
    return BY_BCP47.get(bcp47, BY_CODE["hi"])
