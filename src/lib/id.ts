let seq = 0

/** 클라이언트에서만 쓰는 간단한 고유 id (메시지·초대 항목 등) */
export const nextId = (prefix: string) => `${prefix}-${Date.now()}-${seq++}`
