import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  Input,
  Select,
  Badge,
  Tag,
  EmptyState,
  Pagination,
  useToast,
} from '../../components/ui/index.js';
import * as bookService from '../../services/bookService.js';
import * as categoryService from '../../services/categoryService.js';

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: 'popularity', label: '按热度' },
  { value: 'publishDate', label: '按出版时间' },
  { value: 'title', label: '按书名' },
];

const DEFAULT_COVER = 'linear-gradient(135deg, #667eea, #764ba2)';

/** 排序 */
function sortBooks(list, sortBy) {
  const arr = [...list];
  switch (sortBy) {
    case 'popularity':
      arr.sort((a, b) => (b.borrowCount || 0) - (a.borrowCount || 0));
      break;
    case 'publishDate':
      arr.sort((a, b) => (b.publishDate || '').localeCompare(a.publishDate || ''));
      break;
    case 'title':
      arr.sort((a, b) =>
        String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hans-CN')
      );
      break;
    default:
      break;
  }
  return arr;
}

/** 关键词高亮：将 text 中匹配 keyword 的片段用 <mark> 标红 */
function highlight(text, keyword) {
  const str = text == null ? '' : String(text);
  if (!keyword) return str;
  const kw = String(keyword).toLowerCase();
  if (!kw) return str;
  const lower = str.toLowerCase();
  const parts = [];
  let last = 0;
  let pos = lower.indexOf(kw);
  let i = 0;
  while (pos !== -1) {
    if (pos > last) parts.push(str.slice(last, pos));
    parts.push(
      <mark
        key={`hl-${i++}`}
        style={{
          background: 'transparent',
          color: 'var(--color-danger)',
          fontWeight: 700,
          padding: 0,
        }}
      >
        {str.slice(pos, pos + kw.length)}
      </mark>
    );
    last = pos + kw.length;
    pos = lower.indexOf(kw, last);
  }
  if (last < str.length) parts.push(str.slice(last));
  return parts;
}

export default function BookSearch() {
  const toast = useToast();
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState('');
  const [searchedKw, setSearchedKw] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sortBy, setSortBy] = useState('popularity');

  const [tree, setTree] = useState([]);
  const [rawBooks, setRawBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  /* 二级分类扁平列表 */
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

  /* categoryId -> 分类名 映射 */
  const categoryMap = useMemo(() => {
    const m = {};
    secondCategories.forEach((c) => {
      m[c.value] = c;
    });
    return m;
  }, [secondCategories]);

  /* 关键词输入防抖（实时搜索） */
  useEffect(() => {
    const t = setTimeout(() => setSearchedKw(keyword.trim()), 300);
    return () => clearTimeout(t);
  }, [keyword]);

  /* 初始化分类树 */
  useEffect(() => {
    try {
      setTree(categoryService.getCategoryTree());
    } catch {
      /* ignore */
    }
  }, []);

  /* 分类变更：立即生效 */
  const onCategoryChange = (v) => {
    setCategoryId(v);
  };

  /* 回车：立即搜索（跳过防抖） */
  const onEnterSearch = () => setSearchedKw(keyword.trim());

  /* 拉取图书 */
  useEffect(() => {
    try {
      const filters = {};
      if (searchedKw) filters.keyword = searchedKw;
      if (categoryId) filters.categoryId = categoryId;
      const list = bookService.getBooks(filters);
      setRawBooks(list);
      setPage(1);
    } catch (err) {
      toast.error(err.message || '加载图书失败');
      setRawBooks([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchedKw, categoryId]);

  /* 排序后的列表 */
  const books = useMemo(() => sortBooks(rawBooks, sortBy), [rawBooks, sortBy]);

  const pagedBooks = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return books.slice(start, start + PAGE_SIZE);
  }, [books, page]);

  const onReset = () => {
    setKeyword('');
    setSearchedKw('');
    setCategoryId('');
    setSortBy('popularity');
  };

  const hasFilter = !!(searchedKw || categoryId);

  const goDetail = (bookId) => navigate(`/student/book/${bookId}`);

  return (
    <div
      className="fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-lg)',
      }}
    >
      <style>{`
        .bs-card {
          display: flex;
          flex-direction: column;
          border-radius: var(--radius-lg);
          overflow: hidden;
          background: var(--color-bg-surface);
          border: 1px solid var(--color-border);
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .bs-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 14px 30px rgba(15, 23, 42, 0.18);
          border-color: var(--color-primary-light);
        }
        .bs-card--out:hover {
          border-color: var(--color-warning);
        }
      `}</style>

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
          <div style={{ flex: '1 1 260px', minWidth: 220 }}>
            <Input
              label="关键词"
              id="book-search-kw"
              prefix={<span>🔍</span>}
              placeholder="书名 / 作者 / ISBN"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onEnterSearch();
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
          <div style={{ flex: '0 1 160px', minWidth: 140 }}>
            <Select
              label="排序"
              value={sortBy}
              placeholder="排序"
              options={SORT_OPTIONS}
              onChange={setSortBy}
            />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <Button variant="secondary" onClick={onEnterSearch}>
              查询
            </Button>
            {hasFilter && (
              <Button variant="ghost" onClick={onReset}>
                重置
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 结果统计 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: 'var(--color-text-secondary)',
          fontSize: 13,
        }}
      >
        <span>
          {loading
            ? '加载中…'
            : `共找到 ${books.length} 本图书`}
          {searchedKw && !loading && (
            <>
              {'，关键词：「'}
              <b style={{ color: 'var(--color-danger)' }}>{searchedKw}</b>
              {'」'}
            </>
          )}
        </span>
      </div>

      {/* 图书卡片网格 */}
      {!loading && books.length === 0 ? (
        <Card>
          <EmptyState
            icon="📚"
            text={
              hasFilter
                ? '没有找到符合条件的图书'
                : '暂无图书数据'
            }
            action={
              hasFilter ? (
                <Button variant="secondary" onClick={onReset}>
                  清空筛选
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 'var(--space-md)',
          }}
        >
          {pagedBooks.map((book) => {
            const available = book.availableCount || 0;
            const soldOut = available <= 0;
            const cat = book.categoryId ? categoryMap[book.categoryId] : null;
            return (
              <div
                key={book.id}
                className={`bs-card ${soldOut ? 'bs-card--out' : ''}`}
                onClick={() => goDetail(book.id)}
              >
                {/* 封面色块 */}
                <div
                  style={{
                    height: 130,
                    background: book.cover || DEFAULT_COVER,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'flex-end',
                    padding: 8,
                  }}
                >
                  <Badge variant={soldOut ? 'danger' : 'success'}>
                    {soldOut ? '已借完' : `${available} 可借`}
                  </Badge>
                  {soldOut && (
                    <span
                      style={{
                        position: 'absolute',
                        left: 8,
                        top: 8,
                        background: 'rgba(245, 158, 11, 0.92)',
                        color: '#fff',
                        fontSize: 11,
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-full)',
                        fontWeight: 600,
                      }}
                    >
                      可预约
                    </span>
                  )}
                </div>
                {/* 信息 */}
                <div
                  style={{
                    padding: '10px 12px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: 15,
                      color: 'var(--color-text)',
                      lineHeight: 1.35,
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                    title={book.title}
                  >
                    {highlight(book.title, searchedKw)}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: 'var(--color-text-secondary)',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {highlight(book.author, searchedKw) || '佚名'}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 2,
                    }}
                  >
                    {cat ? <Tag>{cat.name}</Tag> : <span style={{ fontSize: 12, color: 'var(--color-text-light)' }}>未分类</span>}
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--color-text-light)',
                      }}
                    >
                      🔥 借 {book.borrowCount || 0} 次
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 分页 */}
      {books.length > 0 && (
        <Card>
          <Pagination
            current={page}
            total={books.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </Card>
      )}
    </div>
  );
}
