// A short tap is 1, a long tap is 2, matching the tower instrument.
export const tapeKnock = '112'
export const isKnock = (pattern) => typeof pattern === 'string' && /^[12]{3}$/.test(pattern)
export const describe = (pattern) => [...pattern].map((n) => (n === '1' ? '短' : '长')).join('、')
export const replyTo = (pattern) => pattern.replace(/[12]/g, (n) => (n === '1' ? '2' : '1'))

// One receiver simply feeds the outgoing signal back. The other answers.
export function channels(pattern) {
  if (!isKnock(pattern)) return []
  const answer = replyTo(pattern)
  return pattern[0] === '1' ? [pattern, answer] : [answer, pattern]
}

export function tapKey(code) {
  if (code === 'ArrowLeft' || code === 'KeyA') return '1'
  if (code === 'ArrowRight' || code === 'KeyD') return '2'
  return ''
}
