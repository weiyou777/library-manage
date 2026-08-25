import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Table,
  Modal,
  Badge,
  Pagination,
  useToast,
} from '../../components/ui/index.js';
import * as bookService from '../../services/bookService.js';
import * as categoryService from '../../services/categoryService.js';

const PAGE_SIZE = 8;

/* 预设封面渐变 */
const COVER_PRESETS = [
  { value: 'linear-gradient(135deg, #667eea, #764ba2)', label: '靛紫' },
  { value: 'linear-gradient(135deg, #f093fb, #f5576c)', label: '粉红' },
  { value: 'linear-gradient(135deg, #4facfe, #00f2fe)', label: '海蓝' },
  { value: 'linear-gradient(135deg, #43e97b, #38f9d7)', label: '青绿' },
  { value: 'linear-gradient(135deg, #fa709a, #fee140)', label: '橙粉' },
  { value: 'linear-gradient(135deg, #a18cd1, #fbc2eb)', label: '淡紫' },
  { value: 'linear-gradient(135deg, #ff9a9e, #fecfef)', label: '樱粉' },
  { value: 'linear-gradient(135deg, #30cfd0, #330867)', label: '深蓝' },
];

const EMPTY_FORM = {
  title: '',
  author: '',
  isbn: '',
  publisher: '',
  publishDate: '',
  categoryId: '',
  totalCount: 1,
  price: 0,
  intro: '',
  cover: COVER_PRESETS[0].value,
  location: '',
};

export default function BookList() {
  const toast = useToast();

  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [books, setBooks] = useState([]);
  const [tree, setTree] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [flashClass, setFlashClass] = useState('');

  /* 二级分类扁平列表（用于筛选与表单选项） */
  const secondCategories = useMemo(() => {
    const list = [];
    tree.forEach((root) => {
      (root.children || []).forEach((child) => {
        list.push({
          value: child.id,
          label: `${root.name} / ${child.name}`,
          name: child.name,
        });
      });
    });
    return list;
  }, [tree]);

  /* categoryId -> 分类信息 映射 */
  const categoryMap = useMemo(() => {
    const m = {};
    secondCategories.forEach((c) => {
      m[c.value] = c;
    });
    return m;
  }, [secondCategories]);

  const fetchBooks = (kw, catId) => {
    setLoading(true);
    try {
      const filters = {};
      if (kw && kw.trim()) filters.keyword = kw.trim();
      if (catId) filters.categoryId = catId;
      const list = bookService.getBooks(filters);
      list.sort((a, b) => (b.createDate || '').localeCompare(a.createDate || ''));
      setBooks(list);
      setPage(1);
    } catch (err) {
      toast.error(err.message || '加载图书失败');
    } finally {
      setLoading(false);
    }
  };

  const refreshTree = () => {
    try {
      setTree(categoryService.getCategoryTree());
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    refreshTree();
    fetchBooks('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fireFlash = () => {
    setFlashClass('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashClass('success-flash'));
    });
  };

  const onSearch = () => fetchBooks(keyword, categoryId);

  const onReset = () => {
    setKeyword('');
    setCategoryId('');
    fetchBooks('', '');
  };

  const onCategoryChange = (v) => {
    setCategoryId(v);
    fetchBooks(keyword, v);
  };

  const openAdd = () => {
    if (secondCategories.length === 0) {
      toast.warning('请先在「分类管理」中创建二级分类');
      return;
    }
    setEditingBook(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditingBook(book);
    setForm({
      title: book.title || '',
      author: book.author || '',
      isbn: book.isbn || '',
      publisher: book.publisher || '',
      publishDate: book.publishDate || '',
      categoryId: book.categoryId || '',
      totalCount: book.totalCount ?? 1,
      price: book.price ?? 0,
      intro: book.intro || '',
      cover: book.cover || COVER_PRESETS[0].value,
      location: book.location || '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingBook(null);
    setForm({ ...EMPTY_FORM });
  };

  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = () => {
    if (!form.title.trim()) {
      toast.error('请输入书名');
      return;
    }
    if (!form.author.trim()) {
      toast.error('请输入作者');
      return;
    }
    if (!form.categoryId) {
      toast.error('请选择二级分类');
      return;
    }
    const totalCount = Math.max(1, parseInt(form.totalCount, 10) || 1);
    const price = Math.max(0, parseFloat(form.price) || 0);

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        author: form.author.trim(),
        isbn: form.isbn.trim(),
        publisher: form.publisher.trim(),
        publishDate: form.publishDate,
        categoryId: form.categoryId,
        price,
        intro: form.intro,
        cover: form.cover,
        location: form.location.trim(),
      };
      if (editingBook) {
        const borrowed =
          (editingBook.totalCount || 0) - (editingBook.availableCount || 0);
        if (totalCount < borrowed) {
          toast.error(`馆藏数量不能少于已借出数量（${borrowed} 本）`);
          setSaving(false);
          return;
        }
        bookService.updateBook(editingBook.id, {
          ...payload,
          totalCount,
          availableCount: totalCount - borrowed,
        });
        toast.success('图书更新成功');
      } else {
        bookService.addBook({ ...payload, totalCount });
        toast.success('图书新增成功');
      }
      closeModal();
      fireFlash();
      fetchBooks(keyword, categoryId);
    } catch (err) {
      toast.error(err.message || '操作失败');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      bookService.deleteBook(deleteTarget.id);
      toast.success('图书删除成功');
      setDeleteTarget(null);
      fireFlash();
      fetchBooks(keyword, categoryId);
    } catch (err) {
      toast.error(err.message || '删除失败');
    } finally {
      setDeleting(false);
    }
  };

  const pagedBooks = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return books.slice(start, start + PAGE_SIZE);
  }, [books, page]);

  const columns = [
    {
      title: '书名',
      dataKey: 'title',
      render: (_v, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 46,
              borderRadius: 6,
              background:
                row.cover || 'linear-gradient(135deg, #667eea, #764ba2)',
              flexShrink: 0,
              boxShadow: '0 2px 6px rgba(15,23,42,0.18)',
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>
              {row.title}
            </div>
            {row.location && (
              <div style={{ fontSize: 12, color: 'var(--color-text-light)' }}>
                📍 {row.location}
              </div>
            )}
          </div>
        </div>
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
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {v || '-'}
        </span>
      ),
    },
    {
      title: '分类',
      dataKey: 'categoryId',
      render: (v) =>
        v && categoryMap[v] ? (
          <span className="lms-tag">{categoryMap[v].name}</span>
        ) : (
          '-'
        ),
    },
    { title: '馆藏', dataKey: 'totalCount', align: 'center' },
    {
      title: '可借',
      dataKey: 'availableCount',
      align: 'center',
      render: (v) => (
        <Badge variant={v > 0 ? 'success' : 'danger'}>
          {v > 0 ? `${v} 可借` : '已借完'}
        </Badge>
      ),
    },
    {
      title: '借阅次数',
      dataKey: 'borrowCount',
      align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>{v || 0}</span>,
    },
    {
      title: '操作',
      dataKey: 'actions',
      render: (_v, row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button size="sm" variant="secondary" onClick={() => openEdit(row)}>
            编辑
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setDeleteTarget(row)}
          >
            删除
          </Button>
        </div>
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
      {/* 搜索筛选栏 */}
      <Card>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-md)',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ flex: '1 1 240px', minWidth: 220 }}>
            <Input
              label="搜索"
              id="book-search"
              prefix={<span>🔍</span>}
              placeholder="按书名 / 作者 / ISBN 搜索"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearch();
              }}
            />
          </div>
          <div style={{ flex: '1 1 200px', minWidth: 200 }}>
            <Select
              label="二级分类"
              value={categoryId}
              placeholder="全部分类"
              options={secondCategories}
              onChange={onCategoryChange}
            />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <Button variant="secondary" onClick={onSearch}>
              查询
            </Button>
            {(keyword || categoryId) && (
              <Button variant="ghost" onClick={onReset}>
                重置
              </Button>
            )}
          </div>
          <div style={{ marginLeft: 'auto' }}>
            <Button variant="primary" icon={<span>＋</span>} onClick={openAdd}>
              新增图书
            </Button>
          </div>
        </div>
      </Card>

      {/* 图书表格 */}
      <Card bodyFlush className={flashClass}>
        <Table
          columns={columns}
          data={pagedBooks}
          rowKey="id"
          emptyText={loading ? '加载中...' : '暂无图书数据'}
        />
        <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
          <Pagination
            current={page}
            total={books.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </div>
      </Card>

      {/* 新增/编辑弹窗 */}
      <Modal
        open={modalOpen}
        title={editingBook ? '编辑图书' : '新增图书'}
        onClose={closeModal}
        width={720}
        footer={
          <>
            <Button variant="ghost" onClick={closeModal}>
              取消
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSubmit}>
              {editingBook ? '保存修改' : '确认新增'}
            </Button>
          </>
        }
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 'var(--space-md) var(--space-lg)',
          }}
        >
          <Input
            label="书名 *"
            value={form.title}
            onChange={(e) => setField('title', e.target.value)}
            placeholder="请输入书名"
          />
          <Input
            label="作者 *"
            value={form.author}
            onChange={(e) => setField('author', e.target.value)}
            placeholder="请输入作者"
          />
          <Input
            label="ISBN"
            value={form.isbn}
            onChange={(e) => setField('isbn', e.target.value)}
            placeholder="请输入 ISBN"
          />
          <Input
            label="出版社"
            value={form.publisher}
            onChange={(e) => setField('publisher', e.target.value)}
            placeholder="请输入出版社"
          />
          <Input
            label="出版日期"
            type="date"
            value={form.publishDate}
            onChange={(e) => setField('publishDate', e.target.value)}
          />
          <Select
            label="二级分类 *"
            value={form.categoryId}
            options={secondCategories}
            onChange={(v) => setField('categoryId', v)}
          />
          <Input
            label="馆藏数量"
            type="number"
            min="1"
            value={form.totalCount}
            onChange={(e) => setField('totalCount', e.target.value)}
          />
          <Input
            label="单价（元）"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) => setField('price', e.target.value)}
          />
          <Input
            label="馆藏位置"
            value={form.location}
            onChange={(e) => setField('location', e.target.value)}
            placeholder="如 A区-计算机-1架"
          />
          <Select
            label="封面色"
            value={form.cover}
            options={COVER_PRESETS}
            onChange={(v) => setField('cover', v)}
          />
          <div style={{ gridColumn: '1 / -1' }}>
            <div className="lms-field">
              <label className="lms-field__label">简介</label>
              <textarea
                className="lms-input"
                rows={3}
                value={form.intro}
                onChange={(e) => setField('intro', e.target.value)}
                placeholder="请输入图书简介"
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <div className="lms-field">
              <label className="lms-field__label">封面预览</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 48,
                    height: 64,
                    borderRadius: 8,
                    background: form.cover,
                    boxShadow: '0 2px 8px rgba(15,23,42,0.2)',
                  }}
                />
                <span
                  style={{ fontSize: 13, color: 'var(--color-text-light)' }}
                >
                  选择封面色块以预览效果
                </span>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* 删除确认 */}
      <Modal
        open={!!deleteTarget}
        title="删除确认"
        onClose={() => setDeleteTarget(null)}
        width={420}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              onClick={confirmDelete}
            >
              确认删除
            </Button>
          </>
        }
      >
        <div style={{ fontSize: 14, lineHeight: 1.7 }}>
          确定要删除图书 <b>《{deleteTarget?.title}》</b> 吗？
          <div
            style={{
              marginTop: 8,
              color: 'var(--color-text-light)',
              fontSize: 13,
            }}
          >
            若该图书有未归还的借阅记录，将无法删除。
          </div>
        </div>
      </Modal>
    </div>
  );
}
