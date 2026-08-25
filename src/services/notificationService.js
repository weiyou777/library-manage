/* ============================================================
 * 通知服务
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { nowISO } from '../utils/date.js';

/** 获取某用户的通知列表（按创建时间倒序） */
export function getNotifications(userId) {
  return (getItem(KEYS.NOTIFICATIONS) || [])
    .filter((n) => n.userId === userId)
    .sort((a, b) => (a.createDate < b.createDate ? 1 : -1));
}

/** 获取某用户未读通知数 */
export function getUnreadCount(userId) {
  return getNotifications(userId).filter((n) => !n.isRead).length;
}

/** 新增通知（通用） */
export function addNotification(data) {
  const list = getItem(KEYS.NOTIFICATIONS) || [];
  const ntf = {
    id: genId('ntf'),
    userId: data.userId,
    type: data.type || 'other',
    title: data.title,
    content: data.content,
    isRead: false,
    createDate: nowISO(),
    link: data.link || null,
  };
  list.push(ntf);
  setItem(KEYS.NOTIFICATIONS, list);
  return ntf;
}

/** 标记单条通知已读 */
export function markRead(id) {
  const list = getItem(KEYS.NOTIFICATIONS) || [];
  const idx = list.findIndex((n) => n.id === id);
  if (idx === -1) throw new Error('通知不存在');
  list[idx].isRead = true;
  setItem(KEYS.NOTIFICATIONS, list);
  return list[idx];
}

/** 标记某用户全部通知已读 */
export function markAllRead(userId) {
  const list = getItem(KEYS.NOTIFICATIONS) || [];
  list.forEach((n) => {
    if (n.userId === userId) n.isRead = true;
  });
  setItem(KEYS.NOTIFICATIONS, list);
  return true;
}

/** 逾期提醒通知 */
export function createOverdueNotice(userId, bookTitle, days) {
  return addNotification({
    userId,
    type: 'overdue',
    title: '借阅逾期提醒',
    content: `您借阅的《${bookTitle}》已逾期 ${days} 天，请尽快归还。`,
    link: '/student/borrow',
  });
}

/** 座位暂离超时警告通知 */
export function createSeatWarning(userId, seatNo) {
  return addNotification({
    userId,
    type: 'seat-warning',
    title: '座位暂离超时提醒',
    content: `您的座位 ${seatNo} 暂离已超过规定时间，座位将被释放。`,
    link: '/student/study-room',
  });
}

/** 预约图书到馆通知 */
export function createBookAvailableNotice(userId, bookTitle) {
  return addNotification({
    userId,
    type: 'book-available',
    title: '预约图书到馆提醒',
    content: `您预约的《${bookTitle}》已有复本归还，请于 3 日内前来借阅。`,
    link: '/student/reservation',
  });
}

/** 反馈回复通知 */
export function createFeedbackReplyNotice(userId, feedbackTitle) {
  return addNotification({
    userId,
    type: 'feedback-reply',
    title: '反馈回复通知',
    content: `您的反馈"${feedbackTitle}"已收到回复，请查看。`,
    link: '/student/feedback',
  });
}

export default {
  getNotifications,
  getUnreadCount,
  addNotification,
  markRead,
  markAllRead,
  createOverdueNotice,
  createSeatWarning,
  createBookAvailableNotice,
  createFeedbackReplyNotice,
};
