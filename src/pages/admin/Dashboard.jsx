import { useCallback, useEffect, useState, Component } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Button, Card, StatCard, EmptyState, useToast } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import * as statsService from '../../services/statsService.js';

/* 图表配色（与主题色协调） */
const CHART_COLORS = [
  '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6',
  '#8b5cf6', '#06b6d4', '#f43f5e', '#84cc16', '#a855f7',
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

const QUICK_ACTIONS = [
  { icon: '📚', label: '图书管理', path: '/admin/books' },
  { icon: '👥', label: '读者管理', path: '/admin/readers' },
  { icon: '🛒', label: '采购入库', path: '/admin/purchases' },
  { icon: '📋', label: '借阅记录', path: '/admin/borrow-records' },
  { icon: '🪑', label: '自习室管理', path: '/admin/study-room' },
  { icon: '📈', label: '统计报表', path: '/admin/stats' },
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

function truncate(str, n = 6) {
  if (!str) return '';
  return str.length > n ? `${str.slice(0, n)}…` : str;
}

/**
 * 错误边界 - 捕获渲染异常，避免整个仪表盘白屏
 * 出错时显示友好提示与重试按钮，并记录错误堆栈便于诊断
 */
class DashboardErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '', stack: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || '未知错误',
      stack: error?.stack || '',
    };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('[Dashboard] 渲染异常：', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '', stack: '' });
    // 触发父级重新加载数据
    if (this.props.onReset) this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="glass" style={{ padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>⚠️</div>
          <h3 style={{ margin: '0 0 6px', color: 'var(--color-text)' }}>
            仪表盘加载失败
          </h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 13, margin: '0 0 8px' }}>
            {this.state.message}
          </p>
          {this.state.stack && (
            <details
              style={{
                textAlign: 'left',
                margin: '0 auto 16px',
                maxWidth: 600,
                color: 'var(--color-text-light)',
                fontSize: 11,
              }}
            >
              <summary style={{ cursor: 'pointer', color: 'var(--color-text-secondary)' }}>
                查看错误详情
              </summary>
              <pre
                style={{
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  background: 'rgba(0,0,0,0.3)',
                  padding: 10,
                  borderRadius: 8,
                  marginTop: 8,
                }}
              >
                {this.state.stack}
              </pre>
            </details>
          )}
          <div style={{ display: 'inline-flex', gap: 8 }}>
            <Button variant="primary" onClick={this.handleReset}>
              重试
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                if (typeof localStorage !== 'undefined') {
                  localStorage.removeItem('lms_dbVersion');
                  localStorage.removeItem('lms_initialized');
                }
                window.location.reload();
              }}
            >
              重置数据并刷新
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Dashboard() {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [stats, setStats] = useState(null);
  const [trend, setTrend] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trendDays, setTrendDays] = useState(7);
  const [popularLimit, setPopularLimit] = useState(5);

  const loadAll = useCallback(() => {
    setLoading(true);
    try {
      setStats(statsService.getDashboardStats());
      setTrend(statsService.getBorrowTrend(trendDays));
      setPopular(statsService.getPopularBooks(popularLimit));
    } catch (err) {
      toast.error(err.message || '加载仪表盘数据失败');
    } finally {
      setLoading(false);
    }
  }, [trendDays, popularLimit, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  /* 反转使 Top1 显示在条形图顶部 */
  const displayPopular = [...popular].reverse();
  const noStats = loading || !stats;

  return (
    <DashboardErrorBoundary onReset={loadAll}>
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      {/* 欢迎栏 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-md)',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              color: 'var(--color-text)',
            }}
          >
            你好，{user?.name || '管理员'} 👋
          </h2>
          <p
            style={{
              margin: '4px 0 0',
              color: 'var(--color-text-secondary)',
              fontSize: 13,
            }}
          >
            欢迎回到图书馆管理后台，这是今日运营概览。
          </p>
        </div>
        <Button
          variant="secondary"
          icon={<span>🔄</span>}
          onClick={loadAll}
          loading={loading}
        >
          刷新
        </Button>
      </div>

      {/* 概览统计卡片 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))',
          gap: 'var(--space-md)',
        }}
      >
        <StatCard
          icon="📚"
          title="馆藏图书"
          value={noStats ? '—' : stats.totalBookCopies}
          trend={noStats ? null : `${stats.totalBookKinds} 种`}
        />
        <StatCard
          icon="📖"
          title="在借数量"
          value={noStats ? '—' : stats.borrowingCount}
        />
        <StatCard
          icon="⏰"
          title="逾期数量"
          value={noStats ? '—' : stats.overdueCount}
        />
        <StatCard
          icon="📥"
          title="今日借出"
          value={noStats ? '—' : stats.todayBorrow}
        />
        <StatCard
          icon="📤"
          title="今日归还"
          value={noStats ? '—' : stats.todayReturn}
        />
        <StatCard
          icon="🪑"
          title="自习室使用率"
          value={noStats ? '—' : `${stats.seatUsageRate}%`}
          trend={noStats ? null : `${stats.seatOccupied}/${stats.seatTotal} 座`}
        />
      </div>

      {/* 图表区：借阅趋势 + 热门图书 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)',
          gap: 'var(--space-lg)',
        }}
      >
        {/* 借阅趋势折线图 */}
        <Card
          title="借阅趋势"
          extra={
            <div style={{ display: 'inline-flex', gap: 4 }}>
              {[7, 14].map((d) => (
                <Button
                  key={d}
                  size="sm"
                  variant={trendDays === d ? 'primary' : 'ghost'}
                  onClick={() => setTrendDays(d)}
                >
                  近 {d} 天
                </Button>
              ))}
            </div>
          }
        >
          {loading ? (
            <ChartLoading />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={trend}
                margin={{ top: 8, right: 16, left: -8, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradBorrow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.55} />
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
                  stroke="url(#gradBorrow)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="return"
                  name="归还"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* 热门图书横向条形图 */}
        <Card
          title="热门图书排行"
          extra={
            <div style={{ display: 'inline-flex', gap: 4 }}>
              {[5, 10].map((n) => (
                <Button
                  key={n}
                  size="sm"
                  variant={popularLimit === n ? 'primary' : 'ghost'}
                  onClick={() => setPopularLimit(n)}
                >
                  Top {n}
                </Button>
              ))}
            </div>
          }
        >
          {loading ? (
            <ChartLoading />
          ) : popular.length === 0 ? (
            <ChartEmpty text="暂无借阅数据" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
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
                  width={96}
                  tickFormatter={(v) => truncate(v, 6)}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: 'rgba(99,102,241,0.06)' }}
                />
                <Bar
                  dataKey="borrowCount"
                  name="借阅次数"
                  radius={[0, 6, 6, 0]}
                  barSize={16}
                >
                  {displayPopular.map((b, i) => (
                    <Cell key={b.id} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* 快捷操作入口 */}
      <Card title="快捷操作">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))',
            gap: 'var(--space-md)',
          }}
        >
          {QUICK_ACTIONS.map((a) => (
            <Button
              key={a.path}
              variant="secondary"
              icon={<span style={{ fontSize: 22 }}>{a.icon}</span>}
              onClick={() => navigate(a.path)}
              style={{
                height: 76,
                flexDirection: 'column',
                gap: 6,
                justifyContent: 'center',
              }}
            >
              {a.label}
            </Button>
          ))}
        </div>
      </Card>
    </div>
    </DashboardErrorBoundary>
  );
}
