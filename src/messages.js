// 작가에게 보이는 검사 문장. 코드마다 한국어와 영어 한 쌍이다.

/** 받침에 맞는 조사를 붙인다. 한글로 끝나지 않으면 '은(는)'처럼 둘 다 적는다. */
const josa = (word, closed, open) => {
  const code = String(word).charCodeAt(String(word).length - 1) - 0xac00
  return `“${word}”${code < 0 || code > 11171 ? `${closed}(${open})` : code % 28 ? closed : open}`
}
const near = (p) => (p.near ? ` 혹시 “${p.near}”인가요?` : '')
const nearEn = (p) => (p.near ? ` Did you mean "${p.near}"?` : '')
const list = (p) => (p.list ?? []).slice(0, 12).join(', ')
const seconds = (ms) => Math.round(ms / 1000)

/** @type {Record<string, [(p: any) => string, (p: any) => string]>} */
export const MESSAGES = {
  unknownRecipe: [(p) => `“${p.word}” 예제가 없습니다. phone-anything recipes로 목록을 보세요.`, (p) => `Unknown recipe "${p.word}". Run phone-anything recipes to see the list.`],
  recipeConflict: [(p) => `이미 있는 파일을 덮어쓸 수 없습니다: ${p.file}`, (p) => `A file already exists: ${p.file}`],
  noTitle: [() => '작품 제목이 없습니다. 첫 줄에 `# 제목`을 적으세요.', () => 'There is no title. Write `# Title` on the first line.'],
  twoTitles: [() => '`# 제목`이 두 번 나옵니다. 앱과 사건은 `##`로 적으세요.', () => 'There are two `# Title` lines. Use `##` for apps and events.'],
  headingSpace: [() => '`#` 뒤에 한 칸을 띄워야 제목이 됩니다.', () => 'Put a space after `#` to make a heading.'],
  unknownSection: [(p) => `${josa(p.word, '은', '는')} 쓸 수 없는 제목입니다.${near(p)} 쓸 수 있는 것: ${list(p)}`, (p) => `"${p.word}" is not a section.${nearEn(p)} Sections: ${list(p)}`],
  strayHeading: [() => '이 자리에는 제목을 쓸 수 없습니다.', () => 'A heading cannot go here.'],
  twoTrials: [() => '`## trial`은 한 번만 적습니다.', () => 'Write `## trial` only once.'],
  indent: [() => '들여쓰기가 윗줄들과 맞지 않습니다. 한 단계에 두 칸씩 맞추세요.', () => 'This indent does not line up with the lines above. Use two spaces per level.'],
  twiceSetting: [(p) => `\`${p.word}:\`가 두 번 나옵니다.`, (p) => `\`${p.word}:\` appears twice.`],
  unknownSetting: [(p) => `${josa(p.word, '은', '는')} 여기서 쓸 수 없는 설정입니다.${near(p)} 쓸 수 있는 것: ${list(p)}`, (p) => `"${p.word}" is not a setting here.${nearEn(p)} Settings: ${list(p)}`],
  settingNotHere: [(p) => `\`${p.word}:\`는 이 항목에서 쓸 수 없습니다. 쓸 수 있는 것: ${list(p)}`, (p) => `\`${p.word}:\` does not work on this item. Settings: ${list(p)}`],
  settingTypo: [(p) => `“${p.word}:”를 그냥 글로 읽었습니다. 설정이라면 \`${p.near}:\`로 고치세요.`, (p) => `"${p.word}:" was read as plain text. If it is a setting, write \`${p.near}:\`.`],
  strayLine: [(p) => `이 자리에는 \`이름: 값\` 줄만 올 수 있습니다: “${p.word}”`, (p) => `Only \`name: value\` lines can go here: "${p.word}"`],
  outsidePicture: [(p) => `그림은 작품 폴더 안에 있어야 합니다: ${p.file}`, (p) => `Pictures must be inside the story folder: ${p.file}`],
  outsideTheme: [(p) => `테마 파일은 작품 폴더 안에 있어야 합니다: ${p.file || '(비어 있음)'}`, (p) => `Theme files must be inside the story folder: ${p.file || '(empty)'}`],
  badLang: [(p) => `\`lang\`은 ko 또는 en입니다. ${josa(p.word, '은', '는')} 쓸 수 없습니다.`, (p) => `\`lang\` is ko or en, not "${p.word}".`],
  noStart: [() => '이야기가 시작되는 때가 없습니다. 제목 아래에 `start: 2026-04-10 20:05`처럼 적으세요.', () => 'There is no start time. Write `start: 2026-04-10 20:05` under the title.'],
  badStart: [(p) => `\`start\`를 읽지 못했습니다: “${p.word}”. 2026-04-10 20:05처럼 적으세요.`, (p) => `Could not read \`start\`: "${p.word}". Write it like 2026-04-10 20:05.`],
  badBattery: [(p) => `배터리는 0%에서 100% 사이입니다: “${p.word}”`, (p) => `Battery goes from 0% to 100%: "${p.word}"`],
  badStat: [(p) => `\`stats\`는 “이름 숫자”를 쉼표로 이어 적습니다: “${p.word}”`, (p) => `\`stats\` is a comma list of "name number": "${p.word}"`],
  emptyCode: [() => '비밀번호가 비어 있습니다.', () => 'The code is empty.'],
  noHint: [() => '비밀번호에 `hint:`가 없습니다. 플레이어가 막히기 쉽습니다.', () => 'This code has no `hint:`. Players may get stuck.'],
  noClue: [() => '`clue:`가 없어서 답을 알아낼 수 있는지는 검사하지 못했습니다.', () => 'There is no `clue:`, so check cannot tell whether the answer can be found.'],
  lockWithoutCode: [() => '`## lock`에 `code:`가 없어서 폰이 잠기지 않습니다.', () => '`## lock` has no `code:`, so the phone is not locked.'],
  nothingUnread: [() => '`[unread]` 아래에 받은 메시지가 없습니다.', () => 'There is no received message below `[unread]`.'],
  needPicture: [(p) => `앨범에는 \`![이름](파일) 설명\` 줄이 옵니다: “${p.word}”`, (p) => `An album holds \`![name](file) caption\` lines: "${p.word}"`],
  noAlt: [() => '사진 이름이 비어 있습니다. `![이름](파일)`의 이름은 화면 낭독기가 읽어 줍니다.', () => 'This picture has no name. Screen readers read the name in `![name](file)`.'],
  emptyAlbum: [(p) => `“${p.word}” 앨범에 사진이 없습니다.`, (p) => `The album "${p.word}" has no pictures.`],
  badDate: [(p) => `날짜로 시작해야 합니다: “${p.word}”. \`- 4/18 14:00 제목\`처럼 적으세요.`, (p) => `This line must start with a date: "${p.word}". Write it like \`- 4/18 14:00 Title\`.`],
  dayWithoutName: [() => '일정에 제목이나 `@ 장소`가 없습니다.', () => 'This event has no title and no `@ place`.'],
  badPin: [(p) => `지도 핀은 \`- 이름 @ 가로, 세로\`이고 숫자는 0에서 100까지입니다: “${p.word}”`, (p) => `A map pin is \`- Name @ across, down\` with numbers from 0 to 100: "${p.word}"`],
  badCall: [(p) => `통화 기록에는 종류가 있어야 합니다(${list(p)}): “${p.word}”`, (p) => `A call needs a kind (${list(p)}): "${p.word}"`],
  needTurn: [(p) => `챗봇 대화는 \`me: 할 말\`과 \`ai: 답\`으로만 적습니다: “${p.word}”`, (p) => `A chatbot talk holds only \`me: words\` and \`ai: answer\` lines: "${p.word}"`],
  needHeading: [(p) => `\`## ${p.app}\` 아래의 내용은 \`### 이름\`으로 시작합니다.`, (p) => `Content under \`## ${p.app}\` starts with \`### Name\`.`],
  needDash: [(p) => `\`## ${p.app}\` 아래의 항목은 \`- \`로 시작합니다. 딸린 글은 두 칸 들여 쓰세요.`, (p) => `Items under \`## ${p.app}\` start with \`- \`. Indent their text by two spaces.`],
  noName: [() => '이름이 없습니다.', () => 'The name is missing.'],
  sameName: [(p) => `${josa(p.word, '이', '가')} 이 앱에 이미 있습니다.`, (p) => `"${p.word}" already exists in this app.`],
  sameEnding: [(p) => `“${p.word}” 엔딩이 이미 있습니다.`, (p) => `The ending "${p.word}" already exists.`],
  endingWithoutHint: [(p) => `“${p.word}” 엔딩에 \`hint:\`가 없습니다. 도감에 물음표만 보입니다.`, (p) => `The ending "${p.word}" has no \`hint:\`. The gallery will only show a question mark.`],
  ambiguous: [(p) => `${josa(p.word, '이', '가')} 여러 곳에 있습니다. 이 가운데 하나로 적으세요: ${list(p)}`, (p) => `"${p.word}" exists in several places. Write one of these: ${list(p)}`],
  needApp: [(p) => `통화 기록은 앱 이름을 붙여 적습니다: ${list(p)}`, (p) => `Write call log items with the app name: ${list(p)}`],
  unknownName: [(p) => `${josa(p.word, '이라는', '라는')} 것이 폰 안에 없습니다.${near(p)}`, (p) => `There is no "${p.word}" on the phone.${nearEn(p)}`],
  notLocked: [(p) => `“${p.word}”에는 \`code:\`가 없어서 풀 잠금이 없습니다.`, (p) => `"${p.word}" has no \`code:\`, so there is nothing to unlock.`],
  notChat: [(p) => `${josa(p.word, '은', '는')} 대화방이 아닙니다.${near(p)}`, (p) => `"${p.word}" is not a chat.${nearEn(p)}`],
  unknownStat: [(p) => `${josa(p.word, '은', '는')} \`stats:\`에 없는 숫자입니다.${near(p)}`, (p) => `"${p.word}" is not in \`stats:\`.${nearEn(p)}`],
  badCondition: [(p) => `조건을 읽지 못했습니다: “${p.word}”.${near(p)} 쓸 수 있는 것: start, unlock, open, read, said, typed, answer, decline, 숫자 비교`, (p) => `Could not read this condition: "${p.word}".${nearEn(p)} Conditions: start, unlock, open, read, said, typed, answer, decline, or a number comparison`],
  noLock: [() => '`## lock`이 없어서 폰 잠금을 쓸 수 없습니다.', () => 'There is no `## lock`, so the phone lock cannot be used.'],
  needName: [(p) => `“${p.word}” 뒤에 이름이 필요합니다.`, (p) => `"${p.word}" needs a name after it.`],
  unknownSaid: [(p) => `${josa(p.word, '이라는', '라는')} 선택지가 없습니다.${near(p)}`, (p) => `There is no choice "${p.word}".${nearEn(p)}`],
  unknownCall: [(p) => `“${p.word}”에게서 오는 전화(\`call ${p.word}\`)가 없습니다.${near(p)}`, (p) => `Nobody named "${p.word}" ever calls (\`call ${p.word}\`).${nearEn(p)}`],
  emptyCondition: [() => '조건이 비어 있습니다. `## when open 할 일`처럼 적으세요.', () => 'The condition is empty. Write it like `## when open To do`.'],
  emptyBranch: [() => '이 줄 아래에 두 칸 들여 쓴 줄이 있어야 합니다.', () => 'This line needs lines indented by two spaces below it.'],
  strayElse: [() => '`else`는 `if` 바로 다음에만 올 수 있습니다.', () => '`else` can only follow `if`.'],
  strayIndent: [() => '윗줄에는 딸린 줄을 둘 수 없습니다. 들여쓰기를 지우세요.', () => 'The line above cannot have indented lines. Remove the indent.'],
  typeWithoutChat: [() => '`> type:`은 대화방에서만 됩니다. 바로 위에 대화방 메시지가 있어야 합니다.', () => '`> type:` only works in a chat. It must follow a chat message.'],
  strayAnswer: [(p) => `\`> ${p.word}\`는 \`call 이름\` 바로 아래에만 올 수 있습니다.`, (p) => `\`> ${p.word}\` can only come right after \`call Name\`.`],
  emptyOption: [() => '선택지에 글이 없습니다.', () => 'This choice has no text.'],
  unknownLine: [(p) => `무슨 줄인지 모르겠습니다: “${p.word}”. 대사는 \`이름: 할 말\`, 지문은 \`(글)\`입니다.`, (p) => `Could not read this line: "${p.word}". Write speech as \`Name: words\` and narration as \`(text)\`.`],
  unknownPerson: [(p) => `${josa(p.word, '이라는', '라는')} 사람이 없습니다.${near(p)} 대화방 이름이나 \`with:\`에 있는 이름만 말할 수 있습니다: ${list(p)}`, (p) => `There is no one called "${p.word}".${nearEn(p)} Only chat names and names in \`with:\` can speak: ${list(p)}`],
  unknownPlace: [(p) => `지도에 “${p.word}” 핀이 없습니다.${near(p)}`, (p) => `There is no "${p.word}" pin on the map.${nearEn(p)}`],
  emptySpeech: [() => '대사가 비어 있습니다.', () => 'This message is empty.'],
  midWithoutChat: [() => '`[글]`이 어느 대화방에 나올지 알 수 없습니다. 위에 메시지를 두거나 `in 방 이름`을 적으세요.', () => 'It is not clear which chat this `[text]` belongs to. Put a message above it or write `in Chat name`.'],
  meWithoutChat: [() => '`me:`가 어느 대화방에서 말하는지 알 수 없습니다. 위에 메시지를 두거나 `in 방 이름`을 적으세요.', () => 'It is not clear which chat `me:` speaks in. Put a message above it or write `in Chat name`.'],
  badWait: [(p) => `시간을 읽지 못했습니다: “${p.word}”. \`wait 3s\`나 \`wait 2m\`처럼 적으세요.`, (p) => `Could not read the time: "${p.word}". Write \`wait 3s\` or \`wait 2m\`.`],
  badTyping: [(p) => `\`typing 이름 4s\`처럼 적으세요: “${p.word}”`, (p) => `Write \`typing Name 4s\`: "${p.word}"`],
  callInCall: [() => '통화하는 동안에는 다른 전화가 올 수 없습니다.', () => 'Another call cannot come in during a call.'],
  badTime: [(p) => `시각을 읽지 못했습니다: “${p.word}”. \`time 02:10\`, \`time +20m\`, \`time 2026-05-01 09:00\` 가운데 하나로 적으세요.`, (p) => `Could not read the time: "${p.word}". Write \`time 02:10\`, \`time +20m\` or \`time 2026-05-01 09:00\`.`],
  needScene: [() => '무대가 아직 없습니다. 먼저 `scene 장소`를 적으세요.', () => 'There is no scene yet. Write `scene Place` first.'],
  stagePicture: [() => '무대 대사에는 그림을 넣을 수 없습니다. 배경은 `scene 장소 그림`, 사람은 `stand 이름 그림`으로 바꿉니다.', () => 'A stage line cannot hold a picture. Use `scene Place file` for the background and `stand Name file` for a character.'],
  unknownEnding: [(p) => `“${p.word}” 엔딩이 없습니다.${near(p)}`, (p) => `There is no ending "${p.word}".${nearEn(p)}`],
  whichChat: [(p) => `${josa(p.word, '이', '가')} 여러 방에 있습니다. 윗줄에 \`in 방 이름\`을 적으세요: ${list(p)}`, (p) => `"${p.word}" is in several chats. Write \`in Chat name\` above this line: ${list(p)}`],
  whichRoom: [(p) => `윗줄의 갈래들이 서로 다른 방에서 끝나서(${list(p)}) 이 줄이 어느 방에 나올지 분명하지 않습니다. 지금은 ${p.word ? `“${p.word}” 방` : '화면 아래'}에 나옵니다. 윗줄에 \`in 방 이름\`을 적으세요.`, (p) => `The branches above end in different chats (${list(p)}), so it is not clear where this line goes. For now it goes to ${p.word ? `"${p.word}"` : 'the bottom of the screen'}. Write \`in Chat name\` above it.`],
  emptyEvent: [() => '이 사건에는 일어나는 일이 없습니다.', () => 'Nothing happens in this event.'],
  noApps: [() => '폰 안에 앱이 하나도 없습니다. `## messages`부터 적어 보세요.', () => 'The phone has no apps. Start with `## messages`.'],
  noEndings: [() => '엔딩이 없습니다. `## ending 이름`을 적고 사건에서 `ending 이름`으로 보내세요.', () => 'There are no endings. Write `## ending Name` and send players there with `ending Name`.'],

  missingPicture: [(p) => `그림 파일이 없습니다: ${p.file}`, (p) => `The picture file does not exist: ${p.file}`],
  missingTheme: [(p) => `테마 파일이 없습니다: ${p.file}`, (p) => `The theme file does not exist: ${p.file}`],
  heavyPicture: [(p) => `${p.file} 하나가 ${p.kb}KB입니다. 300KB 아래로 줄이면 폰에서 빨리 뜹니다.`, (p) => `${p.file} is ${p.kb}KB. Phones load it faster below 300KB.`],
  endingUnused: [(p) => `“${p.word}” 엔딩으로 보내는 \`ending ${p.word}\` 줄이 없습니다.`, (p) => `No \`ending ${p.word}\` line leads to the ending "${p.word}".`],
  endingUnreachable: [(p) => `“${p.word}” 엔딩에 닿을 수 없습니다. 할 수 있는 일을 다 해 보았습니다.`, (p) => `The ending "${p.word}" cannot be reached. Every possible move was tried.`],
  endingNotFound: [(p) => `“${p.word}” 엔딩에 닿지 못했습니다. ${p.steps}걸음을 해 보았고, 이야기가 커서 다 해 보지는 못했습니다. 조건을 확인하세요.`, (p) => `The ending "${p.word}" was not reached in ${p.steps} moves. The story is too large to try everything. Check its conditions.`],
  clueBroken: [(p) => `단서가 끊겼습니다. “${p.word}”의 비밀번호를 알려 주는 ${list(p)}에 먼저 닿을 수 없습니다.`, (p) => `The clue chain is broken. ${list(p)}, which gives the code for "${p.word}", cannot be reached first.`],
  itemNever: [(p) => `${josa(p.word, '은', '는')} 한 번도 화면에 나타나지 않습니다.`, (p) => `"${p.word}" never appears on the phone.`],
  itemNotFound: [(p) => `${josa(p.word, '이', '가')} 화면에 나타나는 것을 보지 못했습니다. 이야기가 커서 다 해 보지는 못했습니다.`, (p) => `"${p.word}" was not seen on the phone. The story is too large to try everything.`],
  eventNever: [(p) => `이 사건은 한 번도 일어나지 않습니다: when ${p.word}`, (p) => `This event never happens: when ${p.word}`],
  eventNotFound: [(p) => `이 사건이 일어나는 것을 보지 못했습니다. 이야기가 커서 다 해 보지는 못했습니다: when ${p.word}`, (p) => `This event was not seen happening. The story is too large to try everything: when ${p.word}`],
  choiceNever: [(p) => `이 선택지는 한 번도 고를 수 없습니다: “${p.word}”`, (p) => `This choice is never available: "${p.word}"`],
  stuck: [(p) => `더 할 일이 없는데 엔딩도 없는 곳이 있습니다. 가는 길: ${p.route}`, (p) => `Players can end up with nothing left to do and no ending. The way there: ${p.route}`],
  statUnused: [(p) => `${josa(p.word, '은', '는')} 바뀌기만 하고 어떤 조건에도 쓰이지 않습니다.`, (p) => `"${p.word}" changes but no condition uses it.`],
  shapeDiffers: [(p) => `${p.other}와 순서나 개수가 다릅니다(${p.word}). 플레이 도중에 언어를 바꾸면 처음부터 시작합니다.`, (p) => `The order or number of items differs from ${p.other} (${p.word}). Switching language during play will start over.`],
  sameLang: [(p) => `${p.other}와 \`lang\`이 같습니다.`, (p) => `This file has the same \`lang\` as ${p.other}.`],

  themeJson: [(p) => `JSON으로 읽지 못했습니다: ${p.word}`, (p) => `Could not read this file as JSON: ${p.word}`],
  themeMissing: [(p) => `\`${p.word}\` 색이 필요합니다.`, (p) => `The color \`${p.word}\` is required.`],
  themeColor: [(p) => `\`${p.key}\` 색은 #rrggbb로 적습니다: ${p.word}`, (p) => `Write the color \`${p.key}\` as #rrggbb: ${p.word}`],
  themeUnknown: [(p) => `\`${p.word}\`는 테마에 없는 이름입니다.`, (p) => `\`${p.word}\` is not part of a theme.`],
  themeRange: [(p) => `\`${p.key}\`는 ${p.low}에서 ${p.high} 사이의 숫자입니다: ${p.word}`, (p) => `\`${p.key}\` is a number from ${p.low} to ${p.high}: ${p.word}`],
  themeFont: [(p) => `글꼴에는 이름만 적습니다. 주소나 괄호는 쓸 수 없습니다: ${p.word}`, (p) => `A font is a list of names, without addresses or brackets: ${p.word}`],
  missingFont: [(p) => `글꼴 파일이 없습니다: ${p.file}`, (p) => `The font file does not exist: ${p.file}`],
  contrast: [(p) => `\`${p.front}\`와 \`${p.back}\`의 대비가 ${p.ratio}:1입니다. 4.5:1 이상이어야 읽힙니다.`, (p) => `\`${p.front}\` on \`${p.back}\` has a contrast of ${p.ratio}:1. Text needs at least 4.5:1.`],
}

/** @param {any} problem @param {'ko'|'en'} lang */
export function explain(problem, lang) {
  const pair = MESSAGES[problem.code]
  if (!pair) throw new Error(`no message for ${problem.code}`)
  return pair[lang === 'en' ? 1 : 0](problem)
}

/** 플레이 경로를 사람이 따라 할 수 있는 문장으로 바꾼다. */
export function tell(game, route, lang) {
  const ko = lang !== 'en'
  const name = (id) => id.replace(/#\d+$/, '')
  const code = (id) => (id === '' ? game.story.lock : game.items.get(id)).code
  let before = 0
  return route.flatMap(([t, a]) => {
    const wait = t - before >= 20000 ? [ko ? `${seconds(t - before)}초쯤 기다린다` : `Wait about ${seconds(t - before)} seconds`] : []
    before = t
    const line = {
      unlock: () => (a.id === '' ? (ko ? `폰 잠금을 푼다 (${code('')})` : `Unlock the phone (${code('')})`) : ko ? `${name(a.id)} 잠금을 푼다 (${code(a.id)})` : `Unlock ${name(a.id)} (${code(a.id)})`),
      open: () => (ko ? `${name(a.id)} 열기` : `Open ${name(a.id)}`),
      leave: () => (ko ? '대화방에서 나온다' : 'Leave the chat'),
      choose: () => (ko ? `“${a.text}” 고르기` : `Choose "${a.text}"`),
      type: () => (ko ? `${name(a.chat)}에 “${a.text}”라고 쓴다` : `Type "${a.text}" in ${name(a.chat)}`),
      press: () => (ko ? `${name(a.id)}에서 “${game.buttons.get(a.id)[a.i].text}” 누르기` : `Press "${game.buttons.get(a.id)[a.i].text}" in ${name(a.id)}`),
      answer: () => (ko ? '전화를 받는다' : 'Answer the call'),
      decline: () => (ko ? '전화를 받지 않는다' : 'Decline the call'),
      hangup: () => (ko ? '전화를 끊는다' : 'Hang up'),
    }[a.do]()
    return [...wait, line]
  })
}
