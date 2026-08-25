/* ============================================================
 * 借阅服务 - 借书 / 还书 / 续借 / 逾期检查
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today, addDays, diffDays } from '../utils/date.js';
import * as userService from './userService.js';
import * as bookService from './bookService.js';
import * as fineService from './fineService.js';
import * as reservationService from './reservationService.js';

const DEFAULT_LEVEL = 'bronze';

function getLevelConfig(user) {
  return (
    userService.getMemberLevelConfig(user.memberLevel) ||
    userService.getMemberLevelConfig(DEFAULT_LEVEL)
  );
}

/**
 * 借书
 * 校验：用户存在且启用、图书有库存、未超借阅上限、无未支付罚款
 */
export function borrowBook(userId, bookId) {
  const user = userService.getUserById(userId);
  if (!user) throw new Error('用户不存在');
  if (user.status !== 'active') throw new Error('账号已被禁用');

  const book = bookService.getBookById(bookId);
  if (!book) throw new Error('图书不存在');
  if (book.availableCount <= 0) {
    throw new Error('图书已无可借复本，请预约');
  }

  const config = getLevelConfig(user);
  const myBorrowing = getMyBorrowing(userId);
  if (myBorrowing.length >= config.maxBorrow) {
    throw new Error(`已达借阅上限（${config.maxBorrow} 册）`);
  }

  const unpaid = fineService.getUnpaidFines().filter((f) => f.userId === userId);
  if (unpaid.length > 0) {
    throw new Error('您有未支付的罚款，请先缴清');
  }

  const record = {
    id: genId('br'),
    bookId,
    userId,
    borrowDate: today(),
    dueDate: addDays(today(), config.borrowDays),
    returnDate: null,
    status: 'borrowing',
    overdue: false,
    renewCount: 0,
    overdueCleared: false,
  };
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  records.push(record);
  setItem(KEYS.BORROW_RECORDS, records);

  bookService.updateBook(bookId, {
    availableCount: book.availableCount - 1,
    borrowCount: book.borrowCount + 1,
  });

  return record;
}

/**
 * 还书
 * 计算逾期罚款、归还复本、触发预约履行
 * @returns {{ record: object, fine: object|null }}
 */
export function returnBook(recordId) {
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  const idx = records.findIndex((r) => r.id === recordId);
  if (idx === -1) throw new Error('借阅记录不存在');
  const record = records[idx];
  if (record.status !== 'borrowing') throw new Error('该记录已归还');

  const returnDate = today();
  const overdueDays = Math.max(0, diffDays(record.dueDate, returnDate));

  let fine = null;
  if (overdueDays > 0) {
    fine = fineService.createFine({
      borrowRecordId: record.id,
      userId: record.userId,
      amount: Number((overdueDays * fineService.FINE_PER_DAY).toFixed(2)),
      days: overdueDays,
    });
  }

  records[idx].returnDate = returnDate;
  records[idx].status = 'returned';
  records[idx].overdue = overdueDays > 0;
  records[idx].overdueCleared = overdueDays === 0;
  setItem(KEYS.BORROW_RECORDS, records);

  const book = bookService.getBookById(record.bookId);
  if (book) {
    bookService.updateBook(record.bookId, {
      availableCount: book.availableCount + 1,
    });
  }

  // 归还后触发预约排队履行
  reservationService.fulfillReservation(record.bookId);

  return { record: records[idx], fine };
}

/** 获取借阅记录，支持过滤 */
export function getBorrowRecords(filters = {}) {
  let records = getItem(KEYS.BORROW_RECORDS) || [];
  if (filters.userId) records = records.filter((r) => r.userId === filters.userId);
  if (filters.bookId) records = records.filter((r) => r.bookId === filters.bookId);
  if (filters.status) records = records.filter((r) => r.status === filters.status);
  if (filters.overdue) records = records.filter((r) => r.overdue);
  return records;
}

/** 获取某用户当前在借记录 */
export function getMyBorrowing(userId) {
  return getBorrowRecords({ userId, status: 'borrowing' });
}

/**
 * 续借
 * 校验：未归还、未逾期、未超续借次数上限
 */
export function renewBook(recordId) {
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  const idx = records.findIndex((r) => r.id === recordId);
  if (idx === -1) throw new Error('借阅记录不存在');
  const record = records[idx];
  if (record.status !== 'borrowing') throw new Error('该记录已归还，无法续借');
  if (record.overdue) throw new Error('已逾期，无法续借');

  const user = userService.getUserById(record.userId);
  const config = getLevelConfig(user);
  if (record.renewCount >= config.renewalLimit) {
    throw new Error(`已达续借次数上限（${config.renewalLimit} 次）`);
  }

  records[idx].dueDate = addDays(record.dueDate, config.borrowDays);
  records[idx].renewCount += 1;
  setItem(KEYS.BORROW_RECORDS, records);
  return records[idx];
}

/**
 * 扫描并标记逾期记录
 * @returns {object[]} 当前逾期的在借记录
 */
export function checkOverdue() {
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  const t = today();
  let changed = false;
  records.forEach((r) => {
    if (r.status === 'borrowing') {
      const isOd = r.dueDate < t;
      if (r.overdue !== isOd) {
        r.overdue = isOd;
        changed = true;
      }
    }
  });
  if (changed) setItem(KEYS.BORROW_RECORDS, records);
  return records.filter((r) => r.status === 'borrowing' && r.overdue);
}

/** 获取所有逾期未还记录 */
export function getOverdueRecords() {
  return (getItem(KEYS.BORROW_RECORDS) || []).filter(
    (r) => r.status === 'borrowing' && r.overdue
  );
}

/**
 * 消除逾期警告
 * 标记指定借阅记录的逾期警告为已消除，并记录消除原因与日期
 * 注意：仅消除警告标记，图书仍需归还，逾期天数与罚款记录保留
 * @param {string} recordId 借阅记录 id
 * @param {string} reason 消除原因
 * @returns {object} 更新后的借阅记录
 */
export function clearOverdueWarning(recordId, reason) {
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  const idx = records.findIndex((r) => r.id === recordId);
  if (idx === -1) throw new Error('借阅记录不存在');
  if (records[idx].status !== 'borrowing') {
    throw new Error('该记录已归还，无需消除警告');
  }
  records[idx].overdueCleared = true;
  records[idx].overdueClearedReason = reason || '';
  records[idx].overdueClearedDate = today();
  setItem(KEYS.BORROW_RECORDS, records);
  return records[idx];
}

export default {
  borrowBook,
  returnBook,
  getBorrowRecords,
  getMyBorrowing,
  renewBook,
  checkOverdue,
  getOverdueRecords,
  clearOverdueWarning,
};
