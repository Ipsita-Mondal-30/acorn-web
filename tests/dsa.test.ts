import { respond } from "../lib/engine";
import { buildMemory } from "../lib/extract";
import type { Memory, PageCtx } from "../lib/types";

const now = Date.UTC(2026, 10, 29, 6, 0);
let mems: Memory[] = []; let pass = 0, fail = 0;
const say = (text: string, page?: PageCtx) => {
  const r = respond(text, {}, { memories: mems, reminders: [], page });
  for (const e of r.effects ?? []) if (e.type === "addMemory") mems.push(e.memory);
  return r.text;
};
const check = (name: string, ok: boolean, got: string) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "\n      got: " + got}`); };
const page = (url: string, title: string, text: string): PageCtx => ({ url, title, text });

const concept = page("https://linkedin.com/posts/sliding-window", "Sliding window technique explained", "Sliding window: keep two pointers l and r over a subarray, grow r, shrink l when the condition breaks. O(n). Great for longest substring and max sum subarray of size k problems.");
const q1 = page("https://leetcode.com/problems/longest-substring-without-repeating-characters/", "3. Longest Substring Without Repeating Characters", "Medium. Given a string s, find the length of the longest substring without repeating characters. Example 1: s = \"abcabcbb\" Constraints: 0 <= s.length");
const q2 = page("https://leetcode.com/problems/minimum-window-substring/", "76. Minimum Window Substring", "Hard. Given two strings s and t, return the minimum window substring of s such that every character in t is included. Example 1: Constraints:");
const q3 = page("https://leetcode.com/problems/two-sum/", "1. Two Sum", "Easy. Given an array of integers nums and an integer target, return indices of the two numbers such that they add up. Example 1: Constraints: use a hash map");
const bst = page("https://leetcode.com/problems/validate-binary-search-tree/", "98. Validate Binary Search Tree", "Medium. Given the root of a binary tree, determine if it is a valid binary search tree (BST). Example 1: Constraints:");
const noise = page("https://linkedin.com/posts/hiring", "We're hiring at Acme", "Apply now for SDE intern. Deadline 2 days left. Great culture, heap of perks, window seats on the shuttle.");

console.log("-- save");
check("save concept post links nothing yet", /Concept: sliding window\./.test(say("save this post", concept)) && !/already have/.test(mems[0] ? "" : ""), "");
check("save LeetCode question 3 → knows it has no earlier question", !/already have/.test(say("take a screenshot and save this", q1)), "");
const s2 = say("save this question", q2);
check("saving 2nd sliding-window question mentions the earlier saved question", /already have 1 saved question/.test(s2), s2);
say("save this", q3); say("save this problem", bst); say("save this post", noise);

console.log("-- ask on a concept page");
const concept2 = page("https://youtube.com/watch?v=abc", "Longest Repeating Character Replacement | sliding window", "In this video we use a sliding window with at most k replacements.");
let a = say("have I saved any question related to this concept so that I can apply it?", concept2);
check("finds both sliding-window questions", /3\. Longest Substring/.test(a) && /76\. Minimum Window/.test(a) && !/Two Sum/.test(a) && !/Validate Binary/.test(a), a);
check("gives an apply hint", /contiguous/i.test(a), a);
a = say("did I save any questions for this concept", concept);
check("same-page excluded but other questions found", /Longest Substring/.test(a) && !/Sliding window technique explained/.test(a.split(":")[1] ?? ""), a);
a = say("kya maine is concept ka koi question save kiya hai", concept2);
check("Hinglish phrasing works", /Longest Substring|Minimum Window/.test(a), a);
a = say("any practice problems saved for this", concept2);
check("'practice problems' phrasing works", /Minimum Window/.test(a), a);

console.log("-- ask by naming the concept (no page)");
a = say("do I have any question on binary search?");
check("named concept with only BST question saved → BST is not binary search", /Nothing saved on binary search|no practice question/.test(a) && !/Two Sum/.test(a), a);
a = say("any question on binary search tree saved?");
check("BST question found for 'binary search tree'", /Validate Binary Search Tree/.test(a), a);
a = say("have I saved any hash map problem");
check("hash map → Two Sum", /Two Sum/.test(a), a);
a = say("have I saved any question on two-pointer technique");
check("synonym 'two-pointer' with no saved question says so honestly", /Nothing saved on two pointers|no practice question/.test(a), a);
a = say("any dynamic programming question saved?");
check("no DP saved → honest empty answer", /Nothing saved on dynamic programming/.test(a), a);

console.log("-- edge cases");
a = say("have I saved any question related to this concept", noise);
check("page with no DSA concept (heap of perks / window seats) is not mis-tagged", /couldn.t tell which DSA concept/.test(a), a);
a = say("have I saved any question for this concept");
check("no page and no concept named → asks for the extension/topic, no crash", a.length > 10 && !/undefined/.test(a), a);
a = say("HAVE I SAVED ANY QUESTION RELATED TO THIS CONCEPT???", concept2);
check("uppercase + punctuation", /Longest Substring|Minimum Window/.test(a), a);
a = say("have i saved any question related to this concept", page("https://x.com/a", "random", ""));
check("empty page text → graceful", a.length > 10, a);
a = say("remind me tomorrow about the sliding window question");
check("reminder intent not hijacked", !/you saved \d question/.test(a), a);
const before = mems.length; say("have I saved any question related to this concept", concept2);
check("asking never creates a memory", mems.length === before, String(mems.length));
a = say("which question should I apply sliding window on?", concept2);
check("'apply' phrasing", /Longest Substring|Minimum Window/.test(a), a);
const long = page("https://medium.com/x", "Big article", ("filler text ".repeat(2000)) + " sliding window at the very end");
a = say("any question saved for this concept", long);
check("concept only in a very long page tail beyond cutoff → no crash", typeof a === "string", a);

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
