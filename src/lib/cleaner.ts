// OpenDictate's transcript cleaner, line for line from src-tauri/crates/core/src/cleaner.rs
// (itself a Rust port of BetterWispr's TranscriptCleaner.swift, Apache-2.0).
// English only here: the app also detects the language and leaves the others alone.

type Token = { word: string; trailing: string };

const FILLERS = new Set(["uh", "uhh", "uhm", "um", "umm", "er", "erm", "hm", "hmm", "mm", "mmm"]);
const KEPT_DOUBLES = new Set(["that", "had", "is", "very", "really", "long", "bye", "no", "ha"]);
const NUMBER_WORDS = new Set(["zero", "oh", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]);
const REPAIR_CUES = [["sorry"], ["no"], ["wait"], ["oops"], ["actually"], ["i", "mean"]];
const CORRECTING = new Set(["no", "i mean"]);
const SUBJECT_PRONOUNS = new Set(["i", "we", "you", "he", "she", "it", "they"]);
const REPAIR_REACH = 4;

const hasSentenceEnd = (s: string) => /[.?!]/.test(s);
const hasTerminator = (s: string) => /[.?!…]/.test(s);
const hasClauseBreak = (s: string) => /[.?!…,]/.test(s);
const isBlank = (s: string) => /^\s*$/.test(s);
const lower = (t: Token) => t.word.toLowerCase();

export function clean(text: string): string {
  const matches = [...text.matchAll(/[\p{L}\p{M}\p{N}_'’-]+/gu)];
  if (matches.length === 0) return text.trim();
  const tokens: Token[] = matches.map((m, i) => ({
    word: m[0],
    trailing: text.slice(m.index + m[0].length, matches[i + 1]?.index ?? text.length),
  }));
  const kept = destutter(dropRepairs(dropFillers(tokens)));
  let result = (text.slice(0, matches[0].index) + kept.map((t) => t.word + t.trailing).join("")).replace(/ {2,}/g, " ").trim();
  if (result.endsWith(",")) result = result.slice(0, -1);
  return result.trim();
}

function dropFillers(tokens: Token[]): Token[] {
  const kept: Token[] = [];
  let capitalizeNext = false;
  for (let i = 0; i < tokens.length; i++) {
    const last = kept.at(-1);
    const removed = fillerLength(tokens, i, last?.trailing);
    if (removed > 0) {
      i += removed - 1;
      const removedTrailing = tokens[i].trailing;
      if (!last) {
        capitalizeNext = true;
        continue;
      }
      const previous = last.trailing;
      capitalizeNext = hasSentenceEnd(previous);
      if (hasTerminator(removedTrailing) && !hasTerminator(previous)) last.trailing = removedTrailing;
      else if (removed > 1 && previous.includes(",") && removedTrailing.includes(",")) last.trailing = previous.replaceAll(",", "");
      continue;
    }
    const token = { ...tokens[i] };
    if (capitalizeNext && token.word === token.word.toLowerCase()) token.word = token.word[0].toUpperCase() + token.word.slice(1);
    capitalizeNext = false;
    kept.push(token);
  }
  return kept;
}

function fillerLength(tokens: Token[], i: number, previous: string | undefined): number {
  const word = lower(tokens[i]);
  const followsNumber = i > 0 && /^\p{N}+$/u.test(tokens[i - 1].word);
  if (FILLERS.has(word) && !(word === "mm" && followsNumber)) return 1;
  return isSetOffYouKnow(tokens, i, previous) ? 2 : 0;
}

function isSetOffYouKnow(tokens: Token[], i: number, previous: string | undefined): boolean {
  if (i + 1 >= tokens.length || lower(tokens[i]) !== "you" || lower(tokens[i + 1]) !== "know" || !isBlank(tokens[i].trailing)) return false;
  const following = tokens[i + 1].trailing;
  const before = previous === undefined || hasClauseBreak(previous);
  const after = !following.includes("?") && (i + 2 === tokens.length || hasClauseBreak(following));
  return before && after;
}

/** "to Pune, sorry, no, to Delhi" becomes "to Delhi" when the repair restarts on a recent word. */
function dropRepairs(input: Token[]): Token[] {
  const tokens = input.map((t) => ({ ...t }));
  let i = 1;
  while (i < tokens.length) {
    const windowStart = Math.max(0, i - REPAIR_REACH);
    let sentenceStart = windowStart;
    for (let j = i - 1; j >= windowStart; j--) {
      if (hasTerminator(tokens[j].trailing)) {
        sentenceStart = j + 1;
        break;
      }
    }
    const onset = tokens[i - 1].trailing.includes(",") ? repairOnset(tokens, i) : null;
    let anchor = -1;
    if (onset !== null) {
      for (let j = i - 1; j >= sentenceStart; j--) {
        if (lower(tokens[j]) === lower(tokens[onset])) {
          anchor = j;
          break;
        }
      }
      if (anchor >= 0 && SUBJECT_PRONOUNS.has(lower(tokens[anchor]).split(/['’]/)[0])) anchor = -1;
    }
    if (onset === null || anchor < 0) {
      i++;
      continue;
    }
    tokens[anchor].trailing = tokens[onset].trailing;
    tokens.splice(anchor + 1, onset - anchor);
    i = anchor + 1;
  }
  return tokens;
}

function repairOnset(tokens: Token[], start: number): number | null {
  let end = start;
  const cues: string[][] = [];
  for (;;) {
    const cue = REPAIR_CUES.find((c) => end + c.length <= tokens.length && c.every((w, k) => lower(tokens[end + k]) === w));
    if (!cue) break;
    cues.push(cue);
    end += cue.length;
  }
  const ok =
    end > start &&
    end < tokens.length &&
    cues.some((c) => CORRECTING.has(c.join(" "))) &&
    (cues.length > 1 || tokens[end - 1].trailing.includes(",")) &&
    !tokens.slice(start, end).some((t) => hasTerminator(t.trailing));
  return ok ? end : null;
}

function destutter(tokens: Token[]): Token[] {
  let i = 0;
  while (i < tokens.length) {
    const n = [3, 2, 1].find((size) => repeats(tokens, i, size));
    if (!n) {
      i++;
      continue;
    }
    tokens[i + n - 1].trailing = tokens[i + 2 * n - 1].trailing;
    tokens.splice(i + n, n);
  }
  return tokens;
}

function repeats(tokens: Token[], i: number, n: number): boolean {
  if (i + 2 * n > tokens.length) return false;
  const span = tokens.slice(i, i + 2 * n);
  for (let k = 0; k < n; k++) if (lower(span[k]) !== lower(span[n + k])) return false;
  return span.slice(0, -1).every((t) => isBlank(t.trailing)) && !span.some((t) => isProtected(lower(t), n === 1));
}

const isProtected = (word: string, single: boolean) => /\p{N}/u.test(word) || NUMBER_WORDS.has(word) || (single && KEPT_DOUBLES.has(word));

/** Which words of the original did not survive: a longest-common-subsequence diff over words. */
export function markRemoved(before: string, after: string): { text: string; removed: boolean }[] {
  const a = before.split(/(\s+)/).filter(Boolean);
  const words = a.filter((w) => !/^\s+$/.test(w));
  const b = after.split(/\s+/).filter(Boolean);
  const key = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  const table = Array.from({ length: words.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  // Built from the front and read from the back, so a repeated word keeps its later copy.
  for (let i = 1; i <= words.length; i++)
    for (let j = 1; j <= b.length; j++)
      table[i][j] = key(words[i - 1]) === key(b[j - 1]) ? table[i - 1][j - 1] + 1 : Math.max(table[i - 1][j], table[i][j - 1]);
  const keep = new Array<boolean>(words.length).fill(false);
  for (let i = words.length, j = b.length; i > 0 && j > 0; ) {
    if (key(words[i - 1]) === key(b[j - 1])) {
      keep[i - 1] = true;
      i--;
      j--;
    } else if (table[i - 1][j] >= table[i][j - 1]) i--;
    else j--;
  }
  let w = 0;
  // A space between two removed words goes with them, so a run reads as one stroke.
  return a.map((text) => (/^\s+$/.test(text) ? { text, removed: w > 0 && w < keep.length && !keep[w - 1] && !keep[w] } : { text, removed: !keep[w++] }));
}
