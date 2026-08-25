/* ============================================================
 * 图书服务
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today } from '../utils/date.js';

const DEFAULT_COVER = 'linear-gradient(135deg, #667eea, #764ba2)';

/**
 * 获取图书列表，支持过滤
 * @param {object} filters { categoryId, keyword, availableOnly }
 */
export function getBooks(filters = {}) {
  let books = getItem(KEYS.BOOKS) || [];
  if (filters.categoryId) {
    books = books.filter((b) => b.categoryId === filters.categoryId);
  }
  if (filters.availableOnly) {
    books = books.filter((b) => b.availableCount > 0);
  }
  if (filters.keyword) {
    books = searchBooks(filters.keyword, { categoryId: filters.categoryId });
  }
  return books;
}

/** 根据 id 获取图书 */
export function getBookById(id) {
  return (getItem(KEYS.BOOKS) || []).find((b) => b.id === id) || null;
}

/** 新增图书 */
export function addBook(data) {
  const books = getItem(KEYS.BOOKS) || [];
  if (data.isbn && books.some((b) => b.isbn === data.isbn)) {
    throw new Error('该 ISBN 已存在');
  }
  const totalCount = data.totalCount || 1;
  const book = {
    id: genId('book'),
    title: data.title,
    author: data.author,
    isbn: data.isbn || '',
    publisher: data.publisher || '',
    publishDate: data.publishDate || '',
    categoryId: data.categoryId || null,
    totalCount,
    availableCount:
      data.availableCount != null ? data.availableCount : totalCount,
    borrowCount: 0,
    intro: data.intro || '',
    cover: data.cover || DEFAULT_COVER,
    location: data.location || '',
    price: data.price || 0,
    createDate: today(),
  };
  books.push(book);
  setItem(KEYS.BOOKS, books);
  return book;
}

/** 更新图书 */
export function updateBook(id, patch) {
  const books = getItem(KEYS.BOOKS) || [];
  const idx = books.findIndex((b) => b.id === id);
  if (idx === -1) throw new Error('图书不存在');
  if (patch.isbn && books.some((b) => b.isbn === patch.isbn && b.id !== id)) {
    throw new Error('该 ISBN 已存在');
  }
  books[idx] = { ...books[idx], ...patch, id };
  setItem(KEYS.BOOKS, books);
  return books[idx];
}

/** 删除图书（校验有在借不可删） */
export function deleteBook(id) {
  const books = getItem(KEYS.BOOKS) || [];
  const book = books.find((b) => b.id === id);
  if (!book) throw new Error('图书不存在');
  const records = getItem(KEYS.BORROW_RECORDS) || [];
  if (records.some((r) => r.bookId === id && r.status === 'borrowing')) {
    throw new Error('该图书有未归还的借阅记录，无法删除');
  }
  setItem(KEYS.BOOKS, books.filter((b) => b.id !== id));
  return true;
}

/**
 * 搜索图书（按书名 / 作者 / ISBN）
 * @param {string} keyword
 * @param {object} filters { categoryId }
 */
export function searchBooks(keyword, filters = {}) {
  let books = getItem(KEYS.BOOKS) || [];
  if (keyword) {
    const kw = String(keyword).toLowerCase();
    books = books.filter(
      (b) =>
        b.title.toLowerCase().includes(kw) ||
        b.author.toLowerCase().includes(kw) ||
        b.isbn.includes(keyword)
    );
  }
  if (filters.categoryId) {
    books = books.filter((b) => b.categoryId === filters.categoryId);
  }
  return books;
}

/** 补充库存（加复本） */
export function restockBook(id, count) {
  const books = getItem(KEYS.BOOKS) || [];
  const idx = books.findIndex((b) => b.id === id);
  if (idx === -1) throw new Error('图书不存在');
  const add = Number(count) || 0;
  books[idx].totalCount += add;
  books[idx].availableCount += add;
  setItem(KEYS.BOOKS, books);
  return books[idx];
}

export default {
  getBooks,
  getBookById,
  addBook,
  updateBook,
  deleteBook,
  searchBooks,
  restockBook,
};
