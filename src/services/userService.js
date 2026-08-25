/* ============================================================
 * 用户服务 - 管理员 / 学生 管理
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today } from '../utils/date.js';

/** 获取用户列表，可按角色过滤 */
export function getUsers(role) {
  const users = getItem(KEYS.USERS) || [];
  return role ? users.filter((u) => u.role === role) : users;
}

/** 根据 id 获取用户 */
export function getUserById(id) {
  return (getItem(KEYS.USERS) || []).find((u) => u.id === id) || null;
}

/** 新增用户 */
export function addUser(data) {
  const users = getUsers();
  if (users.some((u) => u.username === data.username)) {
    throw new Error('用户名已存在');
  }
  const role = data.role || 'student';
  const user = {
    id: genId('user'),
    username: data.username,
    password: data.password || '123456',
    name: data.name,
    role,
    status: 'active',
    phone: data.phone || '',
    email: data.email || '',
    registerDate: today(),
  };
  if (role === 'student') {
    user.studentNo = data.studentNo || '';
    user.college = data.college || '';
    user.memberLevel = data.memberLevel || 'bronze';
  }
  users.push(user);
  setItem(KEYS.USERS, users);
  return user;
}

/** 更新用户 */
export function updateUser(id, patch) {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error('用户不存在');
  if (
    patch.username &&
    users.some((u) => u.username === patch.username && u.id !== id)
  ) {
    throw new Error('用户名已存在');
  }
  users[idx] = { ...users[idx], ...patch, id };
  setItem(KEYS.USERS, users);
  return users[idx];
}

/** 删除用户（校验管理员不可删、有未还图书不可删） */
export function deleteUser(id) {
  const users = getUsers();
  const user = users.find((u) => u.id === id);
  if (!user) throw new Error('用户不存在');
  if (user.role === 'admin') throw new Error('不可删除管理员账号');
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  if (records.some((r) => r.userId === id && r.status === 'borrowing')) {
    throw new Error('该用户仍有未归还图书，无法删除');
  }
  setItem(KEYS.USERS, users.filter((u) => u.id !== id));
  return true;
}

/** 切换用户启用 / 禁用状态 */
export function toggleUserStatus(id) {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error('用户不存在');
  users[idx].status = users[idx].status === 'active' ? 'inactive' : 'active';
  setItem(KEYS.USERS, users);
  return users[idx];
}

/** 修改会员等级 */
export function updateMemberLevel(userId, level) {
  const levels = getMemberLevels();
  if (!levels[level]) throw new Error('无效的会员等级');
  return updateUser(userId, { memberLevel: level });
}

/** 获取会员等级配置表 */
export function getMemberLevels() {
  return getItem(KEYS.MEMBER_LEVELS) || {};
}

/** 获取指定等级的配置 */
export function getMemberLevelConfig(level) {
  const levels = getMemberLevels();
  return levels[level] || null;
}

export default {
  getUsers,
  getUserById,
  addUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  updateMemberLevel,
  getMemberLevels,
  getMemberLevelConfig,
};
