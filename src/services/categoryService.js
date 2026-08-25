/* ============================================================
 * 图书分类服务
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';

/** 获取全部分类（扁平结构） */
export function getCategories() {
  return getItem(KEYS.CATEGORIES) || [];
}

/** 获取分类树：一级分类挂载其二级子分类 */
export function getCategoryTree() {
  const cats = getCategories();
  const roots = cats.filter((c) => c.level === 1 && !c.parentId);
  return roots.map((root) => ({
    ...root,
    children: cats.filter((c) => c.parentId === root.id),
  }));
}

/** 新增分类 */
export function addCategory(data) {
  const cats = getCategories();
  const parentId = data.parentId || null;
  if (cats.some((c) => c.name === data.name && (c.parentId || null) === (parentId || null))) {
    throw new Error('该分类名称已存在');
  }
  const category = {
    id: genId('cat'),
    name: data.name,
    parentId,
    level: parentId ? 2 : 1,
  };
  cats.push(category);
  setItem(KEYS.CATEGORIES, cats);
  return category;
}

/** 更新分类 */
export function updateCategory(id, patch) {
  const cats = getCategories();
  const idx = cats.findIndex((c) => c.id === id);
  if (idx === -1) throw new Error('分类不存在');
  cats[idx] = { ...cats[idx], ...patch, id };
  setItem(KEYS.CATEGORIES, cats);
  return cats[idx];
}

/** 删除分类（校验子分类与图书占用） */
export function deleteCategory(id) {
  const cats = getCategories();
  const cat = cats.find((c) => c.id === id);
  if (!cat) throw new Error('分类不存在');
  if (cats.some((c) => c.parentId === id)) {
    throw new Error('请先删除该分类下的子分类');
  }
  const books = getItem(KEYS.BOOKS) || [];
  if (books.some((b) => b.categoryId === id)) {
    throw new Error('该分类下仍有图书，无法删除');
  }
  setItem(KEYS.CATEGORIES, cats.filter((c) => c.id !== id));
  return true;
}

export default {
  getCategories,
  getCategoryTree,
  addCategory,
  updateCategory,
  deleteCategory,
};
