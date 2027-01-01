import { appIcon, ground, p } from '../../icons.js'

// 왼쪽 획 끝만 꼬리처럼 말린다.
const draw = () => [ground('#171719', '#030303'),
  p('M10 10H23L50 50H37Z M16 13L39 47H44L21 13Z', { fill: '#fff', 'fill-rule': 'evenodd' }),
  p('M44 10H50L19 46Q14 53 6 52L7 47Q12 47 15 42Z', { fill: '#fff' })]

export const icon = () => appIcon(draw(), 'tweets')
