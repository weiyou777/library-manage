import { useCallback, useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Button, Card, Table, Badge, Select, EmptyState, useToast } from '../../components/ui';
import * as statsService from '../../services/statsService.js';

/* 图表配色 */
const CHART_COLORS = [
  '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6',
  '#8b5cf6', '#06b6d4', '#f43f5e', '#84cc16', '#a855f7',
  '#14b8a6', '#fb7185',
];

const TOOLTIP_STYLE = {
  background: 'rgba(15, 18, 40, 0.92)',
  border: '1px solid var(--glass-border)',
  borderRadius: 10,
  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
  fontSize: 13,
  color: '#eef2ff',
};

const AXIS_TICK = { fontSize: 12, fill: '#64748b' };

const RANGE_OPTIONS = [
  { value: '7', label: '近 7 天' },
  { value: '14', label: '近 14 天' },
  { value: '30', label: '近 30 天' },
];

function ChartLoading({ height = 300 }) {
  return (
    <div style={{ height, display: 'grid', placeItems: 'center' }}>
      <EmptyState icon="⏳" text="加载中..." />
    </div>
  );
}

function ChartEmpty({ height = 300, text = '暂无数据' }) {
  return (
    <div style={{ height, display: 'grid', placeItems: 'center' }}>
      <EmptyState text={text} />
    </div>
  );
}

function truncate(str, n = 7) {
  if (!str) return '';
  return str.length > n ? `${str.slice(0, n)}…` : str;
}

function SectionTitle({ children }) {
  return (
    <h3
      style={{
        margin: '0 0 var(--space-md)',
        fontSize: 16,
        fontWeight: 700,
        color: 'var(--color-text)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <span
        style={{
          width: 4,
          height: 16,
          background: 'var(--gradient-primary)',
          borderRadius: 2,
          flexShrink: 0,
        }}
      />
      {children}
    </h3>
  );
}

export default function Stats() {
  const toast = useToast();

  const [range, setRange] = useState(7);
  const [trend, setTrend] = useState([]);
  const [popular, setPopular] = useState([]);
  const [readers, setReaders] = useState([]);
  const [inventory, setInventory] = useState({
    categoryDistribution: [],
    zeroStock: [],
    lowBorrow: [],
  });

  const [loading, setLoading] = useState(true);
  const [trendLoading, setTrendLoading] = useState(false);

  /* 一次性加载非时间维度数据 */
  const loadBase = useCallback(() => {
    setLoading(true);
    try {
      setPopular(statsService.getPopularBooks(10));
      setReaders(statsService.getActiveReaders(10));
      setInventory(statsService.getInventoryAnalysis());
    } catch (err) {
      toast.error(err.message || '加载统计数据失败');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  /* 趋势随时间范围变化 */
  const loadTrend = useCallback(
    (days) => {
      setTrendLoading(true);
      try {
        setTrend(statsService.getBorrowTrend(days));
      } catch (err) {
        toast.error(err.message || '加载趋势数据失败');
      } finally {
        setTrendLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    loadTrend(range);
  }, [loadTrend, range]);

  const handleRefresh = () => {
    loadBase();
    loadTrend(range);
  };

  /* 活跃读者表格列 */
  const readerColumns = [
    {
      title: '排名',
      dataKey: 'rank',
      width: 72,
      align: 'center',
      render: (_v, _row, idx) => {
        const medals = ['🥇', '🥈', '🥉'];
        return (
          <span style={{ fontWeight: 700 }}>
            {medals[idx] || `#${idx + 1}`}
          </span>
        );
      },
    },
    {
      title: '姓名',
      dataKey: 'name',
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>{v}</div>
          {row.studentNo && (
            <div style={{ fontSize: 12, color: 'var(--color-text-light)' }}>
              {row.studentNo}
            </div>
          )}
        </div>
      ),
    },
    {
      title: '院系',
      dataKey: 'college',
      render: (v) => (
        <span style={{ color: 'var(--color-text-secondary)' }}>{v || '-'}</span>
      ),
    },
    {
      title: '借阅次数',
      dataKey: 'borrowCount',
      align: 'center',
      render: (v) => (
        <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{v}</span>
      ),
    },
  ];

  /* 零库存预警表格列 */
  const zeroStockColumns = [
    {
      title: '书名',
      dataKey: 'title',
      render: (v) => <span style={{ fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '作者',
      dataKey: 'author',
      render: (v) => (
        <span style={{ color: 'var(--color-text-secondary)' }}>{v || '-'}</span>
      ),
    },
    { title: '馆藏', dataKey: 'totalCount', align: 'center' },
    {
      title: '借阅次数',
      dataKey: 'borrowCount',
      align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>{v || 0}</span>,
    },
    {
      title: '可借',
      dataKey: 'availableCount',
      align: 'center',
      render: () => <Badge variant="danger">0 可借</Badge>,
    },
  ];

  /* 低借阅清单表格列 */
  const lowBorrowColumns = [
    {
      title: '书名',
      dataKey: 'title',
      render: (v) => <span style={{ fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '作者',
      dataKey: 'author',
      render: (v) => (
        <span style={{ color: 'var(--color-text-secondary)' }}>{v || '-'}</span>
      ),
    },
    {
      title: '借阅次数',
      dataKey: 'borrowCount',
      align: 'center',
      render: (v) => {
        const n = v || 0;
        return n === 0 ? (
          <Badge variant="danger">0 次</Badge>
        ) : (
          <Badge variant="warning">{n} 次</Badge>
        );
      },
    },
    {
      title: '可借',
      dataKey: 'availableCount',
      align: 'center',
      render: (v) => <span>{v ?? 0}</span>,
    },
  ];

  const displayPopular = [...popular].reverse(); // Top1 显示在顶部
  const pieData = inventory.categoryDistribution || [];
  const zeroStockData = inventory.zeroStock || [];
  const lowBorrowData = inventory.lowBorrow || [];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      {/* 顶部控制栏 */}
      <Card>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 'var(--space-md)',
          }}
        >
          <div style={{ minWidth: 200 }}>
            <Select
              label="时间范围"
              value={String(range)}
              options={RANGE_OPTIONS}
              onChange={(v) => setRange(Number(v))}
            />
          </div>
          <Button
            variant="secondary"
            icon={<span>🔄</span>}
            onClick={handleRefresh}
            loading={loading || trendLoading}
          >
            刷新数据
          </Button>
          <div
            style={{
              marginLeft: 'auto',
              color: 'var(--color-text-light)',
              fontSize: 13,
            }}
          >
            数据更新于 {new Date().toLocaleString('zh-CN')}
          </div>
        </div>
      </Card>

      {/* ========= 借阅统计区 ========= */}
      <SectionTitle>借阅统计</SectionTitle>

      {/* 借阅趋势 */}
      <Card title="借阅趋势图">
        {trendLoading ? (
          <ChartLoading />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trend} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="statGradBorrow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.55} />
                </linearGradient>
                <linearGradient id="statGradReturn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#34d399" stopOpacity={0.55} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(148,163,184,0.18)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => (v ? v.slice(5) : '')}
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={{ stroke: 'rgba(148,163,184,0.3)' }}
              />
              <YAxis
                allowDecimals={false}
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={(v) => `日期：${v}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="borrow"
                name="借出"
                stroke="url(#statGradBorrow)"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="return"
                name="归还"
                stroke="url(#statGradReturn)"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* 热门图书 + 活跃读者 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
          gap: 'var(--space-lg)',
        }}
      >
        <Card title="热门图书 Top 10">
          {loading ? (
            <ChartLoading />
          ) : popular.length === 0 ? (
            <ChartEmpty text="暂无借阅数据" />
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={displayPopular}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.18)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="title"
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={100}
                  tickFormatter={(v) => truncate(v, 7)}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: 'rgba(99,102,241,0.06)' }}
                />
                <Bar
                  dataKey="borrowCount"
                  name="借阅次数"
                  radius={[0, 6, 6, 0]}
                  barSize={14}
                >
                  {displayPopular.map((b, i) => (
                    <Cell key={b.id} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="活跃读者排行 Top 10" bodyFlush>
          <Table
            columns={readerColumns}
            data={readers}
            rowKey="userId"
            emptyText={loading ? '加载中...' : '暂无读者数据'}
          />
        </Card>
      </div>

      {/* ========= 库存分析区 ========= */}
      <SectionTitle>库存分析</SectionTitle>

      {/* 分类分布 + 零库存预警 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
          gap: 'var(--space-lg)',
        }}
      >
        <Card title="分类馆藏分布">
          {loading ? (
            <ChartLoading />
          ) : pieData.length === 0 ? (
            <ChartEmpty text="暂无分类数据" />
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="totalCount"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={2}
                  labelLine={false}
                  label={(entry) =>
                    entry.percent > 0.04
                      ? `${(entry.percent * 100).toFixed(0)}%`
                      : ''
                  }
                >
                  {pieData.map((c, i) => (
                    <Cell
                      key={c.categoryId}
                      fill={CHART_COLORS[i % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [`${value} 册`, name]}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12 }}
                  formatter={(value) => truncate(value, 10)}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="零库存预警" bodyFlush>
          <Table
            columns={zeroStockColumns}
            data={zeroStockData}
            rowKey="id"
            emptyText={loading ? '加载中...' : '暂无零库存图书 🎉'}
          />
        </Card>
      </div>

      {/* 低借阅图书清单 */}
      <Card title="低借阅图书清单（借阅次数 &lt; 5）" bodyFlush>
        <Table
          columns={lowBorrowColumns}
          data={lowBorrowData}
          rowKey="id"
          emptyText={loading ? '加载中...' : '暂无低借阅图书'}
        />
      </Card>
    </div>
  );
}
