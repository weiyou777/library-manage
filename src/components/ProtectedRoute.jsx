import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from './ui/index.js';

const HOME_BY_ROLE = {
  admin: '/admin/dashboard',
  student: '/student/home',
};

/**
 * 路由守卫
 * @param {object} props
 * @param {'admin'|'student'} [props.role] 需要的角色，不传则只校验登录
 * @param {React.ReactNode} props.children
 */
export default function ProtectedRoute({ role, children }) {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const location = useLocation();

  // 未登录 → 重定向到登录页
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // 已登录但角色不匹配 → 重定向到对应首页
  if (role && user.role !== role) {
    const target = HOME_BY_ROLE[user.role] || '/login';
    // 用 setTimeout 避免 render 期间触发副作用告警
    setTimeout(() => toast.warning('无权限访问该页面'), 0);
    return <Navigate to={target} replace />;
  }

  return children;
}
