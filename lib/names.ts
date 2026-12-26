/** Trims a typed name to something safe to show: single spaces, at most 40 characters. */
export function cleanName(raw: string): string {
  // Count whole characters, so a cut never splits an emoji or a styled letter in half.
  return Array.from(raw.replace(/\s+/g, ' ').trim()).slice(0, 40).join('').trim()
}

/** A starting name from an email address, for accounts made without one: "ada.obi@x.com" gives "Ada". */
export function nameFromEmail(email: string): string {
  const word = email.split('@')[0].split(/[^A-Za-z]+/).find((w) => w.length > 1) ?? ''
  return word ? word[0].toUpperCase() + word.slice(1, 40).toLowerCase() : 'Student'
}

/**
 * The letter shown in an avatar. Styled letters people paste into names ("𝑺𝒉𝒊𝒍𝒐𝒉") become plain ones ("S"),
 * and a character made of several code units (an emoji, a styled letter) is kept whole instead of being cut in half.
 */
export function initialOf(name: string): string {
  const plain = name.normalize('NFKC').trim()
  const first =
    typeof Intl !== 'undefined' && 'Segmenter' in Intl
      ? new Intl.Segmenter().segment(plain)[Symbol.iterator]().next().value?.segment
      : Array.from(plain)[0]
  return first ? first.toUpperCase() : '?'
}
