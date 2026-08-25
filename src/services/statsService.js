/* ============================================================
 * 统计服务 - 仪表盘 / 趋势 / 排行 / 库存分析
 * ============================================================ */

import { getItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { today, addDays } from '../utils/date.js';

const LOW_BORROW_THRESHOLD = 5;

/** 仪表盘汇总统计 */
export function getDashboardStats() {
  const books = getItem(KEYS.BOOKS) || [];
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  const seats = getItem(KEYS.SEATS) || [];
  const t = today();

  const totalBookKinds = books.length;
  const totalBookCopies = books.reduce((sum, b) => sum + (Number(b?.totalCount) || 0), 0);
  const availableCopies = books.reduce((sum, b) => sum + (Number(b?.availableCount) || 0), 0);
  const borrowingCount = records.filter((r) => r && r.status === 'borrowing').length;
  const overdueCount = records.filter(
    (r) => r && r.status === 'borrowing' && r.overdue
  ).length;
  const todayBorrow = records.filter((r) => r && r.borrowDate === t).length;
  const todayReturn = records.filter((r) => r && r.returnDate === t).length;

  const seatTotal = seats.length;
  const seatOccupied = seats.filter((s) =>
    s && ['in-use', 'away', 'reserved'].includes(s.status)
  ).length;
  const seatUsageRate = seatTotal === 0 ? 0 : Math.round((seatOccupied / seatTotal) * 100);

  return {
    totalBookKinds,
    totalBookCopies,
    availableCopies,
    borrowingCount,
    overdueCount,
    todayBorrow,
    todayReturn,
    seatTotal,
    seatOccupied,
    seatUsageRate,
  };
}

/** 近 N 天借还趋势 */
export function getBorrowTrend(days = 7) {
  const records = (getItem(KEYS.BORROW_RECORDS) || []).filter(Boolean);
  const t = today();
  const trend = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(t, -i);
    trend.push({
      date,
      borrow: records.filter((r) => r.borrowDate === date).length,
      return: records.filter((r) => r.returnDate === date).length,
    });
  }
  return trend;
}

/** 热门图书（按借阅次数） */
export function getPopularBooks(limit = 10) {
  const books = (getItem(KEYS.BOOKS) || []).filter(Boolean);
  return [...books]
    .sort((a, b) => (Number(b?.borrowCount) || 0) - (Number(a?.borrowCount) || 0))
    .slice(0, limit)
    .map((b) => ({
      id: b.id,
      title: b.title || '未知书名',
      author: b.author || '未知作者',
      borrowCount: Number(b.borrowCount) || 0,
    }));
}

/** 活跃读者（按借阅次数） */
export function getActiveReaders(limit = 10) {
  const records = (getItem(KEYS.BORROW_RECORDS) || []).filter(Boolean);
  const users = (getItem(KEYS.USERS) || []).filter(Boolean);
  const countMap = {};
  records.forEach((r) => {
    if (!r.userId) return;
    countMap[r.userId] = (countMap[r.userId] || 0) + 1;
  });
  return Object.entries(countMap)
    .map(([userId, count]) => {
      const u = users.find((x) => x.id === userId);
      return {
        userId,
        name: u ? u.name : '未知',
        studentNo: u ? u.studentNo || '' : '',
        college: u ? u.college || '' : '',
        borrowCount: count,
      };
    })
    .sort((a, b) => b.borrowCount - a.borrowCount)
    .slice(0, limit);
}

/** 库存分析：分类分布 / 零库存预警 / 低借阅清单 */
export function getInventoryAnalysis() {
  const books = (getItem(KEYS.BOOKS) || []).filter(Boolean);
  const categories = (getItem(KEYS.CATEGORIES) || []).filter(Boolean);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  // 分类分布（按二级分类）
  const categoryDistribution = categories
    .filter((c) => c.level === 2)
    .map((c) => {
      const list = books.filter((b) => b.categoryId === c.id);
      const parent = c.parentId ? catMap.get(c.parentId) : null;
      return {
        categoryId: c.id,
        name: c.name,
        parentName: parent ? parent.name : '',
        bookCount: list.length,
        totalCount: list.reduce((sum, b) => sum + (Number(b?.totalCount) || 0), 0),
      };
    })
    .filter((item) => item.bookCount > 0);

  // 零库存预警
  const zeroStock = books
    .filter((b) => Number(b.availableCount) === 0)
    .map((b) => ({
      id: b.id,
      title: b.title || '未知',
      author: b.author || '未知',
      totalCount: Number(b.totalCount) || 0,
      borrowCount: Number(b.borrowCount) || 0,
    }));

  // 低借阅清单
  const lowBorrow = books
    .filter((b) => (Number(b.borrowCount) || 0) < LOW_BORROW_THRESHOLD)
    .sort((a, b) => (Number(a.borrowCount) || 0) - (Number(b.borrowCount) || 0))
    .map((b) => ({
      id: b.id,
      title: b.title || '未知',
      author: b.author || '未知',
      borrowCount: Number(b.borrowCount) || 0,
      availableCount: Number(b.availableCount) || 0,
    }));

  return { categoryDistribution, zeroStock, lowBorrow };
}

export default {
  getDashboardStats,
  getBorrowTrend,
  getPopularBooks,
  getActiveReaders,
  getInventoryAnalysis,
};
