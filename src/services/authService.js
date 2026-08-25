/* ============================================================
 * 认证服务 - 登录 / 当前用户 / 登出
 * ============================================================ */

import { getItem, setItem, removeItem } from '../utils/storage.js';
import { KEYS } from './db.js';

/**
 * 登录校验
 * @param {string} username
 * @param {string} password
 * @returns {object} 登录成功返回用户信息（不含密码）
 * 账号不存在或密码错误返回 null；账号被禁用抛 Error
 */
export function login(username, password) {
  const users = getItem(KEYS.USERS) || [];
  const user = users.find(
    (u) => u.username === username && u.password === password
  );
  if (!user) return null;
  if (user.status === 'inactive') {
    throw new Error('账号已被禁用，请联系管理员');
  }
  // 不把密码存入当前用户会话
  const { password: _pwd, ...safeUser } = user;
  setItem(KEYS.CURRENT_USER, safeUser);
  return safeUser;
}

/** 获取当前登录用户（不含密码） */
export function getCurrentUser() {
  return getItem(KEYS.CURRENT_USER);
}

/** 设置当前登录用户 */
export function setCurrentUser(user) {
  setItem(KEYS.CURRENT_USER, user);
}

/** 登出，清除当前用户会话 */
export function logout() {
  removeItem(KEYS.CURRENT_USER);
}

export default { login, getCurrentUser, setCurrentUser, logout };
