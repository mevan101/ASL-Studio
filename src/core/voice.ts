/** The file that holds a spoken line. What is in brackets is for reading only. */
export const voiceFile = (text: string) =>
  `${text.replace(/\s*\(.*?\)/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.mp3`
/** Every age mode has a voice of its own; the adults' one lives at the top. */
export const voiceDir = (age: string) => (age === 'adults' ? '' : `${age}/`)
