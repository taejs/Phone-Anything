// 화면을 데이터로 적고, 바뀐 곳만 고친다. 글은 언제나 텍스트 노드로 들어간다.

/** @typedef {{tag: string, props: Record<string, any>, kids: (Node_ | string)[]}} Node_ */

/** @param {string} tag @param {Record<string, any> | null} [props] @param {...any} kids @returns {Node_} */
export function h(tag, props, ...kids) {
  return { tag, props: props ?? {}, kids: kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false && k !== '').map((k) => (typeof k === 'number' ? String(k) : k)) }
}

const SVG = 'http://www.w3.org/2000/svg'

function setProps(el, old, next) {
  for (const key in { ...old, ...next }) {
    if (key === 'key' || old[key] === next[key]) continue
    const value = next[key]
    if (value === undefined || value === null || value === false) el.removeAttribute(key)
    else el.setAttribute(key, value === true ? '' : value)
  }
}

function create(node, svg) {
  if (typeof node === 'string') return document.createTextNode(node)
  const inSvg = svg || node.tag === 'svg'
  const el = inSvg ? document.createElementNS(SVG, node.tag) : document.createElement(node.tag)
  setProps(el, {}, node.props)
  patch(el, [], node.kids, inSvg)
  return el
}

const same = (a, b) => (typeof a === 'string' || typeof b === 'string' ? typeof a === typeof b : a.tag === b.tag && a.props.key === b.props.key)

/** 앞에서부터 종류와 key가 같은 것끼리 짝을 맞춘다. 짝이 없으면 만들고, 남으면 지운다. */
function patch(parent, old, next, svg) {
  const left = old.map((node, i) => ({ node, el: parent.childNodes[i] }))
  next.forEach((node, i) => {
    const at = left.findIndex((item) => same(item.node, node))
    let el
    if (at < 0) el = create(node, svg)
    else {
      const [match] = left.splice(at, 1)
      el = match.el
      if (typeof node === 'string') {
        if (match.node !== node) el.data = node
      } else {
        setProps(el, match.node.props, node.props)
        patch(el, match.node.kids, node.kids, svg || node.tag === 'svg')
      }
    }
    if (parent.childNodes[i] !== el) parent.insertBefore(el, parent.childNodes[i] ?? null)
  })
  left.forEach((item) => item.el.remove())
}

/** @param {any} root @param {Node_[]} next */
export function render(root, next) {
  patch(root, root.phoneAnything ?? [], next, false)
  root.phoneAnything = next
}
