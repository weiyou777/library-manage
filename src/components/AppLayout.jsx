import { useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from './ui/index.js';
import * as notificationService from '../services/notificationService.js';
import './AppLayout.css';

const ROLE_LABEL = { admin: '管理员', student: '学生' };

/**
 * 通用布局壳
 * @param {object} props
 * @param {Array} props.menuConfig 菜单树
 * @param {'admin'|'student'} props.role
 * @param {string} [props.redirectPath]
 */
export default function AppLayout({ menuConfig, role }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState(() => {
    // 默认展开包含当前路径的一级菜单
    const init = {};
    menuConfig.forEach((g) => {
      if (g.children?.some((c) => c.path && location.pathname.startsWith(c.path))) {
        init[g.key] = true;
      }
    });
    return init;
  });

  // 未读通知数
  const unread = useMemo(() => {
    if (!user?.id) return 0;
    try {
      return notificationService.getUnreadCount(user.id);
    } catch {
      return 0;
    }
  }, [user?.id, location.pathname]);

  const toggleGroup = (key) => {
    if (collapsed) return;
    setExpanded((s) => ({ ...s, [key]: !s[key] }));
  };

  const handleLogout = () => {
    logout();
    toast.info('已退出登录');
    navigate('/login', { replace: true });
  };

  // 当前页面标题（取激活菜单 label）
  const currentTitle = useMemo(() => {
    for (const g of menuConfig) {
      if (g.path && location.pathname === g.path) return g.label;
      if (g.children) {
        const hit = g.children.find((c) => c.path && location.pathname.startsWith(c.path));
        if (hit) return hit.label;
      }
    }
    return '';
  }, [menuConfig, location.pathname]);

  return (
    <div className="app-layout">
      {/* 侧边栏 */}
      <aside className={`app-sidebar ${collapsed ? 'app-sidebar--collapsed' : ''}`}>
        <div className="app-sidebar__brand">
          <div className="app-sidebar__logo">📚</div>
          {user?.role === 'admin' ? (
            <span className="app-sidebar__name">图书馆后台</span>
          ) : (
            <span className="app-sidebar__name">图书馆服务</span>
          )}
        </div>

        <nav className="app-sidebar__menu">
          {menuConfig.map((group) => {
            const hasChildren = group.children && group.children.length > 0;
            const isOpen = !!expanded[group.key];
            const groupActive =
              group.path && location.pathname === group.path
                ? true
                : hasChildren &&
                  group.children.some((c) => c.path && location.pathname.startsWith(c.path));

            if (!hasChildren && group.path) {
              // 一级直接链接（无子菜单）
              return (
                <Link
                  key={group.key}
                  to={group.path}
                  className={`app-menu-item ${location.pathname === group.path ? 'app-menu-item--active' : ''}`}
                  title={group.label}
                  data-tip={group.label}
                >
                  <span className="app-menu-icon">{group.icon}</span>
                  <span className="app-menu-label">{group.label}</span>
                </Link>
              );
            }

            return (
              <div className="app-menu-group" key={group.key}>
                <button
                  type="button"
                  className={`app-menu-parent ${groupActive && collapsed ? 'app-menu-item--active' : ''}`}
                  onClick={() => (collapsed && groupActive ? null : toggleGroup(group.key))}
                  title={group.label}
                  data-tip={group.label}
                >
                  <span className="app-menu-icon">{group.icon}</span>
                  <span className="app-menu-label">{group.label}</span>
                  <span className={`app-menu-arrow ${isOpen ? 'app-menu-arrow--open' : ''}`}>▶</span>
                </button>
                {hasChildren && (
                  <div className={`app-menu-children ${isOpen ? 'app-menu-children--open' : ''}`}>
                    {group.children.map((c) => (
                      <Link
                        key={c.key}
                        to={c.path}
                        className={`app-menu-child ${
                          location.pathname === c.path ? 'app-menu-child--active' : ''
                        }`}
                        title={c.label}
                      >
                        <span className="app-menu-child__icon">{c.icon}</span>
                        <span>{c.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* 主区 */}
      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar__left">
            <button
              type="button"
              className="app-collapse-btn"
              onClick={() => setCollapsed((v) => !v)}
              title={collapsed ? '展开侧边栏' : '收起侧边栏'}
            >
              {collapsed ? '☰' : '⊟'}
            </button>
            <span className="app-topbar__title">{currentTitle}</span>
          </div>

          <div className="app-topbar__right">
            <Link
              to={role === 'admin' ? '/admin/notifications' : '/student/notifications'}
              className="app-icon-btn"
              title="通知中心"
            >
              🔔
              {unread > 0 && (
                <span className="app-icon-btn__badge app-icon-btn__badge--pulse">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </Link>

            <div className="app-user" title={user?.name}>
              <div className="app-user__avatar">
                {(user?.name || '?').slice(0, 1)}
              </div>
              <div className="app-user__info">
                <div className="app-user__name">{user?.name}</div>
                <div className="app-user__role">{ROLE_LABEL[user?.role] || ''}</div>
              </div>
            </div>

            <button type="button" className="app-icon-btn" onClick={handleLogout} title="退出登录">
              ⏻
            </button>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
