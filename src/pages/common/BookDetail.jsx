import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Button,
  Card,
  Badge,
  Tag,
  EmptyState,
  useToast,
} from '../../components/ui/index.js';
import * as bookService from '../../services/bookService.js';
import * as categoryService from '../../services/categoryService.js';
import * as borrowService from '../../services/borrowService.js';
import * as reservationService from '../../services/reservationService.js';

const DEFAULT_COVER = 'linear-gradient(135deg, #667eea, #764ba2)';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [flash, setFlash] = useState(false);
  // 借阅按钮首次进入短暂引导呼吸（3 秒后自动移除）
  const [breathe, setBreathe] = useState(true);

  /* 全部分类映射（用于展示分类名 + 父级） */
  const categoryMap = useMemo(() => {
    const m = {};
    try {
      categoryService.getCategories().forEach((c) => {
        m[c.id] = c;
      });
    } catch {
      /* ignore */
    }
    return m;
  }, []);

  const categoryLabel = useMemo(() => {
    if (!book || !book.categoryId) return '';
    const cat = categoryMap[book.categoryId];
    if (!cat) return '';
    if (cat.parentId && categoryMap[cat.parentId]) {
      return `${categoryMap[cat.parentId].name} / ${cat.name}`;
    }
    return cat.name;
  }, [book, categoryMap]);

  const loadBook = () => {
    try {
      const b = bookService.getBookById(id);
      setBook(b);
    } catch (err) {
      toast.error(err.message || '加载图书失败');
      setBook(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadBook();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    setBreathe(true);
    const t = setTimeout(() => setBreathe(false), 3000);
    return () => clearTimeout(t);
  }, [id]);

  const fireFlash = () => {
    setFlash(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlash(true));
    });
  };

  const onBorrow = () => {
    if (!user || !book) return;
    setSubmitting(true);
    try {
      borrowService.borrowBook(user.id, book.id);
      toast.success('借阅成功，请按时归还');
      fireFlash();
      loadBook();
    } catch (err) {
      toast.error(err.message || '借阅失败');
    } finally {
      setSubmitting(false);
    }
  };

  const onReserve = () => {
    if (!user || !book) return;
    setSubmitting(true);
    try {
      reservationService.reserveBook(user.id, book.id);
      toast.success('预约成功，图书到馆后将通知您');
      fireFlash();
      loadBook();
    } catch (err) {
      toast.error(err.message || '预约失败');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="fade-in">
        <Card>
          <EmptyState icon="⏳" text="加载中…" />
        </Card>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="fade-in">
        <Card>
          <EmptyState
            icon="📭"
            text="图书不存在或已下架"
            action={
              <Button variant="secondary" onClick={() => navigate(-1)}>
                返回
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const available = book.availableCount || 0;
  const total = book.totalCount || 0;
  const soldOut = available <= 0;
  const isStudent = user && user.role === 'student';
  const isAdmin = user && user.role === 'admin';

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
        .bd-row { display: flex; gap: var(--space-md); padding: 7px 0; font-size: 14px; }
        .bd-row__label { flex: 0 0 88px; width: 88px; color: var(--color-text-light); flex-shrink: 0; }
        .bd-row__value { color: var(--color-text); word-break: break-all; }
      `}</style>

      <div>
        <Button variant="ghost" icon={<span>←</span>} onClick={() => navigate(-1)}>
          返回
        </Button>
      </div>

      <Card className={flash ? 'success-flash' : ''}>
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-xl)',
            flexWrap: 'wrap',
          }}
        >
          {/* 左：大封面 + 库存统计 */}
          <div style={{ flex: '0 0 220px', minWidth: 200 }}>
            <div
              style={{
                width: '100%',
                aspectRatio: '3 / 4',
                borderRadius: 'var(--radius-lg)',
                background: book.cover || DEFAULT_COVER,
                boxShadow: '0 12px 30px rgba(15, 23, 42, 0.28)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 12,
                  top: 12,
                }}
              >
                <Badge variant={soldOut ? 'danger' : 'success'}>
                  {soldOut ? '已借完' : `${available} 可借`}
                </Badge>
              </div>
            </div>

            {/* 库存统计卡 */}
            <div
              className="glass"
              style={{
                marginTop: 'var(--space-md)',
                padding: 'var(--space-md)',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 'var(--space-sm)',
                textAlign: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text)' }}>
                  {total}
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-light)' }}>馆藏</div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: soldOut ? 'var(--color-danger)' : 'var(--color-success)',
                  }}
                >
                  {available}
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-light)' }}>可借</div>
              </div>
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-primary)' }}>
                  {book.borrowCount || 0}
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-light)' }}>借阅次数</div>
              </div>
            </div>
          </div>

          {/* 右：信息 */}
          <div style={{ flex: '1 1 320px', minWidth: 280 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-sm)',
                flexWrap: 'wrap',
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: 24,
                  fontWeight: 700,
                  color: 'var(--color-text)',
                  lineHeight: 1.3,
                }}
              >
                {book.title}
              </h2>
              {categoryLabel && <Tag>{categoryLabel}</Tag>}
            </div>

            <div style={{ marginTop: 'var(--space-md)' }}>
              <div className="bd-row">
                <span className="bd-row__label">作者</span>
                <span className="bd-row__value">{book.author || '-'}</span>
              </div>
              <div className="bd-row">
                <span className="bd-row__label">ISBN</span>
                <span className="bd-row__value">{book.isbn || '-'}</span>
              </div>
              <div className="bd-row">
                <span className="bd-row__label">出版社</span>
                <span className="bd-row__value">{book.publisher || '-'}</span>
              </div>
              <div className="bd-row">
                <span className="bd-row__label">出版日期</span>
                <span className="bd-row__value">{book.publishDate || '-'}</span>
              </div>
              <div className="bd-row">
                <span className="bd-row__label">馆藏位置</span>
                <span className="bd-row__value">{book.location || '-'}</span>
              </div>
              <div className="bd-row">
                <span className="bd-row__label">单价</span>
                <span className="bd-row__value">
                  {book.price ? `¥ ${Number(book.price).toFixed(2)}` : '-'}
                </span>
              </div>
            </div>

            {/* 简介 */}
            <div style={{ marginTop: 'var(--space-md)' }}>
              <div
                style={{
                  fontSize: 13,
                  color: 'var(--color-text-light)',
                  marginBottom: 6,
                }}
              >
                简介
              </div>
              <div
                style={{
                  fontSize: 14,
                  lineHeight: 1.7,
                  color: 'var(--color-text-secondary)',
                  background: 'var(--color-bg-muted)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-sm) var(--space-md)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {book.intro || '暂无简介'}
              </div>
            </div>

            {/* 操作区 */}
            <div
              style={{
                marginTop: 'var(--space-lg)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                flexWrap: 'wrap',
              }}
            >
              {isStudent && (
                <>
                  {!soldOut ? (
                    <Button
                      variant="primary"
                      size="lg"
                      loading={submitting}
                      onClick={onBorrow}
                      icon={<span>📖</span>}
                      className={breathe ? 'guide-breathe' : ''}
                    >
                      借阅本书
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="lg"
                      loading={submitting}
                      onClick={onReserve}
                      icon={<span>📌</span>}
                    >
                      预约排队
                    </Button>
                  )}
                  <span
                    style={{
                      fontSize: 13,
                      color: 'var(--color-text-light)',
                    }}
                  >
                    {soldOut
                      ? '该书已借完，预约后到馆将通知您'
                      : `当前可借 ${available} 本，点击立即借阅`}
                  </span>
                </>
              )}
              {isAdmin && (
                <Badge variant="info" className="">
                  🔒 管理员查看模式（只读）
                </Badge>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
