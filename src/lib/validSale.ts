import type { Sale } from '../types'

const isStr = (v: unknown): v is string => typeof v === 'string'
const optStr = (v: unknown) => v === undefined || isStr(v)
const isAmount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0

/**
 * ตรวจบิลที่รับมาจากคลาวด์ก่อนเอาเข้าเครื่อง — security rules ไล่ดูรายการในบิลไม่ได้
 * ถ้าหลุดเข้ามา จำนวนติดลบจะเพิ่มสต็อก และชนิดข้อมูลผิดจะทำให้หน้าประวัติพัง
 */
export function isValidSale(v: unknown): v is Sale {
  if (typeof v !== 'object' || v === null) return false
  const s = v as Record<string, unknown>
  return (
    isStr(s.id) && s.id !== '' && isStr(s.eventId) && isStr(s.eventName) &&
    isAmount(s.subtotal) && isAmount(s.setDiscount) && isAmount(s.discount) && isAmount(s.total) &&
    (s.method === 'cash' || s.method === 'promptpay') &&
    isAmount(s.createdAt) &&
    Array.isArray(s.items) && s.items.length > 0 &&
    s.items.every((i) =>
      typeof i === 'object' && i !== null &&
      (i.kind === 'product' || i.kind === 'set') &&
      isStr(i.refId) && i.refId !== '' && isStr(i.name) &&
      isAmount(i.price) && Number.isInteger(i.qty) && i.qty > 0 &&
      optStr(i.ownerId) && optStr(i.ownerName) && optStr(i.note) &&
      (i.origPrice === undefined || isAmount(i.origPrice)),
    )
  )
}
