/* ============================================================
 * 罚款服务
 * 罚款规则：逾期 0.5 元/天
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today } from '../utils/date.js';

/** 每天逾期罚款金额 */
export const FINE_PER_DAY = 0.5;

/** 获取罚款记录，支持过滤 */
export function getFines(filters = {}) {
  let fines = getItem(KEYS.FINES) || [];
  if (filters.userId) fines = fines.filter((f) => f.userId === filters.userId);
  if (filters.status) fines = fines.filter((f) => f.status === filters.status);
  if (filters.borrowRecordId)
    fines = fines.filter((f) => f.borrowRecordId === filters.borrowRecordId);
  return fines;
}

/** 获取某用户的罚款记录 */
export function getMyFines(userId) {
  return getFines({ userId });
}

/** 获取所有未支付罚款 */
export function getUnpaidFines() {
  return getFines({ status: 'unpaid' });
}

/**
 * 创建罚款记录（供 borrowService 归还时调用）
 * @param {object} data { borrowRecordId, userId, amount, days }
 */
export function createFine(data) {
  const fines = getItem(KEYS.FINES) || [];
  const fine = {
    id: genId('fine'),
    borrowRecordId: data.borrowRecordId,
    userId: data.userId,
    amount: Number(data.amount),
    days: Number(data.days),
    status: 'unpaid',
    createDate: today(),
    paidDate: null,
  };
  fines.push(fine);
  setItem(KEYS.FINES, fines);
  return fine;
}

/** 支付罚款（标记为已支付） */
export function payFine(id) {
  return markPaid(id);
}

/** 标记罚款为已支付 */
export function markPaid(id) {
  const fines = getItem(KEYS.FINES) || [];
  const idx = fines.findIndex((f) => f.id === id);
  if (idx === -1) throw new Error('罚款记录不存在');
  if (fines[idx].status === 'paid') throw new Error('该罚款已支付');
  fines[idx].status = 'paid';
  fines[idx].paidDate = today();
  setItem(KEYS.FINES, fines);
  return fines[idx];
}

export default {
  FINE_PER_DAY,
  getFines,
  getMyFines,
  getUnpaidFines,
  createFine,
  payFine,
  markPaid,
};
