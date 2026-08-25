import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Table,
  Badge,
  EmptyState,
  Pagination,
  useToast,
} from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import * as purchaseService from '../../services/purchaseService.js';
import * as bookService from '../../services/bookService.js';
import * as categoryService from '../../services/categoryService.js';

const PAGE_SIZE = 8;

const MODE_EXISTING = 'existing';
const MODE_NEW = 'new';

const EMPTY_EXISTING = {
  bookId: '',
  quantity: 1,
  unitPrice: '',
  supplier: '',
};

const EMPTY_NEWBOOK = {
  title: '',
  author: '',
  isbn: '',
  publisher: '',
  publishDate: '',
  categoryId: '',
  quantity: 1,
  unitPrice: '',
  supplier: '',
  intro: '',
  location: '',
};

export default function PurchaseManage() {
  const toast = useToast();
  const { user } = useAuth();

  const [mode, setMode] = useState(MODE_EXISTING);

  /* 分类树 -> 二级分类扁平选项 */
  const [tree, setTree] = useState([]);
  const secondCategories = useMemo(() => {
    const list = [];
    tree.forEach((root) => {
      (root.children || []).forEach((child) => {
        list.push({
          value: child.id,
          label: `${root.name} / ${child.name}`,
        });
      });
    });
    return list;
  }, [tree]);

  /* 模式1：已有图书加复本 */
  const [existingForm, setExistingForm] = useState(EMPTY_EXISTING);
  const [bookKeyword, setBookKeyword] = useState('');
  const [bookResults, setBookResults] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [showBookDropdown, setShowBookDropdown] = useState(false);

  /* 模式2：新书入库 */
  const [newForm, setNewForm] = useState(EMPTY_NEWBOOK);

  const [saving, setSaving] = useState(false);
  const [flashClass, setFlashClass] = useState('');

  /* 采购历史 */
  const [purchases, setPurchases] = useState([]);
  const [histKeyword, setHistKeyword] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      setTree(categoryService.getCategoryTree());
    } catch {
      /* ignore */
    }
    fetchPurchases();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPurchases = () => {
    setLoading(true);
    try {
      const list = purchaseService.getPurchases();
      list.sort((a, b) =>
        (b.purchaseDate || '').localeCompare(a.purchaseDate || '')
      );
      setPurchases(list);
      setPage(1);
    } catch (err) {
      toast.error(err.message || '加载采购记录失败');
    } finally {
      setLoading(false);
    }
  };

  /* 图书搜索（模式1，可搜索下拉） */
  const onBookKeywordChange = (v) => {
    setBookKeyword(v);
    setSelectedBook(null);
    setExistingForm((f) => ({ ...f, bookId: '' }));
    if (v.trim()) {
      const results = bookService.searchBooks(v.trim());
      setBookResults(results.slice(0, 20));
      setShowBookDropdown(true);
    } else {
      setBookResults([]);
      setShowBookDropdown(false);
    }
  };

  const pickBook = (book) => {
    setSelectedBook(book);
    setBookKeyword(`${book.title} · ${book.author}`);
    setShowBookDropdown(false);
    setExistingForm((f) => ({ ...f, bookId: book.id }));
  };

  const clearSelectedBook = () => {
    setSelectedBook(null);
    setBookKeyword('');
    setBookResults([]);
    setShowBookDropdown(false);
    setExistingForm((f) => ({ ...f, bookId: '' }));
  };

  const fireFlash = () => {
    setFlashClass('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashClass('success-flash'));
    });
  };

  const resetExistingForm = () => {
    setExistingForm(EMPTY_EXISTING);
    clearSelectedBook();
  };

  const resetNewForm = () => setNewForm(EMPTY_NEWBOOK);

  const operatorName = user?.name || user?.username || '';

  const submitExisting = () => {
    if (!selectedBook) {
      toast.error('请选择一本已有图书');
      return;
    }
    const qty = parseInt(existingForm.quantity, 10);
    if (!qty || qty < 1) {
      toast.error('采购数量需为正整数');
      return;
    }
    const unitPrice = parseFloat(existingForm.unitPrice);
    if (isNaN(unitPrice) || unitPrice < 0) {
      toast.error('请输入有效的单价');
      return;
    }
    setSaving(true);
    try {
      purchaseService.addPurchase({
        bookId: selectedBook.id,
        title: selectedBook.title,
        author: selectedBook.author,
        isbn: selectedBook.isbn || '',
        quantity: qty,
        unitPrice,
        supplier: existingForm.supplier.trim(),
        operator: operatorName,
      });
      toast.success(`已为《${selectedBook.title}》入库 ${qty} 册`);
      resetExistingForm();
      fireFlash();
      fetchPurchases();
    } catch (err) {
      toast.error(err.message || '采购入库失败');
    } finally {
      setSaving(false);
    }
  };

  const submitNewBook = () => {
    if (!newForm.title.trim()) {
      toast.error('请输入书名');
      return;
    }
    if (!newForm.author.trim()) {
      toast.error('请输入作者');
      return;
    }
    if (!newForm.categoryId) {
      toast.error('请选择二级分类');
      return;
    }
    const qty = parseInt(newForm.quantity, 10);
    if (!qty || qty < 1) {
      toast.error('采购数量需为正整数');
      return;
    }
    const unitPrice = parseFloat(newForm.unitPrice);
    if (isNaN(unitPrice) || unitPrice < 0) {
      toast.error('请输入有效的单价');
      return;
    }
    setSaving(true);
    try {
      const result = purchaseService.addPurchase({
        bookId: null,
        title: newForm.title.trim(),
        author: newForm.author.trim(),
        isbn: newForm.isbn.trim(),
        publisher: newForm.publisher.trim(),
        publishDate: newForm.publishDate,
        categoryId: newForm.categoryId,
        quantity: qty,
        unitPrice,
        supplier: newForm.supplier.trim(),
        location: newForm.location.trim(),
        intro: newForm.intro,
        operator: operatorName,
      });
      // addPurchase 内部 addBook 未保存 intro，补存一次
      if (result && result.bookId && newForm.intro) {
        try {
          bookService.updateBook(result.bookId, { intro: newForm.intro });
        } catch {
          /* ignore intro persist failure */
        }
      }
      toast.success(`新书《${newForm.title.trim()}》入库 ${qty} 册`);
      resetNewForm();
      fireFlash();
      fetchPurchases();
    } catch (err) {
      toast.error(err.message || '新书入库失败');
    } finally {
      setSaving(false);
    }
  };

  /* 历史筛选（按书名/作者/ISBN + 日期范围） */
  const filteredPurchases = useMemo(() => {
    let list = purchases;
    if (histKeyword.trim()) {
      const kw = histKeyword.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.title || '').toLowerCase().includes(kw) ||
          (p.author || '').toLowerCase().includes(kw) ||
          (p.isbn || '').includes(kw)
      );
    }
    if (startDate) {
      list = list.filter((p) => (p.purchaseDate || '') >= startDate);
    }
    if (endDate) {
      list = list.filter((p) => (p.purchaseDate || '') <= endDate);
    }
    return list;
  }, [purchases, histKeyword, startDate, endDate]);

  const pagedPurchases = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredPurchases.slice(start, start + PAGE_SIZE);
  }, [filteredPurchases, page]);

  const onResetHistory = () => {
    setHistKeyword('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const totalAmount = (row) => {
    const v = Number(row.totalAmount);
    return isNaN(v) ? '-' : `¥${v.toFixed(2)}`;
  };

  const columns = [
    {
      title: '采购日期',
      dataKey: 'purchaseDate',
      width: 110,
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {v || '-'}
        </span>
      ),
    },
    {
      title: '书名',
      dataKey: 'title',
      render: (v) => (
        <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>
          {v || '-'}
        </span>
      ),
    },
    {
      title: '作者',
      dataKey: 'author',
      render: (v) => (
        <span style={{ color: 'var(--color-text-secondary)' }}>{v || '-'}</span>
      ),
    },
    {
      title: 'ISBN',
      dataKey: 'isbn',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-light)' }}>
          {v || '-'}
        </span>
      ),
    },
    {
      title: '数量',
      dataKey: 'quantity',
      align: 'center',
      render: (v) => <Badge variant="info">{v ?? 0} 册</Badge>,
    },
    {
      title: '单价',
      dataKey: 'unitPrice',
      align: 'right',
      render: (v) => {
        const n = Number(v);
        return isNaN(n) ? '-' : `¥${n.toFixed(2)}`;
      },
    },
    {
      title: '总金额',
      dataKey: 'totalAmount',
      align: 'right',
      render: (_v, row) => (
        <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>
          {totalAmount(row)}
        </span>
      ),
    },
    {
      title: '供应商',
      dataKey: 'supplier',
      render: (v) =>
        v ? (
          <span className="lms-tag">{v}</span>
        ) : (
          <span style={{ color: 'var(--color-text-light)' }}>-</span>
        ),
    },
    {
      title: '操作人',
      dataKey: 'operator',
      render: (v) => (
        <span style={{ color: 'var(--color-text-secondary)' }}>{v || '-'}</span>
      ),
    },
  ];

  return (
    <div
      className="fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-lg)',
      }}
    >
      {/* A. 采购入库表单 */}
      <Card
        title="图书采购入库"
        className={flashClass}
        extra={
          <div
            className="lms-segmented"
            style={{
              display: 'inline-flex',
              background: 'var(--color-border-light)',
              borderRadius: 10,
              padding: 3,
            }}
          >
            <button
              type="button"
              className={`lms-segmented__btn ${
                mode === MODE_EXISTING ? 'is-active' : ''
              }`}
              style={{
                border: 'none',
                padding: '6px 14px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                background:
                  mode === MODE_EXISTING ? 'var(--color-bg)' : 'transparent',
                color:
                  mode === MODE_EXISTING
                    ? 'var(--color-text)'
                    : 'var(--color-text-light)',
                transition: 'all .2s',
              }}
              onClick={() => setMode(MODE_EXISTING)}
            >
              采购已有图书
            </button>
            <button
              type="button"
              className={`lms-segmented__btn ${
                mode === MODE_NEW ? 'is-active' : ''
              }`}
              style={{
                border: 'none',
                padding: '6px 14px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                background:
                  mode === MODE_NEW ? 'var(--color-bg)' : 'transparent',
                color:
                  mode === MODE_NEW
                    ? 'var(--color-text)'
                    : 'var(--color-text-light)',
                transition: 'all .2s',
              }}
              onClick={() => setMode(MODE_NEW)}
            >
              采购新书入库
            </button>
          </div>
        }
      >
        {mode === MODE_EXISTING ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 'var(--space-md) var(--space-lg)',
              alignItems: 'flex-start',
            }}
          >
            <div className="lms-field" style={{ gridColumn: '1 / -1' }}>
              <label className="lms-field__label">选择已有图书 *</label>
              <div style={{ position: 'relative' }}>
                <Input
                  id="purchase-book-search"
                  prefix={<span>🔍</span>}
                  placeholder="输入书名 / 作者 / ISBN 搜索并选择"
                  value={bookKeyword}
                  onChange={(e) => onBookKeywordChange(e.target.value)}
                  onFocus={() => bookResults.length > 0 && setShowBookDropdown(true)}
                />
                {showBookDropdown && bookKeyword && !selectedBook && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      marginTop: 4,
                      background: 'var(--color-bg)',
                      border: '1px solid var(--color-border-light)',
                      borderRadius: 10,
                      boxShadow: '0 12px 28px rgba(15,23,42,0.14)',
                      maxHeight: 280,
                      overflowY: 'auto',
                      zIndex: 20,
                    }}
                  >
                    {bookResults.length === 0 ? (
                      <div
                        style={{
                          padding: '14px 16px',
                          fontSize: 13,
                          color: 'var(--color-text-light)',
                        }}
                      >
                        未找到匹配的图书
                      </div>
                    ) : (
                      bookResults.map((b) => (
                        <div
                          key={b.id}
                          onClick={() => pickBook(b)}
                          style={{
                            padding: '10px 14px',
                            cursor: 'pointer',
                            borderBottom: '1px solid var(--color-border-light)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.background =
                              'var(--color-border-light)')
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.background = 'transparent')
                          }
                        >
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                color: 'var(--color-text)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {b.title}
                            </div>
                            <div
                              style={{
                                fontSize: 12,
                                color: 'var(--color-text-light)',
                              }}
                            >
                              {b.author || '未知'} · {b.isbn || '无 ISBN'}
                            </div>
                          </div>
                          <Badge variant={b.availableCount > 0 ? 'success' : 'warning'}>
                            库存 {b.availableCount}/{b.totalCount}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              {selectedBook && (
                <div
                  style={{
                    marginTop: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 12px',
                    background: 'var(--color-border-light)',
                    borderRadius: 8,
                  }}
                >
                  <Badge variant="success">已选</Badge>
                  <span style={{ fontWeight: 600 }}>{selectedBook.title}</span>
                  <span style={{ color: 'var(--color-text-light)', fontSize: 12.5 }}>
                    {selectedBook.author} · 当前库存 {selectedBook.totalCount}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={clearSelectedBook}
                    style={{ marginLeft: 'auto' }}
                  >
                    清除
                  </Button>
                </div>
              )}
            </div>

            <Input
              label="采购数量 *"
              type="number"
              min="1"
              value={existingForm.quantity}
              onChange={(e) =>
                setExistingForm((f) => ({ ...f, quantity: e.target.value }))
              }
              placeholder="本次采购册数"
            />
            <Input
              label="单价（元） *"
              type="number"
              min="0"
              step="0.01"
              value={existingForm.unitPrice}
              onChange={(e) =>
                setExistingForm((f) => ({ ...f, unitPrice: e.target.value }))
              }
              placeholder="每册采购价"
            />
            <Input
              label="供应商"
              value={existingForm.supplier}
              onChange={(e) =>
                setExistingForm((f) => ({ ...f, supplier: e.target.value }))
              }
              placeholder="如 新华书店 / 京东图书"
            />
            <div
              style={{
                gridColumn: '1 / -1',
                display: 'flex',
                gap: 'var(--space-sm)',
                justifyContent: 'flex-end',
                marginTop: 4,
              }}
            >
              <Button variant="ghost" onClick={resetExistingForm} disabled={saving}>
                重置
              </Button>
              <Button
                variant="primary"
                loading={saving}
                icon={<span>↓</span>}
                onClick={submitExisting}
              >
                确认入库
              </Button>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 'var(--space-md) var(--space-lg)',
              alignItems: 'flex-start',
            }}
          >
            <Input
              label="书名 *"
              value={newForm.title}
              onChange={(e) => setNewForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="请输入书名"
            />
            <Input
              label="作者 *"
              value={newForm.author}
              onChange={(e) => setNewForm((f) => ({ ...f, author: e.target.value }))}
              placeholder="请输入作者"
            />
            <Input
              label="ISBN"
              value={newForm.isbn}
              onChange={(e) => setNewForm((f) => ({ ...f, isbn: e.target.value }))}
              placeholder="请输入 ISBN"
            />
            <Input
              label="出版社"
              value={newForm.publisher}
              onChange={(e) =>
                setNewForm((f) => ({ ...f, publisher: e.target.value }))
              }
              placeholder="请输入出版社"
            />
            <Input
              label="出版日期"
              type="date"
              value={newForm.publishDate}
              onChange={(e) =>
                setNewForm((f) => ({ ...f, publishDate: e.target.value }))
              }
            />
            <Select
              label="二级分类 *"
              value={newForm.categoryId}
              options={secondCategories}
              onChange={(v) => setNewForm((f) => ({ ...f, categoryId: v }))}
            />
            <Input
              label="采购数量 *"
              type="number"
              min="1"
              value={newForm.quantity}
              onChange={(e) =>
                setNewForm((f) => ({ ...f, quantity: e.target.value }))
              }
              placeholder="本次采购册数"
            />
            <Input
              label="单价（元） *"
              type="number"
              min="0"
              step="0.01"
              value={newForm.unitPrice}
              onChange={(e) =>
                setNewForm((f) => ({ ...f, unitPrice: e.target.value }))
              }
              placeholder="每册采购价"
            />
            <Input
              label="供应商"
              value={newForm.supplier}
              onChange={(e) =>
                setNewForm((f) => ({ ...f, supplier: e.target.value }))
              }
              placeholder="如 新华书店 / 京东图书"
            />
            <Input
              label="馆藏位置"
              value={newForm.location}
              onChange={(e) =>
                setNewForm((f) => ({ ...f, location: e.target.value }))
              }
              placeholder="如 A区-计算机-1架"
            />
            <div className="lms-field" style={{ gridColumn: '1 / -1' }}>
              <label className="lms-field__label">简介</label>
              <textarea
                className="lms-input"
                rows={3}
                value={newForm.intro}
                onChange={(e) => setNewForm((f) => ({ ...f, intro: e.target.value }))}
                placeholder="请输入图书简介"
                style={{ resize: 'vertical' }}
              />
            </div>
            <div
              style={{
                gridColumn: '1 / -1',
                display: 'flex',
                gap: 'var(--space-sm)',
                justifyContent: 'flex-end',
                marginTop: 4,
              }}
            >
              <Button variant="ghost" onClick={resetNewForm} disabled={saving}>
                重置
              </Button>
              <Button
                variant="primary"
                loading={saving}
                icon={<span>＋</span>}
                onClick={submitNewBook}
              >
                新书入库
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* B. 采购历史记录 */}
      <Card
        title="采购历史记录"
        bodyFlush
        extra={
          <Badge variant="info">共 {filteredPurchases.length} 条</Badge>
        }
      >
        <div
          style={{
            padding: 'var(--space-md) var(--space-lg) 0',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-md)',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ flex: '1 1 240px', minWidth: 220 }}>
            <Input
              label="书名 / 作者 / ISBN"
              prefix={<span>🔍</span>}
              placeholder="按书名关键词搜索"
              value={histKeyword}
              onChange={(e) => setHistKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setPage(1);
              }}
            />
          </div>
          <div style={{ flex: '1 1 180px', minWidth: 170 }}>
            <Input
              label="开始日期"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div style={{ flex: '1 1 180px', minWidth: 170 }}>
            <Input
              label="结束日期"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <Button variant="secondary" onClick={() => setPage(1)}>
              查询
            </Button>
            {(histKeyword || startDate || endDate) && (
              <Button variant="ghost" onClick={onResetHistory}>
                重置
              </Button>
            )}
          </div>
        </div>

        <div style={{ marginTop: 'var(--space-md)' }}>
          {loading ? (
            <EmptyState icon="⏳" text="加载中..." />
          ) : filteredPurchases.length === 0 ? (
            <EmptyState icon="📦" text="暂无采购记录" />
          ) : (
            <Table
              columns={columns}
              data={pagedPurchases}
              rowKey="id"
              emptyText="暂无采购记录"
            />
          )}
        </div>

        <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
          <Pagination
            current={page}
            total={filteredPurchases.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </div>
      </Card>
    </div>
  );
}
