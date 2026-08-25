import AppLayout from '../../components/AppLayout.jsx';

/**
 * 管理员端布局 - 配置管理员菜单树
 */
const menuConfig = [
  {
    key: 'workbench',
    label: '工作台',
    icon: '🖥️',
    children: [{ key: 'dashboard', label: '仪表盘', icon: '📊', path: '/admin/dashboard' }],
  },
  {
    key: 'book-mgmt',
    label: '图书管理',
    icon: '📚',
    children: [
      { key: 'books', label: '图书列表', icon: '📖', path: '/admin/books' },
      { key: 'categories', label: '分类管理', icon: '🗂️', path: '/admin/categories' },
      { key: 'purchases', label: '采购入库', icon: '🛒', path: '/admin/purchases' },
    ],
  },
  {
    key: 'borrow-mgmt',
    label: '借阅管理',
    icon: '🔄',
    children: [
      { key: 'borrow-records', label: '借阅记录', icon: '📋', path: '/admin/borrow-records' },
      { key: 'fines', label: '逾期与罚款', icon: '💰', path: '/admin/fines' },
    ],
  },
  {
    key: 'reader-mgmt',
    label: '读者管理',
    icon: '👥',
    children: [
      { key: 'readers', label: '读者列表', icon: '🙍', path: '/admin/readers' },
      { key: 'member-levels', label: '会员等级', icon: '🏅', path: '/admin/member-levels' },
    ],
  },
  {
    key: 'ops',
    label: '运营管理',
    icon: '⚙️',
    children: [
      { key: 'study-room', label: '自习室管理', icon: '🪑', path: '/admin/study-room' },
      { key: 'stats', label: '统计报表', icon: '📈', path: '/admin/stats' },
    ],
  },
  {
    key: 'interact',
    label: '互动',
    icon: '💬',
    children: [
      { key: 'feedback', label: '反馈管理', icon: '📨', path: '/admin/feedback' },
      { key: 'notifications', label: '通知中心', icon: '🔔', path: '/admin/notifications' },
    ],
  },
];

export default function AdminLayout() {
  return <AppLayout menuConfig={menuConfig} role="admin" />;
}
