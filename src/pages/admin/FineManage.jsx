import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Select,
  Table,
  Modal,
  Badge,
  Input,
  Pagination,
  StatCard,
  useToast,
} from '../../components/ui/index.js';
import * as borrowService from '../../services/borrowService.js';
import * as fineService from '../../services/fineService.js';
import * as bookService from '../../services/bookService.js';
import * as userService from '../../services/userService.js';
import { formatDate, today, diffDays } from '../../utils/date.js';

const PAGE_SIZE = 8;

const FINE_STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'unpaid', label: '未缴' },
  { value: 'paid', label: '已缴' },
];

export default function FineManage() {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('fines');

  const [fines, setFines] = useState([]);
  const [overdueRecords, setOverdueRecords] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');

  const [finePage, setFinePage] = useState(1);
  const [overduePage, setOverduePage] = useState(1);

  const [flashClass, setFlashClass] = useState('');

  // 标记已缴
  const [markingId, setMarkingId] = useState(null);

  // 消除逾期警告弹窗
  const [clearTarget, setClearTarget] = useState(null);
  const [clearReason, setClearReason] = useState('');
  const [clearing, setClearing] = useState(false);

  /* 加载：先刷新逾期状态，再拉取罚款与逾期借阅 */
  const loadData = useCallback(() => {
    setLoading(true);
    try {
      borrowService.checkOverdue();
      setFines(fineService.getFines());
      setOverdueRecords(borrowService.getOverdueRecords());
    } catch (err) {
      toast.error(err?.message || '加载数据失败');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /* 关联映射：一次性载入用户 / 图书 / 借阅记录，避免 N+1 查询 */
  const userMap = useMemo(() => {
    const m = {};
    userService.getUsers().forEach((u) => {
      m[u.id] = u;
    });
    return m;
  }, []);

  const bookMap = useMemo(() => {
    const m = {};
    bookService.getBooks().forEach((b) => {
      m[b.id] = b;
    });
    return m;
  }, []);

  const borrowMap = useMemo(() => {
    const m = {};
    borrowService.getBorrowRecords().forEach((r) => {
      m[r.id] = r;
    });
    return m;
  }, []);

  const getStudentName = (userId) => userMap[userId]?.name || '未知学生';
  const getBookByBorrowId = (borrowRecordId) => {
    const rec = borrowMap[borrowRecordId];
    if (!rec) return null;
    return bookMap[rec.bookId] || null;
  };

  /* 罚款统计 */
  const fineStats = useMemo(() => {
    const unpaid = fines.filter((f) => f.status === 'unpaid');
    const paid = fines.filter((f) => f.status === 'paid');
    return {
      total: fines.length,
      unpaidCount: unpaid.length,
      unpaidAmount: unpaid.reduce((s, f) => s + Number(f.amount || 0), 0),
      paidAmount: paid.reduce((s, f) => s + Number(f.amount || 0), 0),
    };
  }, [fines]);

  /* 罚款筛选 + 排序（创建日期倒序）+ 分页 */
  const filteredFines = useMemo(() => {
    let list = fines;
    if (statusFilter !== 'all') list = list.filter((f) => f.status === statusFilter);
    return list
      .slice()
      .sort((a, b) => (b.createDate || '').localeCompare(a.createDate || ''));
  }, [fines, statusFilter]);

  const pagedFines = useMemo(() => {
    const start = (finePage - 1) * PAGE_SIZE;
    return filteredFines.slice(start, start + PAGE_SIZE);
  }, [filteredFines, finePage]);

  /* 逾期借阅排序（逾期天数倒序）+ 分页 */
  const sortedOverdue = useMemo(() => {
    return overdueRecords
      .slice()
      .sort((a, b) => {
        const da = Math.max(0, diffDays(a.dueDate, today()));
        const db = Math.max(0, diffDays(b.dueDate, today()));
        return db - da;
      });
  }, [overdueRecords]);

  const pagedOverdue = useMemo(() => {
    const start = (overduePage - 1) * PAGE_SIZE;
    return sortedOverdue.slice(start, start + PAGE_SIZE);
  }, [sortedOverdue, overduePage]);

  const fireFlash = () => {
    setFlashClass('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashClass('success-flash'));
    });
  };

  /* 标记已缴 */
  const onMarkPaid = (fine) => {
    setMarkingId(fine.id);
    try {
      fineService.markPaid(fine.id);
      toast.success(`已标记罚款 ¥${Number(fine.amount).toFixed(2)} 为已缴`);
      fireFlash();
      loadData();
    } catch (err) {
      toast.error(err?.message || '操作失败');
    } finally {
      setMarkingId(null);
    }
  };

  /* 消除逾期警告 */
  const openClearModal = (record) => {
    setClearTarget(record);
    setClearReason('');
  };
  const closeClearModal = () => {
    if (clearing) return;
    setClearTarget(null);
    setClearReason('');
  };
  const submitClear = () => {
    if (!clearTarget) return;
    if (!clearReason.trim()) {
      toast.error('请填写消除原因');
      return;
    }
    setClearing(true);
    try {
      borrowService.clearOverdueWarning(clearTarget.id, clearReason.trim());
      toast.success('已消除该借阅的逾期警告');
      setClearing(false);
      setClearTarget(null);
      setClearReason('');
      fireFlash();
      loadData();
    } catch (err) {
      toast.error(err?.message || '消除失败');
      setClearing(false);
    }
  };

  const overdueDays = (dueDate) => Math.max(0, diffDays(dueDate, today()));

  const fineColumns = [
    {
      title: '学生',
      dataKey: 'userId',
      render: (v) => <span style={{ fontWeight: 600 }}>{getStudentName(v)}</span>,
    },
    {
      title: '图书',
      dataKey: 'borrowRecordId',
      render: (v) => {
        const book = getBookByBorrowId(v);
        return book ? (
          <span title={book.title}>{book.title}</span>
        ) : (
          <span style={{ color: 'var(--color-text-light)' }}>（图书已下架）</span>
        );
      },
    },
    {
      title: '逾期天数',
      dataKey: 'days',
      align: 'center',
      render: (v) => `${v || 0} 天`,
    },
    {
      title: '罚款金额',
      dataKey: 'amount',
      align: 'center',
      render: (v, row) =>
        row.status === 'unpaid' ? (
          <span style={{ color: 'var(--color-danger)', fontWeight: 700 }}>
            ¥{Number(v || 0).toFixed(2)}
          </span>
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
          {v || '-'}
        </span>
      ),
    },
    {
      title: '缴款日期',
      dataKey: 'paidDate',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {v || '-'}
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
            variant="primary"
            loading={markingId === row.id}
            onClick={() => onMarkPaid(row)}
          >
            标记已缴
          </Button>
        ),
    },
  ];

  const overdueColumns = [
    {
      title: '学生',
      dataKey: 'userId',
      render: (v) => <span style={{ fontWeight: 600 }}>{getStudentName(v)}</span>,
    },
    {
      title: '图书',
      dataKey: 'bookId',
      render: (v) =>
        bookMap[v] ? (
          <span title={bookMap[v].title}>{bookMap[v].title}</span>
        ) : (
          <span style={{ color: 'var(--color-text-light)' }}>（图书已下架）</span>
        ),
    },
    {
      title: '借出日期',
      dataKey: 'borrowDate',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {formatDate(v)}
        </span>
      ),
    },
    {
      title: '应还日期',
      dataKey: 'dueDate',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {formatDate(v)}
        </span>
      ),
    },
    {
      title: '逾期天数',
      align: 'center',
      render: (_v, row) => (
        <span style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
          {overdueDays(row.dueDate)} 天
        </span>
      ),
    },
    {
      title: '警告状态',
      dataKey: 'overdueCleared',
      align: 'center',
      render: (v) =>
        v ? (
          <Badge variant="info">已消除</Badge>
        ) : (
          <Badge variant="danger">警告中</Badge>
        ),
    },
    {
      title: '操作',
      dataKey: 'actions',
      render: (_v, row) =>
        row.overdueCleared ? (
          <span style={{ color: 'var(--color-text-light)' }}>已消除</span>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => openClearModal(row)}>
            消除逾期警告
          </Button>
        ),
    },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{FM_STYLE}</style>

      {/* 顶部统计 */}
      <div className="fm-stats">
        <StatCard icon="💰" value={fineStats.total} title="罚款总数" />
        <StatCard
          icon="⏳"
          value={`¥${fineStats.unpaidAmount.toFixed(2)}`}
          title="未缴金额合计"
        />
        <StatCard
          icon="✅"
          value={`¥${fineStats.paidAmount.toFixed(2)}`}
          title="已缴金额合计"
        />
        <StatCard icon="⚠️" value={sortedOverdue.length} title="逾期借阅" />
      </div>

      {/* Tab 切换 */}
      <div className="fm-tabs">
        <button
          className={`fm-tab ${tab === 'fines' ? 'fm-tab--active' : ''}`}
          onClick={() => setTab('fines')}
        >
          罚款记录
          <span className="fm-tab__count">{fines.length}</span>
        </button>
        <button
          className={`fm-tab ${tab === 'overdue' ? 'fm-tab--active' : ''}`}
          onClick={() => setTab('overdue')}
        >
          逾期借阅
          <span className="fm-tab__count">{sortedOverdue.length}</span>
        </button>
      </div>

      {tab === 'fines' ? (
        <>
          <Card>
            <div className="fm-filter">
              <div style={{ width: 200 }}>
                <Select
                  label="状态筛选"
                  value={statusFilter}
                  options={FINE_STATUS_OPTIONS}
                  onChange={(v) => {
                    setStatusFilter(v);
                    setFinePage(1);
                  }}
                />
              </div>
              {statusFilter !== 'all' && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setStatusFilter('all');
                    setFinePage(1);
                  }}
                >
                  重置
                </Button>
              )}
            </div>
          </Card>
          <Card bodyFlush className={flashClass}>
            <Table
              columns={fineColumns}
              data={pagedFines}
              rowKey="id"
              emptyText={loading ? '加载中...' : '暂无罚款记录'}
            />
            <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
              <Pagination
                current={finePage}
                total={filteredFines.length}
                pageSize={PAGE_SIZE}
                onChange={setFinePage}
              />
            </div>
          </Card>
        </>
      ) : (
        <Card bodyFlush className={flashClass}>
          <Table
            columns={overdueColumns}
            data={pagedOverdue}
            rowKey="id"
            emptyText={loading ? '加载中...' : '暂无逾期借阅记录'}
          />
          <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
            <Pagination
              current={overduePage}
              total={sortedOverdue.length}
              pageSize={PAGE_SIZE}
              onChange={setOverduePage}
            />
          </div>
        </Card>
      )}

      {/* 消除逾期警告弹窗 */}
      <Modal
        open={!!clearTarget}
        title="消除逾期警告"
        onClose={closeClearModal}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={closeClearModal} disabled={clearing}>
              取消
            </Button>
            <Button variant="primary" loading={clearing} onClick={submitClear}>
              确认消除
            </Button>
          </>
        }
      >
        {clearTarget && (
          <div className="fm-clear">
            <div className="fm-clear__row">
              <span className="fm-clear__label">学生：</span>
              <span className="fm-clear__value">
                {getStudentName(clearTarget.userId)}
              </span>
            </div>
            <div className="fm-clear__row">
              <span className="fm-clear__label">图书：</span>
              <span className="fm-clear__value">
                {bookMap[clearTarget.bookId]?.title || '（图书已下架）'}
              </span>
            </div>
            <div className="fm-clear__row">
              <span className="fm-clear__label">应还日期：</span>
              <span className="fm-clear__value">
                {formatDate(clearTarget.dueDate)}
              </span>
            </div>
            <div className="fm-clear__row">
              <span className="fm-clear__label">已逾期：</span>
              <span className="fm-clear__value" style={{ color: 'var(--color-danger)' }}>
                {overdueDays(clearTarget.dueDate)} 天
              </span>
            </div>
            <Input
              label="消除原因 *"
              placeholder="请填写消除该逾期警告的原因（如：管理员核实、特殊情况等）"
              value={clearReason}
              onChange={(e) => setClearReason(e.target.value)}
            />
            <div className="fm-clear__tip">
              消除后该借阅记录将标记为「已消除警告」，但图书仍需归还，逾期天数与罚款记录保留。
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const FM_STYLE = `
.fm-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-md);
}
@media (max-width: 760px) {
  .fm-stats { grid-template-columns: repeat(2, 1fr); }
}
.fm-tabs {
  display: flex;
  gap: var(--space-xs);
  border-bottom: 1px solid var(--color-border-light, var(--color-border));
}
.fm-tab {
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
.fm-tab:hover { color: var(--color-text); }
.fm-tab--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: 600;
}
.fm-tab__count {
  display: inline-block;
  padding: 0 7px;
  font-size: 12px;
  line-height: 18px;
  color: var(--color-text-secondary);
  background: var(--color-bg-muted, #f1f5f9);
  border-radius: var(--radius-full, 999px);
}
.fm-filter {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  align-items: flex-end;
}
.fm-clear { display: flex; flex-direction: column; gap: var(--space-md); }
.fm-clear__row { font-size: 14px; display: flex; gap: 8px; }
.fm-clear__label { color: var(--color-text-secondary); flex-shrink: 0; }
.fm-clear__value { color: var(--color-text); font-weight: 500; }
.fm-clear__tip {
  font-size: 12.5px;
  color: var(--color-text-light);
  background: var(--color-bg-soft, #f8fafc);
  padding: 10px 12px;
  border-radius: 8px;
  line-height: 1.6;
}
`;
