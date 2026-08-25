/* ============================================================
 * ID 生成工具
 * 格式：{prefix}_{时间戳}_{随机串}
 * ============================================================ */

/**
 * 生成带前缀的唯一 ID
 * @param {string} prefix 前缀，如 'book'、'user'
 * @returns {string} 如 'book_1717000000000_x3k2'
 */
export function genId(prefix = 'id') {
  const timestamp = Date.now();
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${timestamp}_${random}`;
}

export default { genId };
