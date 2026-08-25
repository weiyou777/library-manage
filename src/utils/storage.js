/* ============================================================
 * localStorage 封装工具
 * 统一命名空间前缀 lms_，自动 JSON 序列化/反序列化
 * ============================================================ */

const NAMESPACE = 'lms_';

/**
 * 拼接带命名空间的完整 key
 * @param {string} key 逻辑 key（如 'users'）
 * @returns {string} 完整 key（如 'lms_users'）
 */
function buildKey(key) {
  return `${NAMESPACE}${key}`;
}

/**
 * 读取数据并自动反序列化
 * @param {string} key 逻辑 key
 * @returns {*} 解析后的数据，不存在或异常时返回 null
 */
export function getItem(key) {
  try {
    const raw = localStorage.getItem(buildKey(key));
    if (raw === null || raw === undefined) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`[storage] 读取失败: ${key}`, err);
    return null;
  }
}

/**
 * 写入数据并自动序列化
 * @param {string} key 逻辑 key
 * @param {*} value 任意可序列化数据
 */
export function setItem(key, value) {
  try {
    localStorage.setItem(buildKey(key), JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`[storage] 写入失败: ${key}`, err);
    return false;
  }
}

/**
 * 移除指定 key
 * @param {string} key 逻辑 key
 */
export function removeItem(key) {
  try {
    localStorage.removeItem(buildKey(key));
    return true;
  } catch (err) {
    console.error(`[storage] 删除失败: ${key}`, err);
    return false;
  }
}

/**
 * 当 key 不存在或为空时，写入默认值
 * @param {string} key 逻辑 key
 * @param {*} defaultValue 默认值
 * @returns {*} 最终存储的值（已有则返回已有值）
 */
export function initIfEmpty(key, defaultValue) {
  const current = getItem(key);
  if (current === null || current === undefined) {
    setItem(key, defaultValue);
    return defaultValue;
  }
  return current;
}

export default {
  getItem,
  setItem,
  removeItem,
  initIfEmpty,
};
