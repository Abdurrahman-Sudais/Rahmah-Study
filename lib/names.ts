/** Trims a typed name to something safe to show: single spaces, at most 40 characters. */
export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 40)
}

/** A starting name from an email address, for accounts made without one: "ada.obi@x.com" gives "Ada". */
export function nameFromEmail(email: string): string {
  const word = email.split('@')[0].split(/[^A-Za-z]+/).find((w) => w.length > 1) ?? ''
  return word ? word[0].toUpperCase() + word.slice(1, 40).toLowerCase() : 'Student'
}
