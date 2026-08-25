/* ============================================================
 * 反馈服务
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today } from '../utils/date.js';
import * as notificationService from './notificationService.js';

/** 获取反馈列表，支持过滤 */
export function getFeedbacks(filters = {}) {
  let list = getItem(KEYS.FEEDBACKS) || [];
  if (filters.userId) list = list.filter((f) => f.userId === filters.userId);
  if (filters.status) list = list.filter((f) => f.status === filters.status);
  if (filters.type) list = list.filter((f) => f.type === filters.type);
  return list;
}

/** 新增反馈 */
export function addFeedback(userId, data) {
  const list = getFeedbacks();
  const fb = {
    id: genId('fb'),
    userId,
    type: data.type || 'other',
    title: data.title,
    content: data.content,
    status: 'pending',
    submitDate: today(),
    adminReply: null,
    replyDate: null,
  };
  list.push(fb);
  setItem(KEYS.FEEDBACKS, list);
  return fb;
}

/** 管理员回复反馈（同时标记为已解决并发送通知） */
export function replyFeedback(id, reply) {
  const list = getFeedbacks();
  const idx = list.findIndex((f) => f.id === id);
  if (idx === -1) throw new Error('反馈不存在');
  list[idx].adminReply = reply;
  list[idx].replyDate = today();
  list[idx].status = 'resolved';
  setItem(KEYS.FEEDBACKS, list);
  notificationService.createFeedbackReplyNotice(list[idx].userId, list[idx].title);
  return list[idx];
}

/** 更新反馈状态 */
export function updateFeedbackStatus(id, status) {
  const list = getFeedbacks();
  const idx = list.findIndex((f) => f.id === id);
  if (idx === -1) throw new Error('反馈不存在');
  list[idx].status = status;
  setItem(KEYS.FEEDBACKS, list);
  return list[idx];
}

export default { getFeedbacks, addFeedback, replyFeedback, updateFeedbackStatus };
