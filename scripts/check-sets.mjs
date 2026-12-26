// รัน: node scripts/check-sets.mjs — เช็คว่าโปรมิกซ์คิดส่วนลดถูก (Node 22.18+)
import assert from 'node:assert/strict'
import { computeMix } from '../src/lib/sets.ts'

const P = [['tea', 50], ['cake', 80], ['cookie', 30]].map(([id, price]) => ({ id, price }))
const mix = (id, price, n, ...productIds) => ({ id, type: 'mix', price, n, productIds })
const off = (sets, cart) => computeMix(sets, cart, P).discount
const A = mix('A', 100, 3, 'tea', 'cake')
const B = mix('B', 90, 3, 'tea', 'cookie')

assert.equal(off([A], { tea: 2 }), 0) // ไม่ครบชุด
assert.equal(off([A], { tea: 3 }), 50)
assert.equal(off([A], { tea: 7 }), 100) // 2 ชุด เหลือ 1
assert.equal(off([A], { tea: 2, cake: 2 }), 110) // ชิ้นแพงเข้าชุดก่อน
assert.equal(off([mix('X', 999, 3, 'tea')], { tea: 3 }), 0) // โปรแพงกว่าราคาปกติ
assert.equal(off([A, B], { tea: 3 }), 60) // ใช้ได้โปรเดียว เลือกอันที่ลดมากกว่า
assert.equal(off([B, A], { tea: 3 }), 60) // ลำดับโปรไม่มีผล
assert.equal(off([A, B], { tea: 6 }), 120)
assert.equal(off([A, B], { cake: 3, tea: 2, cookie: 1 }), 180) // สองโปร คนละชิ้นกัน
assert.equal(computeMix([A, B], { tea: 6 }, P).perSet.reduce((a, r) => a + r.bundles, 0), 2)
assert.equal(off([], { tea: 3 }), 0)

// สุ่ม: ไม่แย่กว่าใช้โปรเดียว และไม่ลดเกินราคาสินค้า
for (let i = 0; i < 3000; i++) {
  const r = (n) => Math.floor(Math.random() * n)
  const cart = { tea: r(7), cake: r(7), cookie: r(7) }
  const sets = [0, 1, 2].map((k) => mix('s' + k, r(200), 2 + r(3), ...['tea', 'cake', 'cookie'].filter(() => r(2))))
  const d = off(sets, cart)
  for (const s of sets) assert.ok(d >= off([s], cart), JSON.stringify({ cart, sets }))
  assert.ok(d <= P.reduce((a, p) => a + p.price * cart[p.id], 0))
}
console.log('check-sets: ok')
