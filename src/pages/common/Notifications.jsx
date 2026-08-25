import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  Tag,
  EmptyState,
  Pagination,
  useToast,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import * as notificationService from '../../services/notificationService.js';
import { formatDate } from '../../utils/date.js';

/* 通知类型元信息：图标 + 标签文案 + 主色 + Tag 配色类 */
const TYPE_META = {
  overdue: { label: '逾期通知', icon: '⏰', color: '#dc2626', tagClass: 'ntf-tag--overdue' },
  'seat-warning': { label: '占座警告', icon: '⚠️', color: '#ea580c', tagClass: 'ntf-tag--seat' },
  'book-available': { label: '到书通知', icon: '📚', color: '#16a34a', tagClass: 'ntf-tag--book' },
  'feedback-reply': { label: '反馈回复', icon: '💬', color: '#2563eb', tagClass: 'ntf-tag--feedback' },
};

const FILTER_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'overdue', label: '逾期通知' },
  { value: 'seat-warning', label: '占座警告' },
  { value: 'book-available', label: '到书通知' },
  { value: 'feedback-reply', label: '反馈回复' },
];

const PAGE_SIZE = 8;

/** 将 ISO 时间戳格式化为 'YYYY-MM-DD HH:mm'，失败时退化为日期 */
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

function TypeTag({ type }) {
  const meta = TYPE_META[type];
  if (!meta) return <Tag>通知</Tag>;
  return <Tag className={meta.tagClass}>{meta.label}</Tag>;
}

export default function Notifications() {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [markingAll, setMarkingAll] = useState(false);
  const [listFlash, setListFlash] = useState('');
  const [flashId, setFlashId] = useState(null);

  /* 拉取当前用户的通知（service 已按 createDate 倒序） */
  const loadList = useCallback(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      const data = notificationService.getNotifications(user.id);
      setList(data);
    } catch (err) {
      toast.error(err?.message || '加载通知失败');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const unreadCount = useMemo(
    () => list.filter((n) => !n.isRead).length,
    [list]
  );

  const counts = useMemo(() => {
    const c = {
      all: list.length,
      overdue: 0,
      'seat-warning': 0,
      'book-available': 0,
      'feedback-reply': 0,
    };
    list.forEach((n) => {
      if (c[n.type] !== undefined) c[n.type] += 1;
    });
    return c;
  }, [list]);

  const filteredList = useMemo(() => {
    if (typeFilter === 'all') return list;
    return list.filter((n) => n.type === typeFilter);
  }, [list, typeFilter]);

  /* 切换筛选类型时回到第一页 */
  useEffect(() => {
    setPage(1);
  }, [typeFilter]);

  const pagedList = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, page]);

  const fireFlash = () => {
    setListFlash('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setListFlash('ntf-list--flash'));
    });
  };

  /* 全部已读 */
  const handleMarkAllRead = () => {
    if (!user?.id) return;
    if (unreadCount === 0) {
      toast.info('没有未读通知');
      return;
    }
    setMarkingAll(true);
    try {
      notificationService.markAllRead(user.id);
      toast.success('已全部标记为已读');
      fireFlash();
      loadList();
    } catch (err) {
      toast.error(err?.message || '操作失败');
    } finally {
      setMarkingAll(false);
    }
  };

  /* 标记单条已读，并根据需要跳转 link */
  const markReadAndMaybeNav = (n, navigateAfter) => {
    if (!n) return;
    if (!n.isRead) {
      try {
        notificationService.markRead(n.id);
        setList((prev) =>
          prev.map((it) => (it.id === n.id ? { ...it, isRead: true } : it))
        );
        setFlashId(n.id);
        setTimeout(() => setFlashId(null), 800);
      } catch (err) {
        toast.error(err?.message || '标记已读失败');
        return;
      }
    }
    if (navigateAfter && n.link) {
      navigate(n.link);
    }
  };

  /* 点击通知卡片：标记已读，有 link 则跳转 */
  const handleCardClick = (n) => markReadAndMaybeNav(n, true);

  /* 「前往查看」按钮：阻止冒泡后同样标记已读 + 跳转 */
  const handleViewBtn = (e, n) => {
    e.stopPropagation();
    markReadAndMaybeNav(n, true);
  };

  const isEmptyAll = list.length === 0;

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{NTF_STYLE}</style>

      <Card
        title="通知中心"
        extra={
          <>
            <span className="ntf-unread">
              {unreadCount > 0 ? `${unreadCount} 条未读` : '全部已读'}
            </span>
            <Button
              variant="secondary"
              size="sm"
              loading={markingAll}
              disabled={markingAll || unreadCount === 0}
              onClick={handleMarkAllRead}
            >
              全部已读
            </Button>
          </>
        }
      >
        <div className="ntf-filters">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={`ntf-filter ${typeFilter === opt.value ? 'ntf-filter--active' : ''}`}
              onClick={() => setTypeFilter(opt.value)}
            >
              {opt.label}
              <span className="ntf-filter__count">{counts[opt.value] ?? 0}</span>
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card bodyFlush>
          <div className="ntf-loading">⏳ 正在加载通知…</div>
        </Card>
      ) : filteredList.length === 0 ? (
        <Card bodyFlush>
          <EmptyState
            icon="🔔"
            text={
              isEmptyAll
                ? user?.role === 'admin'
                  ? '暂无通知，管理员的通知会在此显示'
                  : '暂无通知'
                : '该类型暂无通知'
            }
          />
        </Card>
      ) : (
        <>
          <div className={`ntf-list ${listFlash}`}>
            {pagedList.map((n) => {
              const meta = TYPE_META[n.type] || {
                label: '通知',
                icon: '🔔',
                color: 'var(--color-primary)',
                tagClass: '',
              };
              return (
                <div
                  key={n.id}
                  className={`ntf-item ${n.isRead ? 'ntf-item--read' : 'ntf-item--unread'} ${
                    flashId === n.id ? 'ntf-item--flash' : ''
                  }`}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleCardClick(n)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardClick(n);
                    }
                  }}
                >
                  <span
                    className="ntf-bar"
                    style={{ background: n.isRead ? 'transparent' : meta.color }}
                    aria-hidden
                  />
                  <div className="ntf-icon" aria-hidden>
                    {meta.icon}
                  </div>
                  <div className="ntf-main">
                    <div className="ntf-head">
                      <span className="ntf-title" title={n.title}>
                        {n.title}
                      </span>
                      <TypeTag type={n.type} />
                      {!n.isRead && <span className="ntf-dot" aria-label="未读" />}
                    </div>
                    <div className="ntf-content">{n.content}</div>
                    <div className="ntf-foot">
                      <span className="ntf-time">{formatDateTime(n.createDate)}</span>
                      {n.link && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => handleViewBtn(e, n)}
                        >
                          前往查看 →
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            current={page}
            total={filteredList.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}

const NTF_STYLE = `
.ntf-unread {
  font-size: 13px;
  color: var(--color-text-secondary);
  padding: 2px 10px;
  background: var(--color-bg-muted, #f1f5f9);
  border-radius: var(--radius-full, 999px);
}
.ntf-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}
.ntf-filter {
  appearance: none;
  background: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  padding: 6px 12px;
  border-radius: var(--radius-full, 999px);
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: color var(--transition-fast), border-color var(--transition-fast), background var(--transition-fast);
}
.ntf-filter:hover {
  color: var(--color-text);
  border-color: var(--color-primary-light);
}
.ntf-filter--active {
  background: var(--gradient-primary);
  color: #fff;
  border-color: transparent;
  font-weight: 600;
}
.ntf-filter__count {
  display: inline-block;
  min-width: 18px;
  padding: 0 6px;
  font-size: 11.5px;
  line-height: 16px;
  text-align: center;
  border-radius: var(--radius-full, 999px);
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}
.ntf-filter:not(.ntf-filter--active) .ntf-filter__count {
  background: var(--color-bg-muted, #f1f5f9);
  color: var(--color-text-light);
}
.ntf-loading {
  padding: 36px;
  text-align: center;
  color: var(--color-text-secondary);
  font-size: 14px;
}
.ntf-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
.ntf-list--flash {
  animation: ntf-flash 0.8s ease-out;
}
@keyframes ntf-flash {
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.5); }
  50% { box-shadow: 0 0 20px 6px rgba(16, 185, 129, 0.25); }
  100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}
.ntf-item {
  position: relative;
  display: flex;
  gap: 12px;
  padding: 14px 16px 14px 20px;
  border-radius: var(--radius-md, 10px);
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--glass-border);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
  cursor: pointer;
  outline: none;
  transition: transform var(--transition-fast), box-shadow var(--transition-fast), background var(--transition-fast), opacity var(--transition-fast);
}
.ntf-item:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.10);
}
.ntf-item:focus-visible {
  box-shadow: 0 0 0 2px var(--color-primary-light);
}
.ntf-item--unread {
  background: var(--glass-bg-strong);
}
.ntf-item--read {
  opacity: 0.6;
}
.ntf-item--read:hover {
  opacity: 0.85;
}
.ntf-item--flash {
  animation: success-flash 0.8s ease-out;
}
.ntf-bar {
  position: absolute;
  left: 8px;
  top: 14px;
  bottom: 14px;
  width: 3px;
  border-radius: 3px;
}
.ntf-icon {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: var(--radius-sm, 8px);
}
.ntf-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ntf-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ntf-title {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.ntf-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-danger);
  flex-shrink: 0;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.18);
}
.ntf-content {
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--color-text-secondary);
  word-break: break-word;
}
.ntf-item--read .ntf-content {
  color: var(--color-text-light);
}
.ntf-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 2px;
}
.ntf-time {
  font-size: 12.5px;
  color: var(--color-text-light);
}
/* 类型 Tag 配色（复用 lms-tag 基类） */
.ntf-tag--overdue { background: rgba(239, 68, 68, 0.12); color: #dc2626; }
.ntf-tag--seat { background: rgba(249, 115, 22, 0.12); color: #ea580c; }
.ntf-tag--book { background: rgba(34, 197, 94, 0.12); color: #16a34a; }
.ntf-tag--feedback { background: rgba(59, 130, 246, 0.12); color: #2563eb; }
@media (max-width: 560px) {
  .ntf-item { padding: 12px 12px 12px 18px; }
  .ntf-icon { width: 32px; height: 32px; font-size: 18px; }
}
`;
