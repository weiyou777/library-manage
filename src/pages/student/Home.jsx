import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Badge,
  EmptyState,
  useToast,
} from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import * as borrowService from '../../services/borrowService.js';
import * as fineService from '../../services/fineService.js';
import * as notificationService from '../../services/notificationService.js';
import * as reservationService from '../../services/reservationService.js';
import * as bookService from '../../services/bookService.js';
import * as userService from '../../services/userService.js';
import { formatDate, today, diffDays } from '../../utils/date.js';

const DEFAULT_COVER = 'linear-gradient(135deg, #667eea, #764ba2)';
const DUE_SOON_DAYS = 3;

/* 会员等级 → Badge 配色 */
const LEVEL_VARIANT = {
  gold: 'warning',
  silver: 'info',
  bronze: 'success',
};
const LEVEL_FALLBACK_NAME = { gold: '黄金会员', silver: '白银会员', bronze: '青铜会员' };

/* 通知类型元信息（与 Notifications 页保持一致） */
const NTF_META = {
  overdue: { label: '逾期通知', icon: '⏰', color: '#dc2626' },
  'seat-warning': { label: '占座警告', icon: '⚠️', color: '#ea580c' },
  'book-available': { label: '到书通知', icon: '📚', color: '#16a34a' },
  'feedback-reply': { label: '反馈回复', icon: '💬', color: '#2563eb' },
};

/* 快捷入口磁贴 */
const QUICK_ACTIONS = [
  { key: 'search', icon: '🔎', label: '检索图书', path: '/student/search', gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)' },
  { key: 'my-borrows', icon: '📚', label: '我的借阅', path: '/student/my-borrows', gradient: 'linear-gradient(135deg, #3b82f6, #06b6d4)' },
  { key: 'reservations', icon: '📌', label: '我的预约', path: '/student/reservations', gradient: 'linear-gradient(135deg, #ec4899, #f97316)' },
  { key: 'study-room', icon: '🪑', label: '自习室', path: '/student/study-room', gradient: 'linear-gradient(135deg, #10b981, #14b8a6)' },
  { key: 'fines', icon: '💰', label: '我的罚款', path: '/student/fines', gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
  { key: 'feedback', icon: '📨', label: '反馈中心', path: '/student/feedback', gradient: 'linear-gradient(135deg, #8b5cf6, #ec4899)' },
  { key: 'notifications', icon: '🔔', label: '通知中心', path: '/student/notifications', gradient: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
];

const WEEK_CN = ['日', '一', '二', '三', '四', '五', '六'];

function getWeekdayCN(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  return WEEK_CN[d.getDay()] ?? '';
}

function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return formatDate(iso);
  const y = d.getFullYear();
  const M = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${M}-${day} ${h}:${m}`;
}

export default function Home() {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [borrowing, setBorrowing] = useState([]);
  const [fines, setFines] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [reservations, setReservations] = useState([]);

  /* 汇总加载所有首页数据：先刷新逾期状态，再并行拉取 */
  const loadData = useCallback(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      borrowService.checkOverdue();
      setBorrowing(borrowService.getMyBorrowing(user.id));
      setFines(fineService.getMyFines(user.id));
      setNotifications(notificationService.getNotifications(user.id));
      setReservations(reservationService.getMyReservations(user.id));
    } catch (err) {
      toast.error(err?.message || '加载首页数据失败');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /* 图书信息映射 */
  const bookMap = useMemo(() => {
    const m = {};
    borrowing.forEach((r) => {
      if (m[r.bookId]) return;
      const b = bookService.getBookById(r.bookId);
      if (b) m[r.bookId] = b;
    });
    return m;
  }, [borrowing]);

  /* 概览统计 */
  const stats = useMemo(() => {
    const overdue = borrowing.filter((r) => r.overdue).length;
    const dueSoon = borrowing.filter((r) => {
      if (r.overdue) return false;
      const left = diffDays(today(), r.dueDate);
      return left >= 0 && left <= DUE_SOON_DAYS;
    }).length;
    const unpaidFines = fines.filter((f) => f.status === 'unpaid');
    const unread = notifications.filter((n) => !n.isRead);
    const waitingReservations = reservations.filter((r) => r.status === 'waiting');
    return {
      borrowing: borrowing.length,
      dueSoon,
      overdue,
      unpaidFines: unpaidFines.length,
      unread: unread.length,
      reservations: waitingReservations.length,
    };
  }, [borrowing, fines, notifications, reservations]);

  /* 我的在借预览：按应还日期升序，取前 3 */
  const borrowingPreview = useMemo(() => {
    return borrowing
      .slice()
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
      .slice(0, 3);
  }, [borrowing]);

  /* 最新通知预览：未读优先，取前 3 */
  const notificationPreview = useMemo(() => {
    return notifications
      .slice()
      .sort((a, b) => {
        if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
        return (b.createDate || '').localeCompare(a.createDate || '');
      })
      .slice(0, 3);
  }, [notifications]);

  /* 会员等级信息 */
  const levelInfo = useMemo(() => {
    const level = user?.memberLevel;
    if (!level) return { name: '普通用户', variant: 'info' };
    const cfg = userService.getMemberLevelConfig(level);
    const name = cfg?.name || LEVEL_FALLBACK_NAME[level] || '普通用户';
    const variant = LEVEL_VARIANT[level] || 'info';
    return { name, variant };
  }, [user]);

  const todayStr = today();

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

  const goBorrows = () => navigate('/student/my-borrows');
  const goNotifications = () => navigate('/student/notifications');
  const goBookDetail = (bookId) => navigate(`/student/book/${bookId}`);

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{HOME_STYLE}</style>

      {/* 欢迎区 */}
      <div className="home-hero glass">
        <div className="home-hero__avatar">
          {(user?.name || '?').slice(0, 1)}
        </div>
        <div className="home-hero__main">
          <div className="home-hero__greeting">
            你好，{user?.name || '同学'} <span className="home-hero__wave">👋</span>
          </div>
          <div className="home-hero__sub">
            <Badge variant={levelInfo.variant} className="home-hero__level">
              {levelInfo.name}
            </Badge>
            <span className="home-hero__date">
              📅 {formatDate(todayStr)} 星期{getWeekdayCN(todayStr)}
            </span>
          </div>
        </div>
        <div className="home-hero__side">
          <div className="home-hero__side-value">{stats.borrowing}</div>
          <div className="home-hero__side-label">当前在借</div>
        </div>
      </div>

      {/* 概览卡片 */}
      <div className="home-stats">
        <HomeStat icon="📖" value={stats.borrowing} title="我的在借" onClick={goBorrows} />
        <HomeStat icon="⏰" value={stats.dueSoon} title="即将到期" onClick={goBorrows} tone="warning" />
        <HomeStat icon="⚠️" value={stats.overdue} title="已逾期" onClick={goBorrows} tone="danger" />
        <HomeStat icon="💰" value={stats.unpaidFines} title="待缴罚款" onClick={() => navigate('/student/fines')} tone="danger" />
        <HomeStat icon="🔔" value={stats.unread} title="未读通知" onClick={goNotifications} tone="info" />
        <HomeStat icon="📌" value={stats.reservations} title="我的预约" onClick={() => navigate('/student/reservations')} tone="accent" />
      </div>

      {/* 快捷操作 */}
      <div className="home-quick">
        {QUICK_ACTIONS.map((a) => (
          <button
            key={a.key}
            type="button"
            className="home-quick__tile"
            onClick={() => navigate(a.path)}
          >
            <span className="home-quick__icon" style={{ background: a.gradient }}>
              {a.icon}
            </span>
            <span className="home-quick__label">{a.label}</span>
          </button>
        ))}
      </div>

      {/* 在借预览 + 通知预览 */}
      <div className="home-dual">
        {/* 我的在借预览 */}
        <Card
          title="我的在借"
          extra={
            borrowing.length > 0 ? (
              <button type="button" className="home-link" onClick={goBorrows}>
                查看全部 →
              </button>
            ) : null
          }
        >
          {loading ? (
            <div className="home-loading">⏳ 正在加载借阅信息…</div>
          ) : borrowingPreview.length === 0 ? (
            <EmptyState
              icon="📭"
              text="您当前没有在借图书"
              action={
                <button
                  type="button"
                  className="btn btn-primary guide-pulse"
                  onClick={() => navigate('/student/search')}
                >
                  去检索图书
                </button>
              }
            />
          ) : (
            <div className="home-borrow-list">
              {borrowingPreview.map((r) => {
                const book = bookMap[r.bookId];
                return (
                  <div
                    key={r.id}
                    className={`home-borrow-item ${r.overdue ? 'home-borrow-item--overdue' : ''}`}
                  >
                    <div
                      className="home-borrow-item__cover"
                      style={{ background: book?.cover || DEFAULT_COVER }}
                      onClick={() => book && goBookDetail(book.id)}
                    >
                      {book?.title ? book.title.slice(0, 1) : '📖'}
                    </div>
                    <div className="home-borrow-item__main">
                      <div
                        className="home-borrow-item__title"
                        title={book?.title}
                        onClick={() => book && goBookDetail(book.id)}
                      >
                        {book?.title || '（图书已下架）'}
                      </div>
                      <div className="home-borrow-item__meta">
                        应还 {formatDate(r.dueDate)}
                      </div>
                    </div>
                    <div className="home-borrow-item__status">
                      {renderDueStatus(r)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* 最新通知预览 */}
        <Card
          title="最新通知"
          extra={
            notifications.length > 0 ? (
              <button type="button" className="home-link" onClick={goNotifications}>
                查看全部 →
              </button>
            ) : null
          }
        >
          {loading ? (
            <div className="home-loading">⏳ 正在加载通知…</div>
          ) : notificationPreview.length === 0 ? (
            <EmptyState icon="🔕" text="暂无通知" />
          ) : (
            <div className="home-ntf-list">
              {notificationPreview.map((n) => {
                const meta = NTF_META[n.type] || { label: '通知', icon: '🔔', color: 'var(--color-primary)' };
                return (
                  <div
                    key={n.id}
                    className={`home-ntf-item ${n.isRead ? 'home-ntf-item--read' : ''}`}
                    onClick={() => navigate('/student/notifications')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate('/student/notifications');
                      }
                    }}
                  >
                    <span
                      className="home-ntf-item__bar"
                      style={{ background: n.isRead ? 'transparent' : meta.color }}
                      aria-hidden
                    />
                    <span className="home-ntf-item__icon" aria-hidden>
                      {meta.icon}
                    </span>
                    <div className="home-ntf-item__main">
                      <div className="home-ntf-item__head">
                        <span className="home-ntf-item__title" title={n.title}>
                          {n.title}
                        </span>
                        {!n.isRead && <span className="home-ntf-item__dot" aria-label="未读" />}
                      </div>
                      <div className="home-ntf-item__time">
                        {formatDateTime(n.createDate)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* 紧凑统计磁贴（点击跳转） */
function HomeStat({ icon, value, title, onClick, tone = 'primary' }) {
  return (
    <button type="button" className={`home-stat home-stat--${tone}`} onClick={onClick}>
      <span className="home-stat__icon">{icon}</span>
      <span className="home-stat__main">
        <span className="home-stat__value">{value}</span>
        <span className="home-stat__title">{title}</span>
      </span>
    </button>
  );
}

const HOME_STYLE = `
/* 欢迎区 */
.home-hero {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
  padding: var(--space-lg) var(--space-xl);
  border-radius: var(--radius-lg);
  position: relative;
  overflow: hidden;
}
.home-hero::after {
  content: '';
  position: absolute;
  right: -60px;
  top: -60px;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: var(--gradient-primary);
  opacity: 0.12;
  pointer-events: none;
}
.home-hero__avatar {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-weight: 800;
  color: #fff;
  background: var(--gradient-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-glow);
}
.home-hero__main { flex: 1; min-width: 0; }
.home-hero__greeting {
  font-size: 22px;
  font-weight: 800;
  color: var(--color-text);
  line-height: 1.3;
}
.home-hero__wave { display: inline-block; }
.home-hero__sub {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-sm);
  margin-top: 8px;
}
.home-hero__level { font-size: 12.5px; }
.home-hero__date {
  font-size: 13.5px;
  color: var(--color-text-secondary);
}
.home-hero__side {
  text-align: center;
  padding: 8px 22px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.45);
  border: 1px solid var(--glass-border);
  flex-shrink: 0;
}
.home-hero__side-value {
  font-size: 28px;
  font-weight: 800;
  color: var(--color-primary-dark);
  line-height: 1.1;
}
.home-hero__side-label {
  font-size: 12px;
  color: var(--color-text-secondary);
}
@media (max-width: 620px) {
  .home-hero { flex-direction: column; text-align: center; align-items: center; }
  .home-hero__sub { justify-content: center; }
}

/* 概览统计磁贴 */
.home-stats {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: var(--space-md);
}
.home-stat {
  appearance: none;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: 14px 16px;
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--glass-shadow);
  cursor: pointer;
  text-align: left;
  transition: transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast);
}
.home-stat:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
  border-color: var(--color-primary-light);
}
.home-stat__icon {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  border-radius: var(--radius-md);
  background: var(--gradient-primary);
  color: #fff;
  box-shadow: var(--shadow-sm);
}
.home-stat--warning .home-stat__icon { background: linear-gradient(135deg, #f59e0b, #f97316); }
.home-stat--danger .home-stat__icon { background: linear-gradient(135deg, #ef4444, #ec4899); }
.home-stat--info .home-stat__icon { background: linear-gradient(135deg, #3b82f6, #0ea5e9); }
.home-stat--accent .home-stat__icon { background: linear-gradient(135deg, #ec4899, #8b5cf6); }
.home-stat__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.home-stat__value {
  font-size: 24px;
  font-weight: 800;
  color: var(--color-text);
  line-height: 1.1;
}
.home-stat__title {
  font-size: 12.5px;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
@media (max-width: 1100px) {
  .home-stats { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 560px) {
  .home-stats { grid-template-columns: repeat(2, 1fr); }
}

/* 快捷操作磁贴 */
.home-quick {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: var(--space-md);
}
.home-quick__tile {
  appearance: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 18px 10px;
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--glass-shadow);
  cursor: pointer;
  transition: transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast);
}
.home-quick__tile:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-lg);
  border-color: var(--color-primary-light);
}
.home-quick__icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #fff;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}
.home-quick__label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}
@media (max-width: 1100px) {
  .home-quick { grid-template-columns: repeat(4, 1fr); }
}
@media (max-width: 560px) {
  .home-quick { grid-template-columns: repeat(3, 1fr); }
}

/* 双栏预览 */
.home-dual {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: var(--space-lg);
  align-items: start;
}
@media (max-width: 980px) {
  .home-dual { grid-template-columns: 1fr; }
}

.home-loading {
  padding: 36px;
  text-align: center;
  color: var(--color-text-secondary);
  font-size: 14px;
}
.home-link {
  appearance: none;
  background: transparent;
  border: none;
  color: var(--color-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  transition: color var(--transition-fast);
}
.home-link:hover { color: var(--color-primary-dark); }

/* 在借预览列表 */
.home-borrow-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
.home-borrow-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid var(--color-border-light);
  transition: background var(--transition-fast), transform var(--transition-fast);
}
.home-borrow-item:hover {
  background: rgba(99, 102, 241, 0.06);
  transform: translateX(2px);
}
.home-borrow-item--overdue {
  background: rgba(239, 68, 68, 0.08);
  border-left: 3px solid var(--color-danger);
}
.home-borrow-item__cover {
  width: 32px;
  height: 42px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  border-radius: 6px;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.18);
  cursor: pointer;
}
.home-borrow-item__main {
  flex: 1;
  min-width: 0;
}
.home-borrow-item__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.home-borrow-item__title:hover { color: var(--color-primary); }
.home-borrow-item__meta {
  font-size: 12.5px;
  color: var(--color-text-secondary);
  margin-top: 2px;
}
.home-borrow-item__status { flex-shrink: 0; }

/* 通知预览列表 */
.home-ntf-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
.home-ntf-item {
  position: relative;
  display: flex;
  gap: 10px;
  padding: 10px 12px 10px 16px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid var(--color-border-light);
  cursor: pointer;
  outline: none;
  transition: background var(--transition-fast), transform var(--transition-fast);
}
.home-ntf-item:hover {
  background: rgba(99, 102, 241, 0.06);
  transform: translateX(2px);
}
.home-ntf-item--read { opacity: 0.62; }
.home-ntf-item__bar {
  position: absolute;
  left: 6px;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 3px;
}
.home-ntf-item__icon {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  background: rgba(255, 255, 255, 0.55);
  border-radius: var(--radius-sm);
}
.home-ntf-item__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.home-ntf-item__head {
  display: flex;
  align-items: center;
  gap: 6px;
}
.home-ntf-item__title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  min-width: 0;
}
.home-ntf-item__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-danger);
  flex-shrink: 0;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.18);
}
.home-ntf-item__time {
  font-size: 12px;
  color: var(--color-text-light);
}
`;
