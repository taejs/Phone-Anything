export const ownerOf = (own) => own.user ?? 'me'
export const authorOf = (own, item) => item.by ?? ownerOf(own)
/** 이 사람이 쓴 다른 글에 적힌 프로필 사진도 빌려 쓴다 */
export const faceOf = (own, name) => (name === ownerOf(own) ? own.picture : own.items.find((item) => item.by === name && item.picture)?.picture)
export const firstText = (item) => (item.body ?? []).filter((step) => step.k === 'text' && step.text).map((step) => step.text)
