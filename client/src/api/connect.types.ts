export interface UserRead {
  id: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
  is_verified: boolean;
}

export interface SignUpRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface ChatMessage {
  role: string;
  content: string;
}

/** Checkpoint-authoritative: send only the new user turn + thread id. */
export interface ChatRequest {
  conversation_id: string;
  message: string;
}

/** Full transcript from the Postgres checkpoint after this turn. */
export interface ChatResponse {
  conversation_id: string;
  messages: ChatMessage[];
  next_node?: string | null;
}

export interface Document {
  doc_id: string;
  title: string;
  department: string;
  current_version: number;
}

/** User semantic memory facts (key/value pairs from UserMemory table). */
export interface UserMemory {
  [key: string]: string;
}

/** Response body for ``POST /embeddings`` (document ingestion). */
export interface DocumentUploadResponse {
  message: string;
  doc_id: string;
  version?: number;
  is_new_version?: boolean;
}

export type AnswerStyle = "concise" | "balanced" | "detailed";

/** User profile, backed by the RAG's semantic memory. */
export interface Profile {
  email: string;
  full_name: string | null;
  preferred_name: string | null;
  job_title: string | null;
  department: string | null;
  answer_style: AnswerStyle | null;
  language: string | null;
}

/** Partial update; an empty string clears a field. Department is set once. */
export type ProfileUpdate = Partial<{
  full_name: string;
  preferred_name: string;
  job_title: string;
  department: string;
  answer_style: AnswerStyle | "";
  language: string;
}>;
