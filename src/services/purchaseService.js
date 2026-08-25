/* ============================================================
 * 采购服务 - 新书入库 / 加复本
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today } from '../utils/date.js';
import * as bookService from './bookService.js';

/** 获取采购记录，支持过滤 */
export function getPurchases(filters = {}) {
  let purchases = getItem(KEYS.PURCHASES) || [];
  if (filters.supplier)
    purchases = purchases.filter((p) => p.supplier === filters.supplier);
  if (filters.bookId)
    purchases = purchases.filter((p) => p.bookId === filters.bookId);
  return purchases;
}

/**
 * 新增采购记录
 * - bookId 存在：加复本入库
 * - bookId 为空：作为新书入库并创建图书记录
 */
export function addPurchase(data) {
  const purchases = getPurchases();
  let bookId = data.bookId || null;

  if (bookId) {
    bookService.restockBook(bookId, Number(data.quantity));
  } else {
    const book = bookService.addBook({
      title: data.title,
      author: data.author,
      isbn: data.isbn,
      publisher: data.publisher || '',
      publishDate: data.publishDate || '',
      categoryId: data.categoryId || null,
      totalCount: Number(data.quantity),
      availableCount: Number(data.quantity),
      price: Number(data.unitPrice) || 0,
      location: data.location || '',
    });
    bookId = book.id;
  }

  const quantity = Number(data.quantity);
  const unitPrice = Number(data.unitPrice);
  const purchase = {
    id: genId('pur'),
    bookId,
    title: data.title,
    author: data.author,
    isbn: data.isbn || '',
    quantity,
    unitPrice,
    totalAmount: Number((quantity * unitPrice).toFixed(2)),
    supplier: data.supplier || '',
    purchaseDate: data.purchaseDate || today(),
    operator: data.operator || '',
  };
  purchases.push(purchase);
  setItem(KEYS.PURCHASES, purchases);
  return purchase;
}

export default { getPurchases, addPurchase };
