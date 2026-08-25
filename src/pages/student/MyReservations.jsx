import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  Badge,
  EmptyState,
  StatCard,
  Modal,
  useToast,
} from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import * as reservationService from '../../services/reservationService.js';
import * as bookService from '../../services/bookService.js';
import { formatDate, today, diffDays } from '../../utils/date.js';

const DEFAULT_COVER = 'linear-gradient(135deg, #667eea, #764ba2)';

/* 状态 → Badge 变体与文案 */
const STATUS_META = {
  waiting: { variant: 'info', text: '等待中' },
  fulfilled: { variant: 'success', text: '已到书' },
  cancelled: { variant: 'muted', text: '已取消' },
};

export default function MyReservations() {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [tab, setTab] = useState('waiting');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelFlash, setCancelFlash] = useState(false);

  /* 加载当前用户的全部预约记录 */
  const loadReservations = useCallback(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      const list = reservationService.getMyReservations(user.id);
      setRecords(list);
    } catch (err) {
      toast.error(err?.message || '加载预约记录失败');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  /* 关联图书信息 */
  const bookMap = useMemo(() => {
    const m = {};
    records.forEach((r) => {
      if (m[r.bookId]) return;
      try {
        const b = bookService.getBookById(r.bookId);
        if (b) m[r.bookId] = b;
      } catch {
        /* ignore */
      }
    });
    return m;
  }, [records]);

  /* 等待中：按排队位置升序 */
  const waitingList = useMemo(() => {
    return records
      .filter((r) => r.status === 'waiting')
      .slice()
      .sort((a, b) => (a.queuePosition || 0) - (b.queuePosition || 0));
  }, [records]);

  /* 已到书：按到书日期倒序（最新到书在前） */
  const fulfilledList = useMemo(() => {
    return records
      .filter((r) => r.status === 'fulfilled')
      .slice()
      .sort((a, b) => (b.fulfilledDate || '').localeCompare(a.fulfilledDate || ''));
  }, [records]);

  /* 已取消：按预约日期倒序 */
  const cancelledList = useMemo(() => {
    return records
      .filter((r) => r.status === 'cancelled')
      .slice()
      .sort((a, b) => (b.reserveDate || '').localeCompare(a.reserveDate || ''));
  }, [records]);

  /* 顶部统计 */
  const stats = useMemo(
    () => ({
      waiting: waitingList.length,
      fulfilled: fulfilledList.length,
      cancelled: cancelledList.length,
    }),
    [waitingList, fulfilledList, cancelledList]
  );

  /* 取消预约：确认弹窗 → 调 service → 闪光 + 刷新 */
  const onConfirmCancel = () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      reservationService.cancelReservation(cancelTarget.id);
      setCancelling(false);
      toast.success('预约已取消');
      setCancelFlash(true);
      setTimeout(() => {
        setCancelFlash(false);
        setCancelTarget(null);
        loadReservations();
      }, 700);
    } catch (err) {
      toast.error(err?.message || '取消预约失败');
      setCancelling(false);
    }
  };

  const goSearch = () => navigate('/student/search');
  const goDetail = (bookId) => navigate(`/student/book/${bookId}`);

  /* 图书单元格：封面色块 + 书名（可点击）+ 作者 */
  const renderBook = (bookId) => {
    const book = bookMap[bookId];
    if (!book) {
      return (
        <div className="mr-book">
          <div className="mr-cover" style={{ background: DEFAULT_COVER }}>📖</div>
          <div className="mr-book__info">
            <div className="mr-book__title">（图书已下架）</div>
            <div className="mr-book__author">—</div>
          </div>
        </div>
      );
    }
    return (
      <div className="mr-book">
        <div className="mr-cover" style={{ background: book.cover || DEFAULT_COVER }}>
          {book.title ? book.title.slice(0, 1) : '📖'}
        </div>
        <div className="mr-book__info">
          <div
            className="mr-book__title"
            title={book.title}
            onClick={() => goDetail(bookId)}
          >
            {book.title}
          </div>
          <div className="mr-book__author">{book.author || '佚名'}</div>
        </div>
      </div>
    );
  };

  /* 状态 Badge */
  const renderStatus = (status) => {
    const meta = STATUS_META[status] || STATUS_META.waiting;
    return <Badge variant={meta.variant}>{meta.text}</Badge>;
  };

  /* 已到书：到书天数提示 */
  const renderFulfilledHint = (r) => {
    const days = r.fulfilledDate ? diffDays(r.fulfilledDate, today()) : 0;
    if (days <= 0) return <span className="mr-hint mr-hint--new">今日到书</span>;
    return <span className="mr-hint">到书 {days} 天</span>;
  };

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{MR_STYLE}</style>

      {/* 顶部统计卡片 */}
      <div className="mr-stats">
        <StatCard icon="⏳" title="等待中预约" value={stats.waiting} />
        <StatCard icon="✅" title="已到书" value={stats.fulfilled} />
        <StatCard icon="✕" title="已取消" value={stats.cancelled} />
      </div>

      {/* Tab 切换 */}
      <div className="mr-tabs">
        <button
          className={`mr-tab ${tab === 'waiting' ? 'mr-tab--active' : ''}`}
          onClick={() => setTab('waiting')}
        >
          等待中
          <span className="mr-tab__count">{waitingList.length}</span>
        </button>
        <button
          className={`mr-tab ${tab === 'fulfilled' ? 'mr-tab--active' : ''}`}
          onClick={() => setTab('fulfilled')}
        >
          已到书
          <span className="mr-tab__count">{fulfilledList.length}</span>
        </button>
        <button
          className={`mr-tab ${tab === 'cancelled' ? 'mr-tab--active' : ''}`}
          onClick={() => setTab('cancelled')}
        >
          已取消
          <span className="mr-tab__count">{cancelledList.length}</span>
        </button>
      </div>

      {/* 列表区 */}
      {tab === 'waiting' && (
        <Card bodyFlush>
          {loading ? (
            <div className="mr-loading">⏳ 正在加载预约记录…</div>
          ) : waitingList.length === 0 ? (
            <EmptyState
              icon="📭"
              text="您当前没有等待中的预约"
              action={
                <Button variant="primary" onClick={goSearch}>
                  去检索图书
                </Button>
              }
            />
          ) : (
            <div className="mr-list">
              <div className="mr-row mr-rowhead">
                <div>图书</div>
                <div>预约日期</div>
                <div>排队位置</div>
                <div>状态</div>
                <div>操作</div>
              </div>
              {waitingList.map((r) => (
                <div key={r.id} className="mr-row">
                  {renderBook(r.bookId)}
                  <div className="mr-date">{formatDate(r.reserveDate)}</div>
                  <div className="mr-queue">
                    <span className="mr-queue__num">第 {r.queuePosition} 位</span>
                  </div>
                  <div>{renderStatus(r.status)}</div>
                  <div className="mr-actions">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setCancelTarget(r)}
                    >
                      取消预约
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'fulfilled' && (
        <Card bodyFlush>
          {loading ? (
            <div className="mr-loading">⏳ 正在加载到书记录…</div>
          ) : fulfilledList.length === 0 ? (
            <EmptyState icon="📦" text="暂无已到书的预约" />
          ) : (
            <div className="mr-list">
              <div className="mr-row mr-rowhead mr-row--ful">
                <div>图书</div>
                <div>预约日期</div>
                <div>到书日期</div>
                <div>状态</div>
                <div>操作</div>
              </div>
              {fulfilledList.map((r) => (
                <div key={r.id} className="mr-row mr-row--ful mr-row--highlight">
                  {renderBook(r.bookId)}
                  <div className="mr-date">{formatDate(r.reserveDate)}</div>
                  <div className="mr-date mr-date--due">{formatDate(r.fulfilledDate)}</div>
                  <div>
                    <div className="mr-status-wrap">
                      {renderStatus(r.status)}
                      {renderFulfilledHint(r)}
                    </div>
                  </div>
                  <div className="mr-actions">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => goDetail(r.bookId)}
                    >
                      去借阅
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'cancelled' && (
        <Card bodyFlush>
          {loading ? (
            <div className="mr-loading">⏳ 正在加载记录…</div>
          ) : cancelledList.length === 0 ? (
            <EmptyState icon="🗂️" text="暂无已取消的预约" />
          ) : (
            <div className="mr-list">
              <div className="mr-row mr-rowhead mr-row--can">
                <div>图书</div>
                <div>预约日期</div>
                <div>状态</div>
              </div>
              {cancelledList.map((r) => (
                <div key={r.id} className="mr-row mr-row--can mr-row--muted">
                  {renderBook(r.bookId)}
                  <div className="mr-date">{formatDate(r.reserveDate)}</div>
                  <div>{renderStatus(r.status)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* 取消预约确认弹窗 */}
      <Modal
        open={!!cancelTarget}
        title="确认取消预约"
        onClose={() => !cancelling && setCancelTarget(null)}
        width={460}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
            >
              再想想
            </Button>
            <Button
              variant="danger"
              loading={cancelling}
              flash={cancelFlash}
              onClick={onConfirmCancel}
            >
              确认取消
            </Button>
          </>
        }
      >
        {cancelTarget && (
          <div className="mr-confirm">
            <div className="mr-confirm__row">
              <span className="mr-confirm__label">图书：</span>
              <span className="mr-confirm__value">
                {bookMap[cancelTarget.bookId]?.title || '（图书已下架）'}
              </span>
            </div>
            <div className="mr-confirm__row">
              <span className="mr-confirm__label">排队位置：</span>
              <span className="mr-confirm__value">第 {cancelTarget.queuePosition} 位</span>
            </div>
            <div className="mr-confirm__row">
              <span className="mr-confirm__label">预约日期：</span>
              <span className="mr-confirm__value">
                {formatDate(cancelTarget.reserveDate)}
              </span>
            </div>
            <div className="mr-confirm__tip">
              取消后该预约将作废，排队位置会释放给后续读者。如需再次借阅，请重新检索该书。
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const MR_STYLE = `
.mr-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-md);
}
@media (max-width: 760px) {
  .mr-stats { grid-template-columns: repeat(3, 1fr); gap: var(--space-sm); }
}
@media (max-width: 560px) {
  .mr-stats { grid-template-columns: 1fr; }
}
.mr-tabs {
  display: flex;
  gap: var(--space-xs);
  border-bottom: 1px solid var(--color-border-light, var(--color-border));
}
.mr-tab {
  appearance: none;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 8px 16px;
  font-size: 14px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.mr-tab:hover { color: var(--color-text); }
.mr-tab--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: 600;
}
.mr-tab__count {
  display: inline-block;
  padding: 0 7px;
  font-size: 12px;
  line-height: 18px;
  color: var(--color-text-secondary);
  background: var(--color-bg-muted, #f1f5f9);
  border-radius: var(--radius-full, 999px);
}
.mr-loading {
  padding: 36px;
  text-align: center;
  color: var(--color-text-secondary);
  font-size: 14px;
}
.mr-list {
  width: 100%;
  overflow-x: auto;
}
.mr-row {
  display: grid;
  grid-template-columns: minmax(240px, 2fr) 1fr 1fr 1fr 1.1fr;
  align-items: center;
  gap: var(--space-sm);
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border-light, var(--color-border));
  min-width: 760px;
  transition: background 0.2s;
}
.mr-row:last-child { border-bottom: none; }
.mr-rowhead {
  background: var(--color-bg-muted, #f8fafc);
  font-size: 12.5px;
  color: var(--color-text-secondary);
  font-weight: 600;
  border-bottom: 1px solid var(--color-border);
}
/* 已到书行：绿色高亮 */
.mr-row--ful {
  grid-template-columns: minmax(240px, 2fr) 1fr 1fr 1.2fr 1fr;
  min-width: 760px;
}
.mr-row--highlight {
  background: rgba(16, 185, 129, 0.08);
  border-left: 3px solid var(--color-success);
}
/* 已取消行：灰色淡出 */
.mr-row--can {
  grid-template-columns: minmax(240px, 2fr) 1fr 1fr;
  min-width: 560px;
}
.mr-row--muted {
  opacity: 0.72;
}
.mr-book {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.mr-cover {
  width: 34px;
  height: 46px;
  border-radius: 6px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.18);
}
.mr-book__info { min-width: 0; }
.mr-book__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.mr-book__title:hover { color: var(--color-primary); }
.mr-book__author {
  font-size: 12px;
  color: var(--color-text-light);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mr-date { font-size: 13px; color: var(--color-text-secondary); }
.mr-date--due { color: var(--color-text); font-weight: 500; }
.mr-queue__num {
  display: inline-block;
  padding: 2px 10px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-primary);
  background: rgba(59, 130, 246, 0.12);
  border-radius: var(--radius-full, 999px);
}
.mr-status-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.mr-hint {
  font-size: 11.5px;
  color: var(--color-text-secondary);
}
.mr-hint--new {
  color: var(--color-success);
  font-weight: 600;
}
.mr-actions { display: flex; gap: 6px; }
.mr-confirm { display: flex; flex-direction: column; gap: 10px; }
.mr-confirm__row { font-size: 14px; display: flex; gap: 8px; }
.mr-confirm__label { color: var(--color-text-secondary); flex-shrink: 0; }
.mr-confirm__value { color: var(--color-text); font-weight: 500; }
.mr-confirm__tip {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: var(--radius-md, 8px);
  background: rgba(59, 130, 246, 0.08);
  color: var(--color-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}
/* 已取消状态：灰色徽标（Badge 基类提供布局，此处仅配色） */
.lms-badge--muted {
  background: rgba(100, 116, 139, 0.16);
  color: #64748b;
}
`;
