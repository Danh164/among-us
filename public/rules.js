// Coordinates use the deck painting's native 1672 × 941 grid.
export const stations = [
  { x: 440, y: 265, name: 'Vẽ hải đồ', icon: 'map', puzzle: 'route' },
  { x: 836, y: 265, name: 'Chỉnh đại bác', icon: 'target', puzzle: 'dial' },
  { x: 1262, y: 265, name: 'Thu dây neo', icon: 'anchor', puzzle: 'pairs' },
  { x: 415, y: 626, name: 'Chọn nguyên liệu', icon: 'fish', puzzle: 'pairs' },
  { x: 825, y: 626, name: 'Đếm vàng', icon: 'coin', puzzle: 'route' },
  { x: 1244, y: 626, name: 'Sửa thùng hàng', icon: 'box', puzzle: 'dial' }
]
export const center = {x:822, y:429}
export const MAX = 10
export const MIN = 4
export const TASKS = 3
export const SPEED = 170
export const REACH = 105
export const KILL = 87
export const REPORT = 138
export const SIGHT = 356
export const FOG = 138
export const dist = (p, q) => Math.hypot(p.x-q.x, p.y-q.y)
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const nearest = (p, list, radius) => list.filter(q=>dist(p,q)<=radius).sort((a,b)=>dist(p,a)-dist(p,b))[0]
export function walk(p, dx, dy, amount) {
  const len = Math.hypot(dx, dy)
  if (!len) return
  const delta = Math.min(amount, len)
  const x = clamp(p.x + dx / len * delta, 174, 1492)
  // A narrow lip around each bulkhead. Players can slide along the wall.
  const top = x < 296 || (x > 590 && x < 743) || (x > 935 && x < 1073) || x > 1338 ? 302 : 259
  const bottom = x < 283 || (x > 596 && x < 735) || (x > 928 && x < 1062) || x > 1380 ? 590 : 640
  p.x = x
  p.y = clamp(p.y + dy / len * delta, top, bottom)
}
export function nearPlace(p) {
  return [...stations,center].sort((a,b)=>dist(p,a)-dist(p,b))[0].name || 'giữa tàu'
}
