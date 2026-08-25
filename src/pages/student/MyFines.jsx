import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Table,
  Badge,
  Modal,
  EmptyState,
  Pagination,
  StatCard,
  useToast,
} from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import * as fineService from '../../services/fineService.js';
import * as borrowService from '../../services/borrowService.js';
import * as bookService from '../../services/bookService.js';
import { formatDate } from '../../utils/date.js';

const PAGE_SIZE = 8;

export default function MyFines() {
  const toast = useToast();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [fines, setFines] = useState([]);
  const [page, setPage] = useState(1);

  const [payTarget, setPayTarget] = useState(null);
  const [paying, setPaying] = useState(false);
  const [payFlash, setPayFlash] = useState(false);

  const loadFines = useCallback(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      setFines(fineService.getMyFines(user.id));
    } catch (err) {
      toast.error(err?.message || '加载罚款失败');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    loadFines();
  }, [loadFines]);

  /* 借阅记录映射：borrowRecordId -> bookId（仅当前用户，减少数据量） */
  const borrowBookMap = useMemo(() => {
    const m = {};
    if (!user?.id) return m;
    borrowService.getBorrowRecords({ userId: user.id }).forEach((r) => {
      m[r.id] = r.bookId;
    });
    return m;
  }, [user]);

  const bookMap = useMemo(() => {
    const m = {};
    bookService.getBooks().forEach((b) => {
      m[b.id] = b;
    });
    return m;
  }, []);

  const getBookTitle = (borrowRecordId) => {
    const bookId = borrowBookMap[borrowRecordId];
    if (!bookId) return '（图书已下架）';
    return bookMap[bookId]?.title || '（图书已下架）';
  };

  /* 顶部统计 */
  const stats = useMemo(() => {
    const unpaid = fines.filter((f) => f.status === 'unpaid');
    const paid = fines.filter((f) => f.status === 'paid');
    return {
      unpaidCount: unpaid.length,
      unpaidAmount: unpaid.reduce((s, f) => s + Number(f.amount || 0), 0),
      paidAmount: paid.reduce((s, f) => s + Number(f.amount || 0), 0),
    };
  }, [fines]);

  /* 排序：未缴优先，再按创建日期倒序 */
  const sortedFines = useMemo(() => {
    return fines.slice().sort((a, b) => {
      if (a.status !== b.status) return a.status === 'unpaid' ? -1 : 1;
      return (b.createDate || '').localeCompare(a.createDate || '');
    });
  }, [fines]);

  const pagedFines = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return sortedFines.slice(start, start + PAGE_SIZE);
  }, [sortedFines, page]);

  /* 立即缴费 */
  const onPay = () => {
    if (!payTarget) return;
    setPaying(true);
    try {
      fineService.payFine(payTarget.id);
      setPaying(false);
      toast.success(`缴费成功 ¥${Number(payTarget.amount).toFixed(2)}`);
      setPayFlash(true);
      setTimeout(() => {
        setPayFlash(false);
        setPayTarget(null);
        setPage(1);
        loadFines();
      }, 700);
    } catch (err) {
      toast.error(err?.message || '缴费失败');
      setPaying(false);
    }
  };

  const columns = [
    {
      title: '图书',
      dataKey: 'borrowRecordId',
      render: (v) => <span title={getBookTitle(v)}>{getBookTitle(v)}</span>,
    },
    {
      title: '逾期天数',
      dataKey: 'days',
      align: 'center',
      render: (v) => `${v || 0} 天`,
    },
    {
      title: '金额',
      dataKey: 'amount',
      align: 'center',
      render: (v, row) =>
        row.status === 'unpaid' ? (
          <span className="mf-amount--unpaid">¥{Number(v || 0).toFixed(2)}</span>
        ) : (
          <span style={{ fontWeight: 600 }}>¥{Number(v || 0).toFixed(2)}</span>
        ),
    },
    {
      title: '状态',
      dataKey: 'status',
      align: 'center',
      render: (v) =>
        v === 'paid' ? (
          <Badge variant="success">已缴</Badge>
        ) : (
          <Badge variant="danger">未缴</Badge>
        ),
    },
    {
      title: '创建日期',
      dataKey: 'createDate',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {formatDate(v)}
        </span>
      ),
    },
    {
      title: '操作',
      dataKey: 'actions',
      render: (_v, row) =>
        row.status === 'paid' ? (
          <span style={{ color: 'var(--color-text-light)' }}>已缴</span>
        ) : (
          <Button
            size="sm"
            variant="danger"
            flash={payFlash && payTarget?.id === row.id}
            onClick={() => setPayTarget(row)}
          >
            立即缴费
          </Button>
        ),
    },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{MF_STYLE}</style>

      {/* 顶部统计 */}
      <div className="mf-stats">
        <StatCard icon="⏳" value={stats.unpaidCount} title="待缴罚款数" />
        <StatCard
          icon="💰"
          value={`¥${stats.unpaidAmount.toFixed(2)}`}
          title="待缴金额合计"
        />
        <StatCard
          icon="✅"
          value={`¥${stats.paidAmount.toFixed(2)}`}
          title="已缴金额合计"
        />
      </div>

      {/* 罚款列表 */}
      <Card
        bodyFlush
        title="我的罚款"
        extra={fines.length ? `共 ${fines.length} 条` : null}
      >
        {loading ? (
          <div className="mf-loading">⏳ 正在加载罚款记录…</div>
        ) : fines.length === 0 ? (
          <EmptyState icon="🎉" text="您当前没有罚款记录，继续保持！" />
        ) : (
          <>
            <Table columns={columns} data={pagedFines} rowKey="id" />
            <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
              <Pagination
                current={page}
                total={sortedFines.length}
                pageSize={PAGE_SIZE}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </Card>

      {/* 缴费确认弹窗 */}
      <Modal
        open={!!payTarget}
        title="确认缴费"
        onClose={() => !paying && setPayTarget(null)}
        width={460}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPayTarget(null)} disabled={paying}>
              取消
            </Button>
            <Button variant="danger" loading={paying} flash={payFlash} onClick={onPay}>
              确认缴费
            </Button>
          </>
        }
      >
        {payTarget && (
          <div className="mf-confirm">
            <div className="mf-confirm__row">
              <span className="mf-confirm__label">图书：</span>
              <span className="mf-confirm__value">
                {getBookTitle(payTarget.borrowRecordId)}
              </span>
            </div>
            <div className="mf-confirm__row">
              <span className="mf-confirm__label">逾期天数：</span>
              <span className="mf-confirm__value">{payTarget.days || 0} 天</span>
            </div>
            <div className="mf-confirm__row">
              <span className="mf-confirm__label">应缴金额：</span>
              <span
                className="mf-amount--unpaid"
                style={{ fontSize: 18 }}
              >
                ¥{Number(payTarget.amount || 0).toFixed(2)}
              </span>
            </div>
            <div className="mf-confirm__tip">
              缴费后罚款状态将更新为「已缴」，请确认后继续。
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const MF_STYLE = `
.mf-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-md);
}
@media (max-width: 760px) {
  .mf-stats { grid-template-columns: 1fr; }
}
.mf-loading {
  padding: 36px;
  text-align: center;
  color: var(--color-text-secondary);
  font-size: 14px;
}
.mf-amount--unpaid {
  color: var(--color-danger);
  font-weight: 700;
}
.mf-confirm { display: flex; flex-direction: column; gap: 12px; }
.mf-confirm__row { font-size: 14px; display: flex; gap: 8px; align-items: center; }
.mf-confirm__label { color: var(--color-text-secondary); flex-shrink: 0; }
.mf-confirm__value { color: var(--color-text); font-weight: 500; }
.mf-confirm__tip {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.08);
  color: var(--color-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}
`;
