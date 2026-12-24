// Arabic letters join, so splitting them into separate spans breaks the
// shaping. Arabic text animates word by word instead of letter by letter.
const ARABIC = /[؀-ۿ]/

// Animation units for a line of text: letters, or whole words for Arabic.
export function splitGlyphs(text) {
  if (ARABIC.test(text)) return text.split(/(\s+)/).filter(Boolean)
  return text.split('')
}

// Letters grouped by word (with a running letter index for staggers), so a long
// title wraps between words and never inside one.
export function wordChars(text) {
  let n = 0
  return text.split(' ').map((word) => (ARABIC.test(word) ? [word] : [...word]).map((c) => ({ c, i: n++ })))
}
