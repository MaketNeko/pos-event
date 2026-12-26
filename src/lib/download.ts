/** ให้เบราว์เซอร์ดาวน์โหลด blob เป็นไฟล์ */
export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // iOS Safari / PWA เริ่มดาวน์โหลดแบบ async — revoke ทันทีจะได้ไฟล์ว่าง
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
