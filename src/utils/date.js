/* ============================================================
 * 日期工具函数
 * 统一使用 'YYYY-MM-DD' 字符串格式
 * ============================================================ */

/**
 * 将 Date 或日期字符串格式化为 'YYYY-MM-DD'
 * @param {Date|string|number} date
 * @returns {string} 'YYYY-MM-DD'
 */
export function formatDate(date) {
  const d = parseDate(date);
  if (!d) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 获取今天的日期字符串
 * @returns {string} 'YYYY-MM-DD'
 */
export function today() {
  return formatDate(new Date());
}

/**
 * 在某日期上增加天数
 * @param {string|Date} date 基础日期
 * @param {number} days 增加天数（可为负）
 * @returns {string} 'YYYY-MM-DD'
 */
export function addDays(date, days) {
  const d = parseDate(date);
  if (!d) return '';
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

/**
 * 计算两个日期相差天数（end - start）
 * @param {string|Date} start
 * @param {string|Date} end
 * @returns {number} 相差天数（正数表示 end 在 start 之后）
 */
export function diffDays(start, end) {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e) return 0;
  const ms = e.getTime() - s.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

/**
 * 判断是否逾期（截止日期早于今天）
 * @param {string|Date} dueDate 截止日期
 * @returns {boolean}
 */
export function isOverdue(dueDate) {
  const due = parseDate(dueDate);
  if (!due) return false;
  const t = parseDate(today());
  // 比较到天级别
  return formatDate(due) < formatDate(t);
}

/**
 * 获取当前 ISO 时间戳（用于记录创建时间等）
 * @returns {string} ISO 字符串
 */
export function nowISO() {
  return new Date().toISOString();
}

/**
 * 解析日期为 Date 对象
 * 支持 'YYYY-MM-DD'、Date、时间戳、ISO 字符串
 * @param {string|Date|number} date
 * @returns {Date|null}
 */
function parseDate(date) {
  if (date instanceof Date) return new Date(date.getTime());
  if (typeof date === 'number') return new Date(date);
  if (typeof date === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      // 'YYYY-MM-DD' 视为本地时间，避免时区偏移
      return new Date(`${date}T00:00:00`);
    }
    const d = new Date(date);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export default {
  formatDate,
  today,
  addDays,
  diffDays,
  isOverdue,
  nowISO,
};
