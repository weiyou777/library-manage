/* ============================================================
 * 数据库初始化 - 检查 localStorage 初始化标志，写入种子数据
 * 对外暴露各数据的存储 key 常量
 * ============================================================
 * 版本号机制：当种子数据结构升级或字段调整时，提升 DB_VERSION
 * 旧版本 localStorage 会被检测到并强制重新初始化，
 * 避免历史脏数据（key 错位、字段缺失）导致页面渲染崩溃。
 * ============================================================ */

import { getItem, setItem, removeItem, initIfEmpty } from '../utils/storage.js';
import seedData from '../data/seed/seedData.js';

/** 当前种子数据版本（结构有破坏性变更时递增） */
export const DB_VERSION = 2;

/** 各数据在 localStorage 中的逻辑 key（实际存储会加 lms_ 前缀） */
export const KEYS = {
  USERS: 'users',
  MEMBER_LEVELS: 'memberLevels',
  CATEGORIES: 'categories',
  BOOKS: 'books',
  BORROW_RECORDS: 'borrowRecords',
  FINES: 'fines',
  RESERVATIONS: 'reservations',
  STUDY_ROOMS: 'studyRooms',
  SEATS: 'seats',
  SEAT_RESERVATIONS: 'seatReservations',
  PURCHASES: 'purchases',
  FEEDBACKS: 'feedbacks',
  NOTIFICATIONS: 'notifications',
  CURRENT_USER: 'currentUser',
  INIT_FLAG: 'initialized',
  DB_VERSION: 'dbVersion',
  AWAY_TIMEOUT: 'awayTimeout',
};

/** 写入全部种子数据 */
function writeSeedData() {
  setItem(KEYS.USERS, seedData.users);
  setItem(KEYS.MEMBER_LEVELS, seedData.memberLevels);
  setItem(KEYS.CATEGORIES, seedData.categories);
  setItem(KEYS.BOOKS, seedData.books);
  setItem(KEYS.BORROW_RECORDS, seedData.borrowRecords);
  setItem(KEYS.FINES, seedData.fines);
  setItem(KEYS.RESERVATIONS, seedData.reservations);
  setItem(KEYS.STUDY_ROOMS, seedData.studyRooms);
  setItem(KEYS.SEATS, seedData.seats);
  setItem(KEYS.SEAT_RESERVATIONS, seedData.seatReservations);
  setItem(KEYS.PURCHASES, seedData.purchases);
  setItem(KEYS.FEEDBACKS, seedData.feedbacks);
  setItem(KEYS.NOTIFICATIONS, seedData.notifications);
  setItem(KEYS.CURRENT_USER, null);
  // 暂离超时阈值（分钟），默认 30 分钟
  initIfEmpty(KEYS.AWAY_TIMEOUT, 30);
}

/** 清空所有业务数据（保留当前登录态） */
function clearBusinessData() {
  Object.values(KEYS).forEach((k) => {
    if (k === KEYS.CURRENT_USER || k === KEYS.DB_VERSION) return;
    removeItem(k);
  });
}

/**
 * 初始化本地数据库
 * - 首次运行：写入种子数据
 * - 版本升级：清空旧数据并重新写入种子数据（保留登录态）
 * - 版本一致：不做任何操作
 * @returns {boolean} 是否执行了初始化写入
 */
export function initDB() {
  const initialized = getItem(KEYS.INIT_FLAG);
  const storedVersion = getItem(KEYS.DB_VERSION);

  // 首次运行
  if (!initialized) {
    writeSeedData();
    setItem(KEYS.INIT_FLAG, true);
    setItem(KEYS.DB_VERSION, DB_VERSION);
    return true;
  }

  // 版本升级 → 强制重新初始化（保留登录态）
  if (storedVersion !== DB_VERSION) {
    clearBusinessData();
    writeSeedData();
    setItem(KEYS.INIT_FLAG, true);
    setItem(KEYS.DB_VERSION, DB_VERSION);
    return true;
  }

  return false;
}

export default { initDB, KEYS, DB_VERSION };
