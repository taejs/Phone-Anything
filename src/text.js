/** 비밀번호와 직접 쓴 말을 견줄 때 띄어쓰기, 문장 부호, 대소문자를 무시한다. @param {string} text */
export const plain = (text) => text.normalize('NFC').toLowerCase().replace(/[\s.,!?~…'"“”‘’]/g, '')
