// DSA concept layer: recognises algorithm patterns in any saved page, so Acorn can connect a concept
// you're reading with the practice questions you saved earlier (even when the words differ).
import type { Memory } from "./types";

interface Concept { label: string; re: RegExp; apply: string }
export const CONCEPTS: Record<string, Concept> = {
  slidingwindow: { label: "sliding window", re: /sliding[\s-]*window|window technique|longest substring|subarray of (?:size|length) k|at most k distinct|minimum window|fixed[\s-]*size window|variable[\s-]*size window/i,
    apply: "Use it when the answer is a best contiguous subarray or substring: keep two indices, grow the right edge, shrink the left when the rule breaks." },
  twopointers: { label: "two pointers", re: /two[\s-]*pointers?|2[\s-]*pointers?|left and right pointers?|fast (?:and|&) slow|\b3 ?sum\b|three ?sum|container with most water|sorted array.*pair|remove duplicates from sorted/i,
    apply: "Use it on sorted data or when you can walk inward from both ends: move the pointer that can still improve the answer." },
  binarysearch: { label: "binary search", re: /binary[\s-]*search(?![\s-]*tree)|search in rotated|lower bound|upper bound|koko eating|capacity to ship|search insert position|peak element/i,
    apply: "Use it whenever the answer space is monotonic (sorted array, or 'smallest x such that…'): halve the range each step." },
  dp: { label: "dynamic programming", re: /dynamic programming|\bdp\b|memoi[sz]ation|tabulation|knapsack|longest common subsequence|\blcs\b|longest increasing subsequence|coin change|edit distance|house robber|climbing stairs|unique paths/i,
    apply: "Use it when subproblems overlap: define the state, write the recurrence, then memoise or build the table bottom-up." },
  graph: { label: "graphs (BFS/DFS)", re: /\bbfs\b|\bdfs\b|breadth[\s-]*first|depth[\s-]*first|graph traversal|shortest path|dijkstra|topological|union[\s-]*find|disjoint set|number of islands|connected components|adjacency (?:list|matrix)|course schedule/i,
    apply: "Use BFS for shortest steps in unweighted graphs, DFS for exploring or counting components, and a visited set so nodes aren't repeated." },
  tree: { label: "trees", re: /binary tree|\bbst\b|binary search tree|tree traversal|in-?order|pre-?order|post-?order|level[\s-]*order|lowest common ancestor|\blca\b|\btrie\b|max(?:imum)? depth of/i,
    apply: "Use recursion (return a value up from each subtree) or a queue for level order; for a BST lean on its ordering." },
  heap: { label: "heap / priority queue", re: /priority queue|min[\s-]*heap|max[\s-]*heap|binary heap|heapify|\bheapq\b|heap[\s-]*sort|top k\b|k(?:th)? largest|k(?:th)? smallest|k closest|median of (?:a )?(?:data )?stream|merge k sorted/i,
    apply: "Use it when you repeatedly need the smallest or largest item: keep a heap of size k instead of sorting everything." },
  hashing: { label: "hashing", re: /hash[\s-]*map|hash[\s-]*table|hash[\s-]*set|\btwo sum\b|frequency (?:map|count|array)|group anagrams|valid anagram|contains duplicate/i,
    apply: "Use a map to remember what you've seen so each lookup is O(1): complement, frequency or index." },
  prefixsum: { label: "prefix sums", re: /prefix[\s-]*sum|cumulative sum|subarray sum equals k|difference array|range sum query/i,
    apply: "Precompute running totals so any range sum is one subtraction; pair with a hash map for 'sum equals k'." },
  stack: { label: "stack / monotonic stack", re: /monotonic (?:stack|queue)|next greater|valid parentheses|largest rectangle in histogram|daily temperatures|min stack/i,
    apply: "Use a stack when the answer depends on the nearest earlier/greater element: pop while the rule is violated." },
  backtracking: { label: "backtracking", re: /backtrack|n[\s-]*queens?|sudoku solver|combination sum|permutations of|subsets of|generate parentheses|word search/i,
    apply: "Use it to enumerate choices: pick, recurse, undo; prune branches that can't work." },
  greedy: { label: "greedy", re: /\bgreedy\b|interval scheduling|merge intervals|jump game|activity selection|non-overlapping intervals/i,
    apply: "Use it when a locally best choice is provably safe, usually after sorting by one key." },
  linkedlist: { label: "linked lists", re: /linked[\s-]*list|reverse (?:a )?list|cycle detection|floyd|tortoise and hare|middle of the linked/i,
    apply: "Use slow/fast pointers for middle and cycles, and a dummy head to simplify edits." },
  bits: { label: "bit manipulation", re: /bit[\s-]*manipulation|bitmask|\bxor\b|single number|count set bits/i,
    apply: "XOR cancels pairs, shifts and masks test or set single bits." },
};

export interface Hit { id: string; score: number }
/** Concepts found in a text; title mentions count triple. Returns the strongest ones. */
export function detectConcepts(text: string, title = ""): Hit[] {
  const out: Hit[] = [];
  for (const [id, c] of Object.entries(CONCEPTS)) {
    const g = new RegExp(c.re.source, "gi");
    const n = (text.match(g)?.length ?? 0) + 3 * (title.match(g)?.length ?? 0);
    if (n > 0) out.push({ id, score: n });
  }
  out.sort((a, b) => b.score - a.score);
  const top = out[0]?.score ?? 0;
  return out.filter((h) => h.score >= Math.max(1, top / 2)).slice(0, 3);
}
export const memoryConcepts = (m: Memory) => detectConcepts(m.content.slice(0, 5000), m.title);

const PROBLEM_URL = /leetcode\.com\/problems|geeksforgeeks\.org\/problems|codeforces\.com\/(?:problemset|contest)|hackerrank\.com\/challenges|codechef\.com\/problems|interviewbit\.com\/problems|naukri\.com\/code360|atcoder\.jp|neetcode\.io\/problems|takeuforward|cses\.fi\/problemset|codingninjas\.com\/studio\/problems/i;
/** Is this saved item a practice question (vs a concept explainer / post)? */
export function isQuestion(m: Pick<Memory, "title" | "content" | "url">): boolean {
  if (m.url && PROBLEM_URL.test(m.url)) return true;
  const t = m.content.slice(0, 3000); let sig = 0;
  if (/^\s*\d{1,4}\.\s+\S/.test(m.title)) sig++;
  if (/\b(given (?:an?|the|two|a string|an array)|you are given|find the|return (?:the|an|true|false|\w+ of))\b/i.test(t)) sig++;
  if (/\bexample \d?:?|\bconstraints?:|input format|sample (?:input|output)/i.test(t)) sig++;
  if (/\b(medium|hard|easy)\b.*\b(problem|question)\b|\b(problem|question)\b.*\b(medium|hard|easy)\b/i.test(t.slice(0, 400))) sig++;
  if (/\b(problem|question|leetcode|dsa question)\b/i.test(m.title)) sig++;
  return sig >= 2;
}

/** Saved items that share a concept with `ids`, questions first, best overlap first. */
export function relatedByConcept(ids: string[], mems: Memory[], excludeUrl?: string) {
  const want = new Set(ids);
  const scored = mems.filter((m) => !(excludeUrl && m.url === excludeUrl)).map((m) => {
    const hits = memoryConcepts(m).filter((h) => want.has(h.id));
    return { m, overlap: hits.reduce((s, h) => s + Math.min(h.score, 4), 0), hits: hits.map((h) => h.id) };
  }).filter((x) => x.overlap > 0).sort((a, b) => b.overlap - a.overlap || +new Date(b.m.savedAt) - +new Date(a.m.savedAt));
  return { questions: scored.filter((x) => isQuestion(x.m)), material: scored.filter((x) => !isQuestion(x.m)) };
}
