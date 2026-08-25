import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Table,
  Modal,
  Badge,
  Pagination,
  StatCard,
  useToast,
} from '../../components/ui/index.js';
import * as userService from '../../services/userService.js';
import * as borrowService from '../../services/borrowService.js';

const PAGE_SIZE = 8;

/* 会员等级元信息：名称 + 主题色（金 / 银 / 铜） */
const LEVEL_META = {
  gold: {
    name: '黄金会员',
    grad: 'linear-gradient(135deg,#ffd86b,#f5a623)',
    text: '#5a3d00',
  },
  silver: {
    name: '白银会员',
    grad: 'linear-gradient(135deg,#e6eaf0,#b6c2cf)',
    text: '#3a4453',
  },
  bronze: {
    name: '青铜会员',
    grad: 'linear-gradient(135deg,#e0a878,#a05a2c)',
    text: '#ffffff',
  },
};

const LEVEL_OPTIONS = [
  { value: 'gold', label: '黄金会员' },
  { value: 'silver', label: '白银会员' },
  { value: 'bronze', label: '青铜会员' },
];

/* 金 / 银 / 铜主题徽章（Badge 组件仅 4 种 variant，故用内联样式实现） */
function LevelBadge({ level }) {
  const meta = LEVEL_META[level] || LEVEL_META.bronze;
  return (
    <span
      className="lms-badge"
      style={{ background: meta.grad, color: meta.text, fontWeight: 600 }}
    >
      {meta.name}
    </span>
  );
}

/* 等级分布统计中的小色块 */
function LevelChip({ level, count }) {
  const meta = LEVEL_META[level];
  return (
    <span
      style={{
        background: meta.grad,
        color: meta.text,
        fontWeight: 600,
        fontSize: 12,
        padding: '2px 8px',
        borderRadius: 10,
        whiteSpace: 'nowrap',
      }}
    >
      {meta.name.replace('会员', '')} {count}
    </span>
  );
}

const EMPTY_EDIT = {
  name: '',
  studentNo: '',
  college: '',
  phone: '',
  email: '',
};

export default function ReaderList() {
  const toast = useToast();

  const [keyword, setKeyword] = useState('');
  const [appliedKw, setAppliedKw] = useState('');
  const [readers, setReaders] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [flashClass, setFlashClass] = useState('');

  // 调整等级弹窗
  const [levelTarget, setLevelTarget] = useState(null);
  const [levelValue, setLevelValue] = useState('');
  const [savingLevel, setSavingLevel] = useState(false);

  // 编辑弹窗
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchReaders = () => {
    setLoading(true);
    try {
      const list = userService.getUsers('student');
      // 逾期数：一次性取全部逾期记录，按 userId 聚合
      const overdueByUser = {};
      borrowService.getOverdueRecords().forEach((r) => {
        overdueByUser[r.userId] = (overdueByUser[r.userId] || 0) + 1;
      });
      // 在借数：按用户取当前在借记录
      const enriched = list.map((u) => {
        const borrowing = borrowService.getMyBorrowing(u.id);
        return {
          ...u,
          borrowCount: borrowing.length,
          overdueCount: overdueByUser[u.id] || 0,
        };
      });
      enriched.sort((a, b) =>
        (b.registerDate || '').localeCompare(a.registerDate || '')
      );
      setReaders(enriched);
      setPage(1);
    } catch (err) {
      toast.error(err.message || '加载读者失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReaders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fireFlash = () => {
    setFlashClass('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashClass('success-flash'));
    });
  };

  /* 关键词过滤（按姓名 / 学号 / 用户名） */
  const filteredReaders = useMemo(() => {
    const kw = appliedKw.trim().toLowerCase();
    if (!kw) return readers;
    return readers.filter((r) =>
      [r.name, r.studentNo, r.username].some((f) =>
        (f || '').toLowerCase().includes(kw)
      )
    );
  }, [readers, appliedKw]);

  /* 顶部统计 */
  const stats = useMemo(() => {
    const total = readers.length;
    const active = readers.filter((r) => r.status === 'active').length;
    const disabled = readers.filter((r) => r.status === 'inactive').length;
    return {
      total,
      active,
      disabled,
      gold: readers.filter((r) => r.memberLevel === 'gold').length,
      silver: readers.filter((r) => r.memberLevel === 'silver').length,
      bronze: readers.filter((r) => r.memberLevel === 'bronze').length,
    };
  }, [readers]);

  const pagedReaders = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredReaders.slice(start, start + PAGE_SIZE);
  }, [filteredReaders, page]);

  const onSearch = () => {
    setAppliedKw(keyword);
    setPage(1);
  };

  const onReset = () => {
    setKeyword('');
    setAppliedKw('');
    setPage(1);
  };

  /* 调整等级 */
  const openLevelModal = (reader) => {
    setLevelTarget(reader);
    setLevelValue(reader.memberLevel || 'bronze');
  };
  const closeLevelModal = () => {
    setLevelTarget(null);
    setLevelValue('');
  };
  const submitLevel = () => {
    if (!levelTarget) return;
    if (!levelValue) {
      toast.error('请选择会员等级');
      return;
    }
    setSavingLevel(true);
    try {
      userService.updateMemberLevel(levelTarget.id, levelValue);
      const meta = LEVEL_META[levelValue];
      toast.success(`已将「${levelTarget.name}」调整为 ${meta.name}，借阅权限已按新等级生效`);
      closeLevelModal();
      fireFlash();
      fetchReaders();
    } catch (err) {
      toast.error(err.message || '调整等级失败');
    } finally {
      setSavingLevel(false);
    }
  };

  /* 编辑读者 */
  const openEditModal = (reader) => {
    setEditTarget(reader);
    setEditForm({
      name: reader.name || '',
      studentNo: reader.studentNo || '',
      college: reader.college || '',
      phone: reader.phone || '',
      email: reader.email || '',
    });
  };
  const closeEditModal = () => {
    setEditTarget(null);
    setEditForm(EMPTY_EDIT);
  };
  const setField = (k, v) => setEditForm((f) => ({ ...f, [k]: v }));
  const submitEdit = () => {
    if (!editTarget) return;
    if (!editForm.name.trim()) {
      toast.error('请输入姓名');
      return;
    }
    setSavingEdit(true);
    try {
      userService.updateUser(editTarget.id, {
        name: editForm.name.trim(),
        studentNo: editForm.studentNo.trim(),
        college: editForm.college.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim(),
      });
      toast.success('读者信息更新成功');
      closeEditModal();
      fireFlash();
      fetchReaders();
    } catch (err) {
      toast.error(err.message || '更新失败');
    } finally {
      setSavingEdit(false);
    }
  };

  /* 禁用 / 启用 */
  const onToggleStatus = (reader) => {
    try {
      const updated = userService.toggleUserStatus(reader.id);
      if (updated.status === 'inactive') {
        toast.success(`已禁用「${reader.name}」，该账号将无法登录与借阅`);
      } else {
        toast.success(`已启用「${reader.name}」`);
      }
      fireFlash();
      fetchReaders();
    } catch (err) {
      toast.error(err.message || '操作失败');
    }
  };

  const columns = [
    {
      title: '姓名',
      dataKey: 'name',
      render: (v) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'linear-gradient(135deg,#667eea,#764ba2)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {(v || '?').charAt(0)}
          </div>
          <span style={{ fontWeight: 600 }}>{v || '-'}</span>
        </div>
      ),
    },
    {
      title: '学号',
      dataKey: 'studentNo',
      render: (v) => v || '-',
    },
    {
      title: '用户名',
      dataKey: 'username',
      render: (v) => (
        <span style={{ color: 'var(--color-text-secondary)' }}>{v || '-'}</span>
      ),
    },
    {
      title: '学院',
      dataKey: 'college',
      render: (v) => v || '-',
    },
    {
      title: '会员等级',
      dataKey: 'memberLevel',
      render: (v) => <LevelBadge level={v} />,
    },
    {
      title: '当前借阅',
      dataKey: 'borrowCount',
      align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>{v || 0}</span>,
    },
    {
      title: '逾期数',
      dataKey: 'overdueCount',
      align: 'center',
      render: (v) =>
        v > 0 ? (
          <Badge variant="danger">{v}</Badge>
        ) : (
          <span style={{ color: 'var(--color-text-light)' }}>0</span>
        ),
    },
    {
      title: '状态',
      dataKey: 'status',
      render: (v) =>
        v === 'active' ? (
          <Badge variant="success">启用</Badge>
        ) : (
          <Badge variant="danger">禁用</Badge>
        ),
    },
    {
      title: '注册日期',
      dataKey: 'registerDate',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {v || '-'}
        </span>
      ),
    },
    {
      title: '操作',
      dataKey: 'actions',
      render: (_v, row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Button size="sm" variant="secondary" onClick={() => openLevelModal(row)}>
            调整等级
          </Button>
          <Button
            size="sm"
            variant={row.status === 'active' ? 'danger' : 'primary'}
            onClick={() => onToggleStatus(row)}
          >
            {row.status === 'active' ? '禁用' : '启用'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openEditModal(row)}>
            编辑
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      {/* 顶部统计卡片 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 'var(--space-md)',
        }}
      >
        <StatCard icon="👥" value={stats.total} title="总读者数" />
        <StatCard icon="✅" value={stats.active} title="活跃读者" />
        <StatCard icon="🚫" value={stats.disabled} title="已禁用" />
        {/* 等级分布：复用 lms-stat-card 结构以与左侧 StatCard 对齐 */}
        <div className="lms-stat-card" style={{ alignItems: 'center' }}>
          <div className="lms-stat-card__icon">🏅</div>
          <div className="lms-stat-card__main">
            <div className="lms-stat-card__title">等级分布</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
              <LevelChip level="gold" count={stats.gold} />
              <LevelChip level="silver" count={stats.silver} />
              <LevelChip level="bronze" count={stats.bronze} />
            </div>
          </div>
        </div>
      </div>

      {/* 搜索栏 */}
      <Card>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-md)',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ flex: '1 1 280px', minWidth: 240 }}>
            <Input
              label="搜索读者"
              prefix={<span>🔍</span>}
              placeholder="按姓名 / 学号 / 用户名搜索"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearch();
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <Button variant="secondary" onClick={onSearch}>
              查询
            </Button>
            {appliedKw && (
              <Button variant="ghost" onClick={onReset}>
                重置
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 读者表格 */}
      <Card bodyFlush className={flashClass}>
        <Table
          columns={columns}
          data={pagedReaders}
          rowKey="id"
          emptyText={loading ? '加载中...' : '暂无读者数据'}
        />
        <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
          <Pagination
            current={page}
            total={filteredReaders.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </div>
      </Card>

      {/* 调整等级弹窗 */}
      <Modal
        open={!!levelTarget}
        title="调整会员等级"
        onClose={closeLevelModal}
        width={460}
        footer={
          <>
            <Button variant="ghost" onClick={closeLevelModal}>
              取消
            </Button>
            <Button variant="primary" loading={savingLevel} onClick={submitLevel}>
              确认调整
            </Button>
          </>
        }
      >
        {levelTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div style={{ fontSize: 14, lineHeight: 1.7 }}>
              读者：<b>{levelTarget.name}</b>（{levelTarget.studentNo || levelTarget.username}）
              <div
                style={{
                  marginTop: 6,
                  color: 'var(--color-text-light)',
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                当前等级：<LevelBadge level={levelTarget.memberLevel} />
              </div>
            </div>
            <Select
              label="新会员等级"
              value={levelValue}
              options={LEVEL_OPTIONS}
              onChange={setLevelValue}
            />
            <div
              style={{
                fontSize: 12.5,
                color: 'var(--color-text-light)',
                background: 'var(--color-bg-soft)',
                padding: '10px 12px',
                borderRadius: 8,
                lineHeight: 1.6,
              }}
            >
              等级生效后，系统将按新等级的借阅上限、借阅天数与续借次数上限控制该读者的借阅权限。
            </div>
          </div>
        )}
      </Modal>

      {/* 编辑读者弹窗 */}
      <Modal
        open={!!editTarget}
        title="编辑读者"
        onClose={closeEditModal}
        width={560}
        footer={
          <>
            <Button variant="ghost" onClick={closeEditModal}>
              取消
            </Button>
            <Button variant="primary" loading={savingEdit} onClick={submitEdit}>
              保存修改
            </Button>
          </>
        }
      >
        {editTarget && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--space-md) var(--space-lg)',
            }}
          >
            <Input
              label="姓名 *"
              value={editForm.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="请输入姓名"
            />
            <Input
              label="学号"
              value={editForm.studentNo}
              onChange={(e) => setField('studentNo', e.target.value)}
              placeholder="请输入学号"
            />
            <Input
              label="学院"
              value={editForm.college}
              onChange={(e) => setField('college', e.target.value)}
              placeholder="请输入学院"
            />
            <Input
              label="电话"
              value={editForm.phone}
              onChange={(e) => setField('phone', e.target.value)}
              placeholder="请输入电话"
            />
            <div style={{ gridColumn: '1 / -1' }}>
              <Input
                label="邮箱"
                value={editForm.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="请输入邮箱"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
