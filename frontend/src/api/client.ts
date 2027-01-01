export type LanguageCode =
  | "hi"
  | "en"
  | "ta"
  | "te"
  | "kn"
  | "ml"
  | "bn"
  | "od"
  | "mr"
  | "gu"
  | "pa"
  | "as"
  | "mni"
  | "brx"
  | "ne"
  | "ur"
  | "ks"
  | "doi"
  | "kok"
  | "mai"
  | "sat"
  | "sd"
  | "sa";
export type ClaimType =
  | "returns"
  | "lock_in"
  | "premium_term"
  | "withdrawal"
  | "charges"
  | "compulsory"
  | "other";
export type ClaimSource = "recording" | "memory";
export type VerdictLabel = "written" | "contradicted" | "not_found" | "unclear";

export interface Claim {
  id: string;
  text_original: string;
  text_english: string;
  type: ClaimType;
  numbers: string[];
  audio_start: number | null;
  audio_end: number | null;
  source: ClaimSource;
}

export interface Passage {
  id: string;
  page_num: number;
  text: string;
  layout_tag: string | null;
  score: number;
}

export interface Evidence {
  quote: string;
  page_num: number;
  verified_in_document: boolean;
}

export interface NumberCheckSummary {
  status: "match" | "mismatch" | "inconclusive" | "not_applicable";
  claim_values: string[];
  passage_values: string[];
  note: string;
}

export interface VerdictItem {
  claim_id: string;
  claim_text_original: string;
  claim_text_english: string;
  claim_type: ClaimType;
  source: ClaimSource;
  audio_start: number | null;
  audio_end: number | null;
  verdict: VerdictLabel;
  reason: string;
  evidence: Evidence | null;
  top_passages: Passage[];
  confidence: number | null;
  probability: number | null;
  number_check: NumberCheckSummary | null;
}

export interface SellerQuestion {
  question_english: string;
  question_hindi: string;
  question_local?: string;
  language_code?: string;
  related_claim_id: string | null;
}

export interface SessionResponse {
  id: string;
  language: LanguageCode;
  permission_confirmed: boolean;
  has_audio: boolean;
  has_document: boolean;
  audio_filename: string | null;
  audio_source: ClaimSource;
  transcript_text: string | null;
  document_pages: number;
  claims_count: number;
  checked: boolean;
}

export interface ClaimsResponse {
  session_id: string;
  transcript_text: string | null;
  language_code: string | null;
  language_probability: number | null;
  source: ClaimSource;
  claims: Claim[];
}

export interface ReportResponse {
  session_id: string;
  disclaimer: string;
  language: LanguageCode;
  audio_source: ClaimSource;
  audio_available: boolean;
  document_pages: number;
  verdicts: VerdictItem[];
  questions: SellerQuestion[];
}

export interface TranslateResponse {
  translated_text: string;
  source_language_code: string;
  target_language_code: string;
  model: string;
}

export interface DictateCorrection {
  heard: string;
  wrote: string;
  source: string;
}

export interface DictateResponse {
  text: string;
  transcript: string;
  language_code: string;
  model: string;
  corrections: DictateCorrection[];
}

export interface RedFlagItem {
  id: string;
  title_en: string;
  title_hi: string;
  found: boolean;
  page_num: number | null;
  quote: string | null;
}

export interface RedFlagsResponse {
  session_id: string;
  document_pages: number;
  items: RedFlagItem[];
  disclaimer: string;
}

export interface LetterRequest {
  policy_type: "life" | "health";
  document_received_date: string;
  policyholder_name: string;
  policy_number: string;
  insurer_name: string;
  reason: string;
}

export interface LetterResponse {
  document_received_date: string;
  free_look_deadline: string;
  days_remaining: number;
  within_window: boolean;
  letter_text: string;
  disclaimer: string;
}

export function audioStreamUrl(sessionId: string): string {
  return `/api/sessions/${sessionId}/audio/stream`;
}

async function parseError(resp: Response): Promise<string> {
  try {
    const data = await resp.json();
    if (typeof data?.detail === "string") return data.detail;
    return JSON.stringify(data);
  } catch {
    return `${resp.status} ${resp.statusText}`;
  }
}

export async function createSession(language: LanguageCode): Promise<SessionResponse> {
  const resp = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language, permission_confirmed: false }),
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function uploadAudio(
  sessionId: string,
  params: {
    file?: File;
    memoryText?: string;
    source: ClaimSource;
    permissionConfirmed: boolean;
    useBatch?: boolean;
  }
): Promise<ClaimsResponse> {
  const form = new FormData();
  form.append("source", params.source);
  form.append("permission_confirmed", String(params.permissionConfirmed));
  form.append("use_batch", String(Boolean(params.useBatch)));
  if (params.file) {
    form.append("file", params.file);
  } else if (params.memoryText) {
    form.append("memory_text", params.memoryText);
  }
  const resp = await fetch(`/api/sessions/${sessionId}/audio`, {
    method: "POST",
    body: form,
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function uploadDocument(
  sessionId: string,
  files: File[],
  language: string
): Promise<SessionResponse> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  form.append("language", language);
  const resp = await fetch(`/api/sessions/${sessionId}/document`, {
    method: "POST",
    body: form,
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function updateClaims(sessionId: string, claims: Claim[]): Promise<ClaimsResponse> {
  const resp = await fetch(`/api/sessions/${sessionId}/claims`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ claims }),
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function runCheck(sessionId: string): Promise<ReportResponse> {
  const resp = await fetch(`/api/sessions/${sessionId}/check`, {
    method: "POST",
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function speakText(
  sessionId: string,
  text: string,
  languageCode = "hi-IN"
): Promise<Blob> {
  const resp = await fetch(`/api/sessions/${sessionId}/speak`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language_code: languageCode }),
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.blob();
}

export async function translateText(
  sessionId: string,
  text: string,
  targetLanguageCode: string,
  sourceLanguageCode = "en-IN"
): Promise<TranslateResponse> {
  const resp = await fetch(`/api/sessions/${sessionId}/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      target_language_code: targetLanguageCode,
      source_language_code: sourceLanguageCode,
    }),
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function draftLetter(
  sessionId: string,
  payload: LetterRequest
): Promise<LetterResponse> {
  const resp = await fetch(`/api/sessions/${sessionId}/letter`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function dictateMemoryAudio(
  sessionId: string,
  file: File
): Promise<DictateResponse> {
  const form = new FormData();
  form.append("file", file);
  const resp = await fetch(`/api/sessions/${sessionId}/dictate`, {
    method: "POST",
    body: form,
  });
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function getRedFlags(sessionId: string): Promise<RedFlagsResponse> {
  const resp = await fetch(`/api/sessions/${sessionId}/red-flags`);
  if (!resp.ok) throw new Error(await parseError(resp));
  return resp.json();
}

export async function deleteSession(sessionId: string): Promise<void> {
  const resp = await fetch(`/api/sessions/${sessionId}`, {
    method: "DELETE",
  });
  if (!resp.ok) throw new Error(await parseError(resp));
}
