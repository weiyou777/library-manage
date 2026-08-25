import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Table,
  Badge,
  Pagination,
  StatCard,
  useToast,
} from '../../components/ui/index.js';
import * as borrowService from '../../services/borrowService.js';
import * as bookService from '../../services/bookService.js';
import * as userService from '../../services/userService.js';
import { formatDate } from '../../utils/date.js';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'borrowing', label: '在借' },
  { value: 'returned', label: '已还' },
];

export default function BorrowRecords() {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);

  const [statusFilter, setStatusFilter] = useState('all');
  const [studentKw, setStudentKw] = useState('');
  const [bookKw, setBookKw] = useState('');
  const [appliedStudent, setAppliedStudent] = useState('');
  const [appliedBook, setAppliedBook] = useState('');
  const [page, setPage] = useState(1);

  const fetchRecords = () => {
    setLoading(true);
    try {
      const list = borrowService.getBorrowRecords();
      list.sort((a, b) => (b.borrowDate || '').localeCompare(a.borrowDate || ''));
      setRecords(list);
      setPage(1);
    } catch (err) {
      toast.error(err?.message || '加载借阅记录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* 关联映射：一次性载入用户 / 图书 */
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

  /* 多条件筛选：状态 + 学生关键词 + 图书关键词 */
  const filtered = useMemo(() => {
    let list = records;
    if (statusFilter !== 'all') list = list.filter((r) => r.status === statusFilter);
    const sk = appliedStudent.trim().toLowerCase();
    if (sk) {
      list = list.filter((r) => {
        const u = userMap[r.userId];
        return [u?.name, u?.studentNo, u?.username].some((f) =>
          (f || '').toLowerCase().includes(sk)
        );
      });
    }
    const bk = appliedBook.trim().toLowerCase();
    if (bk) {
      list = list.filter((r) => {
        const b = bookMap[r.bookId];
        return [b?.title, b?.author].some((f) =>
          (f || '').toLowerCase().includes(bk)
        );
      });
    }
    return list;
  }, [records, statusFilter, appliedStudent, appliedBook, userMap, bookMap]);

  const stats = useMemo(
    () => ({
      total: records.length,
      borrowing: records.filter((r) => r.status === 'borrowing').length,
      returned: records.filter((r) => r.status === 'returned').length,
      overdue: records.filter((r) => r.overdue).length,
    }),
    [records]
  );

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const onSearch = () => {
    setAppliedStudent(studentKw);
    setAppliedBook(bookKw);
    setPage(1);
  };

  const onReset = () => {
    setStatusFilter('all');
    setStudentKw('');
    setAppliedStudent('');
    setBookKw('');
    setAppliedBook('');
    setPage(1);
  };

  const hasFilter =
    statusFilter !== 'all' || appliedStudent !== '' || appliedBook !== '';

  const columns = [
    {
      title: '学生',
      dataKey: 'userId',
      render: (v) => {
        const u = userMap[v];
        if (!u) {
          return <span style={{ color: 'var(--color-text-light)' }}>未知学生</span>;
        }
        return (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600 }}>{u.name || '-'}</span>
            <span style={{ fontSize: 12, color: 'var(--color-text-light)' }}>
              {u.studentNo || u.username || ''}
            </span>
          </div>
        );
      },
    },
    {
      title: '图书',
      dataKey: 'bookId',
      render: (v) =>
        bookMap[v] ? (
          <span title={bookMap[v].title}>{bookMap[v].title}</span>
        ) : (
          <span style={{ color: 'var(--color-text-light)' }}>（已下架）</span>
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
      title: '归还日期',
      dataKey: 'returnDate',
      render: (v) =>
        v ? (
          <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
            {formatDate(v)}
          </span>
        ) : (
          <span style={{ color: 'var(--color-text-light)' }}>—</span>
        ),
    },
    {
      title: '状态',
      dataKey: 'status',
      align: 'center',
      render: (v) =>
        v === 'borrowing' ? (
          <Badge variant="info">在借</Badge>
        ) : (
          <Badge variant="success">已还</Badge>
        ),
    },
    {
      title: '是否逾期',
      dataKey: 'overdue',
      align: 'center',
      render: (v) =>
        v ? (
          <Badge variant="danger">逾期</Badge>
        ) : (
          <Badge variant="success">否</Badge>
        ),
    },
    {
      title: '续借次数',
      dataKey: 'renewCount',
      align: 'center',
      render: (v) => `${v || 0} 次`,
    },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      {/* 顶部统计 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 'var(--space-md)',
        }}
      >
        <StatCard icon="📚" value={stats.total} title="借阅总数" />
        <StatCard icon="📖" value={stats.borrowing} title="在借中" />
        <StatCard icon="📥" value={stats.returned} title="已归还" />
        <StatCard icon="⚠️" value={stats.overdue} title="含逾期" />
      </div>

      {/* 筛选栏 */}
      <Card>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-md)',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ width: 180 }}>
            <Select
              label="状态"
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            />
          </div>
          <div style={{ flex: '1 1 220px', minWidth: 200 }}>
            <Input
              label="学生关键词"
              prefix={<span>🔍</span>}
              placeholder="按姓名 / 学号 / 用户名"
              value={studentKw}
              onChange={(e) => setStudentKw(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearch();
              }}
            />
          </div>
          <div style={{ flex: '1 1 220px', minWidth: 200 }}>
            <Input
              label="图书关键词"
              prefix={<span>🔍</span>}
              placeholder="按书名 / 作者"
              value={bookKw}
              onChange={(e) => setBookKw(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearch();
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)', alignSelf: 'flex-end' }}>
            <Button variant="secondary" onClick={onSearch}>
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

      {/* 借阅记录表（只读监督） */}
      <Card bodyFlush>
        <Table
          columns={columns}
          data={paged}
          rowKey="id"
          emptyText={loading ? '加载中...' : '暂无借阅记录'}
        />
        <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
          <Pagination
            current={page}
            total={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </div>
      </Card>
    </div>
  );
}
