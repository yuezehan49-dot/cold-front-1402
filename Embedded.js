// Release the inline source once the offline build has decoded it.
export function decodeEmbedded(tag) {
  const data = tag.textContent.trim()
  tag.remove()
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data).buffer
  const binary = atob(data),
    bytes = new Uint8Array(binary.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}
