import AppLayout from '../../components/AppLayout.jsx';

/**
 * 学生端布局 - 配置学生菜单树
 */
const menuConfig = [
  {
    key: 'mine',
    label: '我的',
    icon: '🏠',
    children: [{ key: 'home', label: '我的首页', icon: '🏡', path: '/student/home' }],
  },
  {
    key: 'borrow',
    label: '找书借书',
    icon: '🔍',
    children: [
      { key: 'search', label: '图书检索', icon: '🔎', path: '/student/search' },
      { key: 'reservations', label: '我的预约', icon: '📌', path: '/student/reservations' },
      { key: 'my-borrows', label: '我的借阅', icon: '📚', path: '/student/my-borrows' },
    ],
  },
  {
    key: 'service',
    label: '服务',
    icon: '🛎️',
    children: [
      { key: 'study-room', label: '自习室', icon: '🪑', path: '/student/study-room' },
      { key: 'fines', label: '我的罚款', icon: '💰', path: '/student/fines' },
    ],
  },
  {
    key: 'interact',
    label: '互动',
    icon: '💬',
    children: [
      { key: 'feedback', label: '反馈中心', icon: '📨', path: '/student/feedback' },
      { key: 'notifications', label: '通知中心', icon: '🔔', path: '/student/notifications' },
    ],
  },
];

export default function StudentLayout() {
  return <AppLayout menuConfig={menuConfig} role="student" />;
}
