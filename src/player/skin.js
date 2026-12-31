import { appOf } from './bits.js'

/** 앱에 따로 입힌 테마의 클래스. 없으면 빈 글자라서 폰의 테마가 그대로 이어진다. */
export const skin = (app, id) => {
  const n = app.skins.indexOf(app.game.items.get(appOf(id))?.theme)
  return n < 0 ? '' : `skin skin-${n + 1} themed`
}
/** 테마를 입은 앱 위에 겹쳐 뜨는 것. 자기 테마가 없으면 폰의 테마로 되돌린다. */
export const over = (app, id) => (id && skin(app, id)) || (app.skins.length ? 'skin skin-0' : '')
