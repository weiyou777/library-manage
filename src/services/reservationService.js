/* ============================================================
 * 预约服务 - 图书借完时预约排队
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today } from '../utils/date.js';
import * as notificationService from './notificationService.js';

/** 获取预约记录，支持过滤 */
export function getReservations(filters = {}) {
  let rsv = getItem(KEYS.RESERVATIONS) || [];
  if (filters.userId) rsv = rsv.filter((r) => r.userId === filters.userId);
  if (filters.bookId) rsv = rsv.filter((r) => r.bookId === filters.bookId);
  if (filters.status) rsv = rsv.filter((r) => r.status === filters.status);
  return rsv;
}

/** 获取某用户的预约记录 */
export function getMyReservations(userId) {
  return getReservations({ userId });
}

/**
 * 预约图书
 * 仅当图书无可用复本时允许预约
 */
export function reserveBook(userId, bookId) {
  const rsv = getReservations();
  if (
    rsv.some(
      (r) => r.userId === userId && r.bookId === bookId && r.status === 'waiting'
    )
  ) {
    throw new Error('您已预约该书，请勿重复预约');
  }
  const book = (getItem(KEYS.BOOKS) || []).find((b) => b.id === bookId);
  if (book && book.availableCount > 0) {
    throw new Error('该书尚有可借复本，请直接借阅');
  }
  const waitingCount = rsv.filter(
    (r) => r.bookId === bookId && r.status === 'waiting'
  ).length;
  const reservation = {
    id: genId('rsv'),
    bookId,
    userId,
    queuePosition: waitingCount + 1,
    status: 'waiting',
    reserveDate: today(),
    fulfilledDate: null,
  };
  rsv.push(reservation);
  setItem(KEYS.RESERVATIONS, rsv);
  return reservation;
}

/** 取消预约 */
export function cancelReservation(id) {
  const rsv = getReservations();
  const idx = rsv.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error('预约记录不存在');
  if (rsv[idx].status !== 'waiting')
    throw new Error('该预约已处理，无法取消');
  const bookId = rsv[idx].bookId;
  rsv[idx].status = 'cancelled';
  setItem(KEYS.RESERVATIONS, rsv);
  recalculateQueue(bookId);
  return rsv[idx];
}

/**
 * 履行预约（图书归还时触发）
 * 推送最早的等待中预约为已到馆，并发送到书通知
 */
export function fulfillReservation(bookId) {
  const rsv = getReservations();
  const waiting = rsv
    .filter((r) => r.bookId === bookId && r.status === 'waiting')
    .sort((a, b) => a.queuePosition - b.queuePosition);
  if (waiting.length === 0) return null;

  const first = waiting[0];
  const idx = rsv.findIndex((r) => r.id === first.id);
  rsv[idx].status = 'fulfilled';
  rsv[idx].fulfilledDate = today();
  setItem(KEYS.RESERVATIONS, rsv);
  recalculateQueue(bookId);

  const book = (getItem(KEYS.BOOKS) || []).find((b) => b.id === bookId);
  notificationService.createBookAvailableNotice(
    first.userId,
    book ? book.title : '图书'
  );
  return rsv[idx];
}

/** 重新计算某书排队位置 */
function recalculateQueue(bookId) {
  const rsv = getReservations();
  const waiting = rsv
    .filter((r) => r.bookId === bookId && r.status === 'waiting')
    .sort((a, b) => a.queuePosition - b.queuePosition);
  waiting.forEach((r, i) => {
    const idx = rsv.findIndex((x) => x.id === r.id);
    if (idx !== -1) rsv[idx].queuePosition = i + 1;
  });
  setItem(KEYS.RESERVATIONS, rsv);
}

export default {
  getReservations,
  getMyReservations,
  reserveBook,
  cancelReservation,
  fulfillReservation,
};
