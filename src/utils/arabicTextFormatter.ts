export interface TextSegment {
  text: string;
  isArabic: boolean;
}

const BRACKETED_SEGMENT_REGEX =
  /(\([^()]+\)|﴿[^﴿﴾]+﴾|«[^«»]+»|"[^"]+"|“[^”]+”)/g;

const URDU_EXCLUSIVE_CHARS =
  /[\u067E\u0679\u0686\u0688\u0691\u0698\u06AF\u06BA\u06BE\u06C1\u06D2]/;

const URDU_COMMON_WORDS =
  /(?:^|\s)(?:اور|کا|کی|کے|کو|میں|سے|پر|یہ|وہ|ہے|ہیں|تھا|تھے|تھی|کرو|کریں|کرنا|ہو|ہوتا|ہوتی|یعنی|ترجمہ|بھی|نہیں|یا|تا|آخری?|صرف|وغیرہ|مثلاً|تقریباً|مطابق|سورۃ|سورت|آیت)(?=\s|$|[۔،,])/u;

const KNOWN_ARABIC_PHRASES =
  /(?:ربنا\s+آتنا|اللهم|اللّٰهُمَّ|سبحان|الحمد|لا\s+إلٰ?ه|بسم\s+الله|اقیموا\s+الصلاۃ|سبح\s+اسم\s+ربک|فذکر\s+ان\s+نفعت|یا\s+بشریٰ|الم،\s*حم،\s*یٰس|حَسْبُنَا|إِنَّا\s+لِلّٰهِ|أَعُوذُ|صَلَّى\s+الله|آمن\s+الرسول)/u;

export function isArabicScripturalSegment(raw: string): boolean {
  const inner = raw.replace(/^[(﴿«"“]|[)﴾»"”]$/g, '').trim();
  if (!inner) return false;
  if (raw.startsWith('﴿') && raw.endsWith('﴾')) return true;
  if (URDU_EXCLUSIVE_CHARS.test(inner)) return false;
  if (URDU_COMMON_WORDS.test(inner)) return false;

  // Strong Arabic tashkeel (excludes isolated Urdu kasra \u0650 & khari-zabar \u0670)
  const strongHarakatCount = (inner.match(/[\u064B-\u064F\u0651\u0652]/g) || []).length;
  // Arabic-specific letters: أ إ ة ك ي ى ه
  const arabicLetterCount = (
    inner.match(/[\u0623\u0625\u0629\u0643\u064A\u0649\u0647]/g) || []
  ).length;
  const words = inner.split(/\s+/).filter(Boolean);

  if (strongHarakatCount >= 2) return true;
  if (arabicLetterCount >= 2 && words.length >= 2) return true;
  if (KNOWN_ARABIC_PHRASES.test(inner)) return true;

  return false;
}

function splitUnbracketedArabicRuns(chunk: string): TextSegment[] {
  if (!chunk) return [];
  // Detect runs of >= 2 Arabic words containing strong harakat and no Urdu-exclusive letters
  const tokens = chunk.split(/(\s+)/);
  const wordFlags = tokens.map((tok) => {
    if (!tok || /^\s+$/.test(tok)) return null;
    if (URDU_EXCLUSIVE_CHARS.test(tok)) return false;
    const clean = tok.replace(/[۔،,.:؛!؟()«»"“”]/g, '');
    if (!clean) return null;
    const hasStrongHarakat = /[\u064B-\u064F\u0651\u0652]/.test(clean);
    const hasArabicOnly = /[\u0623\u0625\u0629\u0643\u064A\u0649\u0647]/.test(clean);
    return hasStrongHarakat || (hasArabicOnly && /[\u064B-\u065F\u0670]/.test(clean));
  });

  // Only treat as an inline Arabic run if there are at least 2 consecutive Arabic words (or 1 word with >= 2 strong harakat)
  const result: TextSegment[] = [];
  let i = 0;

  while (i < tokens.length) {
    if (wordFlags[i] === true) {
      let j = i;
      let arabicWordCount = 0;
      let harakatTotal = 0;
      while (j < tokens.length && (wordFlags[j] === true || wordFlags[j] === null)) {
        if (wordFlags[j] === true) {
          arabicWordCount += 1;
          harakatTotal += (tokens[j].match(/[\u064B-\u064F\u0651\u0652]/g) || []).length;
        }
        j += 1;
      }
      // Trim trailing whitespace from the Arabic run
      while (j > i && wordFlags[j - 1] === null) {
        j -= 1;
      }
      const runText = tokens.slice(i, j).join('');
      const isTrueArabic = arabicWordCount >= 2 || harakatTotal >= 2;
      result.push({ text: runText, isArabic: isTrueArabic });
      i = j;
    } else {
      let j = i;
      while (j < tokens.length && wordFlags[j] !== true) {
        j += 1;
      }
      result.push({ text: tokens.slice(i, j).join(''), isArabic: false });
      i = j;
    }
  }

  return mergeAdjacentSegments(result);
}

function mergeAdjacentSegments(segments: TextSegment[]): TextSegment[] {
  const merged: TextSegment[] = [];
  for (const seg of segments) {
    if (!seg.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.isArabic === seg.isArabic) {
      prev.text += seg.text;
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

export function segmentUrduAndArabic(text: string): TextSegment[] {
  if (!text) return [];
  const out: TextSegment[] = [];
  let lastIndex = 0;

  BRACKETED_SEGMENT_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BRACKETED_SEGMENT_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out.push(...splitUnbracketedArabicRuns(text.slice(lastIndex, match.index)));
    }
    const segText = match[0];
    if (isArabicScripturalSegment(segText)) {
      out.push({ text: segText, isArabic: true });
    } else {
      out.push(...splitUnbracketedArabicRuns(segText));
    }
    lastIndex = match.index + segText.length;
  }

  if (lastIndex < text.length) {
    out.push(...splitUnbracketedArabicRuns(text.slice(lastIndex)));
  }

  return mergeAdjacentSegments(out);
}
