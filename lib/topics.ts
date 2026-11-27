export const TOPICS: Record<string, { label: string; re: RegExp }> = {
  internship: { label: "internships", re: /intern|job|hiring|opportunit|naukri|apply|application|vacanc|नौकरी|इंटर्न/i },
  react: { label: "React", re: /react|hooks?|use ?state|use ?effect|रिएक्ट|हुक/i },
  systemdesign: { label: "system design", re: /system ?design|scalab|load ?balanc|sharding|\bhld\b|सिस्टम ?डि/i },
  sql: { label: "SQL", re: /\bsql\b|database|\bdbms\b|joins?|एसक्यूएल/i },
  javascript: { label: "JavaScript", re: /javascript|\bjs\b|closure|promise|async|जावास्क्रिप्ट/i },
  api: { label: "APIs", re: /\bapis?\b|\brest\b|endpoint|http/i },
  dsa: { label: "DSA", re: /\bdsa\b|leetcode|algorithm|graph|\bbfs\b|\bdfs\b/i },
  resume: { label: "resumes", re: /resume|\bcv\b|रिज़्यूमे/i },
  scholarship: { label: "scholarships", re: /scholar|छात्रवृत्ति/i },
};
export const SOURCES: Record<string, RegExp> = {
  Instagram: /insta|reel|रील/i, LinkedIn: /linkedin/i, WhatsApp: /whatsapp|व्हाट्सएप/i, PDF: /\bpdf\b/i,
  Screenshot: /screenshot/i, YouTube: /youtube|video/i, Web: /article|blog|website|web\b/i, Note: /\bnotes?\b/i,
};
export const detectTopics = (q: string) => Object.keys(TOPICS).filter((k) => TOPICS[k].re.test(q));
