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
import * as borrowService from '../../services/borrowService.js';
import * as bookService from '../../services/bookService.js';
import { FINE_PER_DAY } from '../../services/fineService.js';
import { formatDate, today, diffDays } from '../../utils/date.js';

const DEFAULT_COVER = 'linear-gradient(135deg, #667eea, #764ba2)';
const DUE_SOON_DAYS = 3;

export default function MyBorrows() {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [tab, setTab] = useState('borrowing');

  const [renewingId, setRenewingId] = useState(null);
  const [renewFlashId, setRenewFlashId] = useState(null);

  const [returnTarget, setReturnTarget] = useState(null);
  const [returning, setReturning] = useState(false);
  const [returnFlash, setReturnFlash] = useState(false);

  /* 加载记录：先刷新逾期状态，再拉取当前用户的全部借阅记录 */
  const loadRecords = useCallback(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      borrowService.checkOverdue();
      const list = borrowService.getBorrowRecords({ userId: user.id });
      setRecords(list);
    } catch (err) {
      toast.error(err?.message || '加载借阅记录失败');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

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

  /* 在借列表（按应还日期升序，最紧迫/逾期的在前） */
  const borrowingList = useMemo(() => {
    return records
      .filter((r) => r.status === 'borrowing')
      .slice()
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }, [records]);

  /* 已归还列表（按归还日期倒序） */
  const returnedList = useMemo(() => {
    return records
      .filter((r) => r.status === 'returned')
      .slice()
      .sort((a, b) => (b.returnDate || '').localeCompare(a.returnDate || ''));
  }, [records]);

  /* 顶部统计 */
  const stats = useMemo(() => {
    const overdue = borrowingList.filter((r) => r.overdue).length;
    const dueSoon = borrowingList.filter((r) => {
      if (r.overdue) return false;
      const left = diffDays(today(), r.dueDate);
      return left >= 0 && left <= DUE_SOON_DAYS;
    }).length;
    return {
      borrowing: borrowingList.length,
      dueSoon,
      overdue,
      total: records.length,
    };
  }, [borrowingList, records]);

  /* 续借：service 内部校验次数上限与逾期 */
  const onRenew = (record) => {
    setRenewingId(record.id);
    try {
      const res = borrowService.renewBook(record.id);
      toast.success(`续借成功，新应还日期：${formatDate(res.dueDate)}`);
      setRenewFlashId(record.id);
      loadRecords();
      setTimeout(() => setRenewFlashId(null), 900);
    } catch (err) {
      toast.error(err?.message || '续借失败');
    } finally {
      setRenewingId(null);
    }
  };

  /* 归还确认 */
  const onConfirmReturn = () => {
    if (!returnTarget) return;
    setReturning(true);
    try {
      const res = borrowService.returnBook(returnTarget.id);
      setReturning(false);
      toast.success('归还成功');
      if (res?.fine) {
        toast.warning(
          `已产生罚款 ¥${Number(res.fine.amount).toFixed(2)}（逾期 ${res.fine.days} 天），请前往「我的罚款」缴纳`
        );
      }
      setReturnFlash(true);
      setTimeout(() => {
        setReturnFlash(false);
        setReturnTarget(null);
        loadRecords();
      }, 700);
    } catch (err) {
      toast.error(err?.message || '归还失败');
      setReturning(false);
    }
  };

  const goSearch = () => navigate('/student/search');
  const goDetail = (bookId) => navigate(`/student/book/${bookId}`);

  /* 图书单元格 */
  const renderBook = (bookId) => {
    const book = bookMap[bookId];
    if (!book) {
      return (
        <div className="mb-book">
          <div className="mb-cover" style={{ background: DEFAULT_COVER }}>📖</div>
          <div className="mb-book__info">
            <div className="mb-book__title">（图书已下架）</div>
            <div className="mb-book__author">—</div>
          </div>
        </div>
      );
    }
    return (
      <div className="mb-book">
        <div className="mb-cover" style={{ background: book.cover || DEFAULT_COVER }}>
          {book.title ? book.title.slice(0, 1) : '📖'}
        </div>
        <div className="mb-book__info">
          <div
            className="mb-book__title"
            title={book.title}
            onClick={() => goDetail(bookId)}
          >
            {book.title}
          </div>
          <div className="mb-book__author">{book.author || '佚名'}</div>
        </div>
      </div>
    );
  };

  /* 剩余 / 逾期天数 */
  const renderDueStatus = (r) => {
    const left = diffDays(today(), r.dueDate);
    if (r.overdue || left < 0) {
      return <Badge variant="danger">逾期 {Math.abs(left)} 天</Badge>;
    }
    if (left <= DUE_SOON_DAYS) {
      return <Badge variant="warning">剩余 {left} 天</Badge>;
    }
    return <Badge variant="success">剩余 {left} 天</Badge>;
  };

  /* 归还弹窗：逾期预估罚款 */
  const returnOverdueDays = returnTarget
    ? Math.max(0, diffDays(returnTarget.dueDate, today()))
    : 0;
  const returnEstFine = returnOverdueDays * FINE_PER_DAY;

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{MB_STYLE}</style>

      {/* 顶部统计卡片 */}
      <div className="mb-stats">
        <StatCard icon="📖" title="当前在借" value={stats.borrowing} />
        <StatCard icon="⏰" title="即将到期(3天内)" value={stats.dueSoon} />
        <StatCard icon="⚠️" title="已逾期" value={stats.overdue} />
        <StatCard icon="📚" title="累计借阅" value={stats.total} />
      </div>

      {/* Tab 切换 */}
      <div className="mb-tabs">
        <button
          className={`mb-tab ${tab === 'borrowing' ? 'mb-tab--active' : ''}`}
          onClick={() => setTab('borrowing')}
        >
          在借中
          <span className="mb-tab__count">{borrowingList.length}</span>
        </button>
        <button
          className={`mb-tab ${tab === 'returned' ? 'mb-tab--active' : ''}`}
          onClick={() => setTab('returned')}
        >
          已归还
          <span className="mb-tab__count">{returnedList.length}</span>
        </button>
      </div>

      {/* 列表区 */}
      {tab === 'borrowing' ? (
        <Card bodyFlush>
          {loading ? (
            <div className="mb-loading">⏳ 正在加载借阅记录…</div>
          ) : borrowingList.length === 0 ? (
            <EmptyState
              icon="📭"
              text="您当前没有在借图书"
              action={
                <Button variant="primary" onClick={goSearch}>
                  去检索图书
                </Button>
              }
            />
          ) : (
            <div className="mb-list">
              <div className="mb-row mb-rowhead">
                <div>图书</div>
                <div>借出日期</div>
                <div>应还日期</div>
                <div>状态</div>
                <div>续借</div>
                <div>操作</div>
              </div>
              {borrowingList.map((r) => (
                <div
                  key={r.id}
                  className={`mb-row ${r.overdue ? 'mb-row--overdue' : ''}`}
                >
                  {renderBook(r.bookId)}
                  <div className="mb-date">{formatDate(r.borrowDate)}</div>
                  <div className="mb-date mb-date--due">{formatDate(r.dueDate)}</div>
                  <div>{renderDueStatus(r)}</div>
                  <div className="mb-renew-count">已续 {r.renewCount} 次</div>
                  <div className="mb-actions">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={renewingId === r.id}
                      flash={renewFlashId === r.id}
                      disabled={r.overdue}
                      onClick={() => onRenew(r)}
                    >
                      续借
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setReturnTarget(r)}
                    >
                      归还
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card bodyFlush>
          {loading ? (
            <div className="mb-loading">⏳ 正在加载归还记录…</div>
          ) : returnedList.length === 0 ? (
            <EmptyState icon="📚" text="暂无归还记录" />
          ) : (
            <div className="mb-list">
              <div className="mb-row mb-rowhead mb-row--ret">
                <div>图书</div>
                <div>借出日期</div>
                <div>应还日期</div>
                <div>归还日期</div>
                <div>状态</div>
              </div>
              {returnedList.map((r) => (
                <div
                  key={r.id}
                  className={`mb-row mb-row--ret ${r.overdue ? 'mb-row--warn' : ''}`}
                >
                  {renderBook(r.bookId)}
                  <div className="mb-date">{formatDate(r.borrowDate)}</div>
                  <div className="mb-date">{formatDate(r.dueDate)}</div>
                  <div className="mb-date">{formatDate(r.returnDate)}</div>
                  <div>
                    {r.overdue ? (
                      <Badge variant="danger">已逾期归还</Badge>
                    ) : (
                      <Badge variant="success">正常归还</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* 归还确认弹窗 */}
      <Modal
        open={!!returnTarget}
        title="确认归还"
        onClose={() => !returning && setReturnTarget(null)}
        width={480}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setReturnTarget(null)}
              disabled={returning}
            >
              取消
            </Button>
            <Button
              variant="primary"
              loading={returning}
              flash={returnFlash}
              onClick={onConfirmReturn}
            >
              确认归还
            </Button>
          </>
        }
      >
        {returnTarget && (
          <div className="mb-confirm">
            <div className="mb-confirm__row">
              <span className="mb-confirm__label">图书：</span>
              <span className="mb-confirm__value">
                {bookMap[returnTarget.bookId]?.title || '（图书已下架）'}
              </span>
            </div>
            <div className="mb-confirm__row">
              <span className="mb-confirm__label">借出日期：</span>
              <span className="mb-confirm__value">
                {formatDate(returnTarget.borrowDate)}
              </span>
            </div>
            <div className="mb-confirm__row">
              <span className="mb-confirm__label">应还日期：</span>
              <span className="mb-confirm__value">
                {formatDate(returnTarget.dueDate)}
              </span>
            </div>
            {returnOverdueDays > 0 ? (
              <div className="mb-confirm__warn">
                ⚠ 该图书已逾期 <b>{returnOverdueDays}</b> 天，归还后将产生罚款
                <b> ¥{returnEstFine.toFixed(2)}</b>（{FINE_PER_DAY} 元/天）。
              </div>
            ) : (
              <div className="mb-confirm__tip">
                归还后将释放该图书的可借库存。
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

const MB_STYLE = `
.mb-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-md);
}
@media (max-width: 760px) {
  .mb-stats { grid-template-columns: repeat(2, 1fr); }
}
.mb-tabs {
  display: flex;
  gap: var(--space-xs);
  border-bottom: 1px solid var(--color-border-light, var(--color-border));
}
.mb-tab {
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
.mb-tab:hover { color: var(--color-text); }
.mb-tab--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: 600;
}
.mb-tab__count {
  display: inline-block;
  padding: 0 7px;
  font-size: 12px;
  line-height: 18px;
  color: var(--color-text-secondary);
  background: var(--color-bg-muted, #f1f5f9);
  border-radius: var(--radius-full, 999px);
}
.mb-loading {
  padding: 36px;
  text-align: center;
  color: var(--color-text-secondary);
  font-size: 14px;
}
.mb-list {
  width: 100%;
  overflow-x: auto;
}
.mb-row {
  display: grid;
  grid-template-columns: minmax(240px, 2fr) 1fr 1fr 1fr 0.7fr 1.3fr;
  align-items: center;
  gap: var(--space-sm);
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border-light, var(--color-border));
  min-width: 780px;
}
.mb-row:last-child { border-bottom: none; }
.mb-rowhead {
  background: var(--color-bg-muted, #f8fafc);
  font-size: 12.5px;
  color: var(--color-text-secondary);
  font-weight: 600;
  border-bottom: 1px solid var(--color-border);
}
.mb-row--overdue {
  background: rgba(239, 68, 68, 0.08);
  border-left: 3px solid var(--color-danger);
}
.mb-row--warn {
  background: rgba(245, 158, 11, 0.06);
}
.mb-row--ret {
  grid-template-columns: minmax(240px, 2fr) 1fr 1fr 1fr 1fr;
}
.mb-book {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.mb-cover {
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
.mb-book__info { min-width: 0; }
.mb-book__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.mb-book__title:hover { color: var(--color-primary); }
.mb-book__author {
  font-size: 12px;
  color: var(--color-text-light);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mb-date { font-size: 13px; color: var(--color-text-secondary); }
.mb-date--due { color: var(--color-text); font-weight: 500; }
.mb-renew-count { font-size: 12.5px; color: var(--color-text-secondary); }
.mb-actions { display: flex; gap: 6px; }
.mb-confirm { display: flex; flex-direction: column; gap: 10px; }
.mb-confirm__row { font-size: 14px; display: flex; gap: 8px; }
.mb-confirm__label { color: var(--color-text-secondary); flex-shrink: 0; }
.mb-confirm__value { color: var(--color-text); font-weight: 500; }
.mb-confirm__warn {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: var(--radius-md, 8px);
  background: rgba(239, 68, 68, 0.1);
  color: var(--color-danger);
  font-size: 13px;
  line-height: 1.6;
}
.mb-confirm__tip {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: var(--radius-md, 8px);
  background: rgba(59, 130, 246, 0.08);
  color: var(--color-text-secondary);
  font-size: 13px;
}
`;
