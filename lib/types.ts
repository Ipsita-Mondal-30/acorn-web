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
}

export interface Reminder { id: string; title: string; due: number; done: boolean; memoryId?: string; auto?: boolean; notified?: boolean }
export interface Settings { lang: "en-IN" | "hi-IN"; speak: boolean; rate: number; autoListen: boolean }
export interface ChatMsg { id: string; role: "user" | "acorn"; text: string; cards?: string[]; follow?: [string, string][]; sources?: string[]; error?: boolean }
export interface PageCtx { url: string; title: string; text?: string; selection?: string; timestamp?: number }
