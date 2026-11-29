export type Source = "Instagram" | "LinkedIn" | "WhatsApp" | "Web" | "PDF" | "Screenshot" | "YouTube" | "Note";
export type ContentType = "link" | "note" | "text" | "image" | "pdf" | "video" | "article";

export interface Memory {
  id: string;
  title: string;
  description: string;
  content: string; // original or extracted text
  source: Source;
  type: ContentType;
  savedAt: string; // ISO
  tags: string[];
  topics: string[]; // canonical topic keys, see lib/topics.ts
  companies: string[];
  deadline: string | null; // ISO
  url?: string;
  points: string[]; // key points (extractive)
  requirements?: string[];
  status?: "saved" | "applied";
  kind?: Kind; // what it is: a job to apply to, a concept to learn, a question to practise…
  action?: string; // the one next step ("Apply on the company site before 1 Dec")
  fileId?: string; // original screenshot/PDF kept on the server
  via?: "extension" | "upload" | "telegram" | "share" | "web" | "note";
  hash?: string; // sha256 of the original file, to skip duplicates
  lastSurfacedAt?: string; // last time Acorn proactively brought this back to you
}
export type Kind = "job" | "scholarship" | "event" | "concept" | "question" | "article" | "idea" | "other";

export interface Reminder { id: string; title: string; due: number; done: boolean; memoryId?: string; auto?: boolean; notified?: boolean; pushed?: boolean }
export interface Settings { lang: "en-IN" | "hi-IN"; speak: boolean; rate: number; autoListen: boolean }
export interface ChatMsg { id: string; role: "user" | "acorn"; text: string; cards?: string[]; follow?: [string, string][]; sources?: string[]; error?: boolean }
export interface PageCtx { url: string; title: string; text?: string; selection?: string; timestamp?: number }
