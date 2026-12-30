// 폰 화면의 버튼과 안내. 이야기 글은 여기 없다.

export const WORDS = {
  ko: {
    apps: { messages: '메시지', phone: '전화', calendar: '캘린더', photos: '사진', notes: '메모', map: '지도' }, settings: '설정', recents: '최근 통화', cancel: '취소', enterPasscode: '암호 입력',
    start: '폰 켜기', resume: '이어서 하기', restart: '처음부터', menu: '이야기 메뉴', close: '닫기', back: '뒤로', home: '홈',
    by: (name) => `글 ${name}`, battery: (n) => `배터리 ${n}%`,
    unlock: '잠금 풀기', code: '비밀번호', hint: (text) => `힌트: ${text}`, wrong: '맞지 않아요', erase: '지우기', ok: '확인', locked: '잠겨 있음',
    reply: '답장', me: '나', now: '지금', unread: (n) => `안 읽은 메시지 ${n}개`, notReadYet: '아직 안 읽음', sentMark: '1', newMark: '1', pinned: '고정됨',
    typing: '입력 중', typingBy: (name) => `${name} 입력 중`, write: '메시지', send: '보내기', nothingToSay: '지금은 보낼 말이 없다', newChat: '아직 나눈 대화가 없다', picture: '사진', seeOnMap: '지도에서 보기',
    prevMonth: '지난달', nextMonth: '다음 달', noEvents: '일정 없음', allDay: '종일', today: '오늘',
    prev: '이전', next: '다음', photoCount: (n) => `${n}장`,
    deleted: '최근 삭제된 항목', deletedOn: (day) => `${day}에 삭제`, notesTotal: (n) => `${n}개의 메모`, done: '함', todo: '안 함',
    places: '저장한 장소',
    calls: { in: '받은 전화', out: '건 전화', missed: '부재중 전화', voicemail: '음성 메시지' },
    ringing: '휴대전화', onCall: '통화 중', answer: '응답', decline: '거절', hangup: '종료',
    ending: (n) => `엔딩 ${n}번`, card: '공유 카드 만들기', cardHelp: '그림을 길게 누르면 저장할 수 있어요. 엔딩 이름은 들어 있지 않아요.', saveCard: '그림 저장', shareCard: '공유',
    cardLine: (n, total) => `엔딩 ${total}개 중 ${n}개를 찾았다`, cardTime: (m) => `${m}분 걸림`,
    rewind: '마지막 선택으로 돌아가기', gallery: '엔딩 도감', galleryCount: (n, total) => `${total}개 중 ${n}개`, notFound: '아직 만나지 못한 엔딩',
    language: '언어', languageWarn: '이 언어로 바꾸면 처음부터 시작합니다. 한 번 더 누르면 바꿉니다.',
    speed: '메시지 속도', speeds: { 1: '보통', 2: '빠르게', 4: '아주 빠르게' },
    keep: '이어하기 코드', keepHelp: '이 코드를 다른 브라우저의 이야기 메뉴에 넣으면 지금 이 자리에서 이어집니다.', copyCode: '코드 복사', copyLink: '이어하기 링크 복사', copied: '복사했어요', copyFailed: '글을 직접 골라 복사하세요',
    enterCode: '코드로 이어서 하기', codeBox: '이어하기 코드 붙여 넣기', load: '불러오기', badCode: '읽을 수 없는 코드예요. 처음부터 끝까지 복사했는지 확인하세요.',
    restartSure: '한 번 더 누르면 처음부터 시작합니다', noStorage: '이 브라우저는 저장을 막고 있어요. 나가기 전에 이어하기 코드를 복사해 두세요.',
    trialEnd: '체험판은 여기까지입니다', writer: '작가 화면', newMessage: '새 메시지',
  },
  en: {
    apps: { messages: 'Messages', phone: 'Phone', calendar: 'Calendar', photos: 'Photos', notes: 'Notes', map: 'Maps' }, settings: 'Settings', recents: 'Recents', cancel: 'Cancel', enterPasscode: 'Enter Passcode',
    start: 'Turn on the phone', resume: 'Continue', restart: 'Start over', menu: 'Story menu', close: 'Close', back: 'Back', home: 'Home',
    by: (name) => `By ${name}`, battery: (n) => `Battery ${n}%`,
    unlock: 'Unlock', code: 'Code', hint: (text) => `Hint: ${text}`, wrong: 'That is not it', erase: 'Delete', ok: 'OK', locked: 'Locked',
    reply: 'Reply', me: 'Me', now: 'now', unread: (n) => `${n} unread`, notReadYet: 'Not read yet', sentMark: 'Delivered', newMark: 'New', pinned: 'Pinned',
    typing: 'typing', typingBy: (name) => `${name} is typing`, write: 'Message', send: 'Send', nothingToSay: 'Nothing to say right now', newChat: 'No messages yet', picture: 'Picture', seeOnMap: 'See on map',
    prevMonth: 'Previous month', nextMonth: 'Next month', noEvents: 'No events', allDay: 'All day', today: 'Today',
    prev: 'Previous', next: 'Next', photoCount: (n) => (n === 1 ? '1 photo' : `${n} photos`),
    deleted: 'Recently Deleted', deletedOn: (day) => `Deleted ${day}`, notesTotal: (n) => (n === 1 ? '1 Note' : `${n} Notes`), done: 'Done', todo: 'Not done',
    places: 'Saved places',
    calls: { in: 'Incoming', out: 'Outgoing', missed: 'Missed call', voicemail: 'Voicemail' },
    ringing: 'mobile', onCall: 'On a call', answer: 'Accept', decline: 'Decline', hangup: 'End',
    ending: (n) => `Ending no. ${n}`, card: 'Make a share card', cardHelp: 'Press and hold the picture to save it. It does not show the name of the ending.', saveCard: 'Save picture', shareCard: 'Share',
    cardLine: (n, total) => `Found ${n} of ${total} endings`, cardTime: (m) => `in ${m} min`,
    rewind: 'Go back to the last choice', gallery: 'Endings', galleryCount: (n, total) => `${n} of ${total}`, notFound: 'Not found yet',
    language: 'Language', languageWarn: 'This language starts over from the beginning. Press again to switch.',
    speed: 'Message speed', speeds: { 1: 'Normal', 2: 'Fast', 4: 'Very fast' },
    keep: 'Continue code', keepHelp: 'Enter this code in the story menu of another browser to pick up right here.', copyCode: 'Copy code', copyLink: 'Copy continue link', copied: 'Copied', copyFailed: 'Select the text and copy it',
    enterCode: 'Continue from a code', codeBox: 'Paste a continue code', load: 'Load', badCode: 'This code cannot be read. Check that you copied all of it.',
    restartSure: 'Press again to start over', noStorage: 'This browser blocks saving. Copy the continue code before you leave.',
    trialEnd: 'This is the end of the trial', writer: 'Writer view', newMessage: 'New message',
  },
}

const DAYS = { ko: ['일', '월', '화', '수', '목', '금', '토'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }
const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** 이야기 시각(분)을 나눈다. */
export function parts(at) {
  const d = new Date(at * 60000)
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay(), hh: d.getUTCHours(), mm: d.getUTCMinutes() }
}
const two = (n) => String(n).padStart(2, '0')
export const time = (at) => `${two(parts(at).hh)}:${two(parts(at).mm)}`
export const weekdays = (lang) => DAYS[lang]
export const monthName = (lang, m) => (lang === 'ko' ? `${m + 1}월` : LONG_MONTHS[m])
export const yearName = (lang, y) => (lang === 'ko' ? `${y}년` : String(y))
export function dayName(lang, at) {
  const { m, d, w } = parts(at)
  return lang === 'ko' ? `${m + 1}월 ${d}일 ${DAYS.ko[w]}요일` : `${LONG_DAYS[w]}, ${LONG_MONTHS[m]} ${d}`
}
export function shortDay(lang, at) {
  const { m, d } = parts(at)
  return lang === 'ko' ? `${m + 1}월 ${d}일` : `${LONG_MONTHS[m].slice(0, 3)} ${d}`
}
