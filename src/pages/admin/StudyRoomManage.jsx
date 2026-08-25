import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Table,
  Badge,
  StatCard,
  EmptyState,
  Modal,
  useToast,
} from '../../components/ui/index.js';
import * as studyRoomService from '../../services/studyRoomService.js';
import * as userService from '../../services/userService.js';
import { getItem } from '../../utils/storage.js';
import { KEYS } from '../../services/db.js';

/* 座位状态元信息 */
const STATUS_META = {
  free: { label: '空闲', variant: 'success', grad: 'linear-gradient(135deg,#22c55e,#16a34a)' },
  reserved: { label: '已预约', variant: 'info', grad: 'linear-gradient(135deg,#3b82f6,#2563eb)' },
  'in-use': { label: '使用中', variant: 'info', grad: 'linear-gradient(135deg,#a855f7,#7c3aed)' },
  away: { label: '暂离', variant: 'warning', grad: 'linear-gradient(135deg,#fb923c,#ea580c)' },
};

/* 将 ISO / 'YYYY-MM-DDTHH:mm' 格式化为可读时间 */
function fmtTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${mi}`;
}

export default function StudyRoomManage() {
  const toast = useToast();

  const [rooms, setRooms] = useState([]);
  const [currentRoomId, setCurrentRoomId] = useState('');
  const [seats, setSeats] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [flashClass, setFlashClass] = useState('');
  const [activeSeat, setActiveSeat] = useState(null);
  const [acting, setActing] = useState(false);

  // 暂离超时配置
  const [timeoutMinutes, setTimeoutMinutes] = useState(() => getItem(KEYS.AWAY_TIMEOUT) || 30);
  const [savingTimeout, setSavingTimeout] = useState(false);
  const [checking, setChecking] = useState(false);

  /* 初始化：自习室 + 学生用户映射 */
  useEffect(() => {
    try {
      const list = studyRoomService.getStudyRooms();
      setRooms(list);
      if (list.length > 0) setCurrentRoomId(list[0].id);

      const students = userService.getUsers('student');
      const map = {};
      students.forEach((u) => {
        map[u.id] = u.name || u.username || u.id;
      });
      setUserMap(map);
    } catch (err) {
      toast.error(err.message || '加载自习室失败');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSeats = useCallback(
    (roomId) => {
      if (!roomId) {
        setSeats([]);
        return;
      }
      try {
        setSeats(studyRoomService.getSeats(roomId));
      } catch (err) {
        toast.error(err.message || '加载座位失败');
        setSeats([]);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadSeats(currentRoomId);
  }, [currentRoomId, loadSeats]);

  const fireFlash = () => {
    setFlashClass('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashClass('success-flash'));
    });
  };

  const refresh = () => loadSeats(currentRoomId);

  /* 统计：各状态数 + 使用率（非空闲占比） */
  const stats = useMemo(() => {
    const s = { free: 0, reserved: 0, 'in-use': 0, away: 0 };
    seats.forEach((seat) => {
      if (s[seat.status] != null) s[seat.status] += 1;
    });
    const total = seats.length;
    const occupied = total - s.free;
    const usage = total > 0 ? Math.round((occupied / total) * 100) : 0;
    return { ...s, total, occupied, usage };
  }, [seats]);

  /* 强制释放座位 */
  const onForceRelease = (seat) => {
    setActing(true);
    try {
      studyRoomService.forceReleaseSeat(seat.id);
      toast.success(`已强制释放座位 ${seat.seatNo}，并通知占用用户`);
      fireFlash();
      setActiveSeat(null);
      refresh();
    } catch (err) {
      toast.error(err.message || '强制释放失败');
    } finally {
      setActing(false);
    }
  };

  /* 保存暂离超时配置 */
  const onSaveTimeout = () => {
    const minutes = Number(timeoutMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      toast.error('请输入大于 0 的整数分钟数');
      return;
    }
    setSavingTimeout(true);
    try {
      studyRoomService.configAwayTimeout(Math.floor(minutes));
      toast.success(`暂离超时阈值已更新为 ${Math.floor(minutes)} 分钟`);
      fireFlash();
    } catch (err) {
      toast.error(err.message || '保存失败');
    } finally {
      setSavingTimeout(false);
    }
  };

  /* 手动检测超时：扫描暂离超时的座位并自动释放 */
  const onCheckTimeout = () => {
    setChecking(true);
    try {
      const released = studyRoomService.checkAwayTimeout();
      if (released.length > 0) {
        toast.success(`检测完成，已释放 ${released.length} 个超时座位：${released.join('、')}`);
        fireFlash();
        refresh();
      } else {
        toast.success('检测完成，当前没有超时的暂离座位');
      }
    } catch (err) {
      toast.error(err.message || '检测失败');
    } finally {
      setChecking(false);
    }
  };

  const currentRoom = rooms.find((r) => r.id === currentRoomId);
  const roomOptions = rooms.map((r) => ({ value: r.id, label: `${r.name}（${r.location}）` }));

  const userName = (seat) => {
    if (!seat.currentUser) return '—';
    return userMap[seat.currentUser] || seat.currentUser;
  };

  /* 表格列 */
  const columns = [
    {
      title: '座位号',
      dataKey: 'seatNo',
      render: (v) => <span style={{ fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '状态',
      dataKey: 'status',
      render: (v) => <Badge variant={STATUS_META[v].variant}>{STATUS_META[v].label}</Badge>,
    },
    {
      title: '当前用户',
      dataKey: 'currentUser',
      render: (_v, row) => (
        <span style={{ color: row.currentUser ? 'var(--color-text)' : 'var(--color-text-light)' }}>
          {userName(row)}
        </span>
      ),
    },
    {
      title: '预约时间',
      dataKey: 'reserveTime',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>{fmtTime(v)}</span>
      ),
    },
    {
      title: '入座时间',
      dataKey: 'checkInTime',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>{fmtTime(v)}</span>
      ),
    },
    {
      title: '暂离时间',
      dataKey: 'awayTime',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>{fmtTime(v)}</span>
      ),
    },
    {
      title: '操作',
      dataKey: 'actions',
      align: 'center',
      render: (_v, row) =>
        row.status === 'free' ? (
          <span style={{ color: 'var(--color-text-light)', fontSize: 12.5 }}>—</span>
        ) : (
          <Button size="sm" variant="danger" onClick={() => onForceRelease(row)}>
            强制释放
          </Button>
        ),
    },
  ];

  const detailRows = (seat) => [
    { label: '状态', value: <Badge variant={STATUS_META[seat.status].variant}>{STATUS_META[seat.status].label}</Badge> },
    { label: '当前用户', value: userName(seat) },
    { label: '预约时间', value: fmtTime(seat.reserveTime) },
    { label: '入座时间', value: fmtTime(seat.checkInTime) },
    { label: '暂离时间', value: fmtTime(seat.awayTime) },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{`
        .sr-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(94px, 1fr));
          gap: 14px;
        }
        .sr-seat {
          position: relative;
          aspect-ratio: 1 / 1;
          border: none;
          border-radius: 14px;
          color: #fff;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          font-weight: 700;
          box-shadow: 0 6px 16px rgba(15, 23, 42, 0.12);
          transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
          padding: 0;
        }
        .sr-seat:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 24px rgba(15, 23, 42, 0.22);
          filter: brightness(1.06);
        }
        .sr-seat--free { background: linear-gradient(135deg, #22c55e, #16a34a); }
        .sr-seat--reserved { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        .sr-seat--in-use { background: linear-gradient(135deg, #a855f7, #7c3aed); }
        .sr-seat--away { background: linear-gradient(135deg, #fb923c, #ea580c); }
        .sr-seat__no { font-size: 18px; line-height: 1; }
        .sr-seat__lbl { font-size: 11px; opacity: 0.92; font-weight: 600; }
        .sr-seat__user {
          position: absolute; top: 6px; right: 6px;
          background: rgba(255, 255, 255, 0.22); color: #fff;
          font-size: 10px; font-weight: 600;
          padding: 1px 6px; border-radius: 999px;
          maxWidth: 52px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .sr-seat__tip {
          position: absolute; bottom: calc(100% + 8px); left: 50%;
          transform: translateX(-50%);
          background: rgba(15, 23, 42, 0.92); color: #fff;
          font-size: 11.5px; font-weight: 500; white-space: nowrap;
          padding: 6px 10px; border-radius: 8px;
          opacity: 0; pointer-events: none; transition: opacity 0.15s ease;
          z-index: 20;
        }
        .sr-seat:hover .sr-seat__tip { opacity: 1; }
        .sr-legend {
          display: flex; flex-wrap: wrap; gap: 14px;
          font-size: 12.5px; color: var(--color-text-secondary);
        }
        .sr-legend__dot {
          display: inline-block; width: 12px; height: 12px;
          border-radius: 4px; margin-right: 6px; vertical-align: -1px;
        }
        .sr-detail-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 8px 0; border-bottom: 1px dashed var(--color-border-light);
          font-size: 13.5px;
        }
        .sr-detail-row:last-child { border-bottom: none; }
        .sr-detail-row__label { color: var(--color-text-secondary); }
        .sr-detail-row__value { font-weight: 600; }
      `}</style>

      {/* 统计卡片 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 'var(--space-md)',
        }}
      >
        <StatCard icon="🟢" value={stats.free} title="空闲座位" />
        <StatCard icon="🔵" value={stats.reserved} title="已预约" />
        <StatCard icon="🟣" value={stats['in-use']} title="使用中" />
        <StatCard icon="🟠" value={stats.away} title="暂离" />
        <StatCard icon="📈" value={`${stats.usage}%`} title={`使用率（${stats.occupied}/${stats.total}）`} />
      </div>

      {/* 暂离超时配置 + 检测 */}
      <Card title="暂离超时管理">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-md)',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ flex: '1 1 220px', minWidth: 200 }}>
            <Input
              label="暂离超时阈值（分钟）"
              type="number"
              min="1"
              value={timeoutMinutes}
              onChange={(e) => setTimeoutMinutes(e.target.value)}
              placeholder="如 30"
            />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <Button variant="primary" loading={savingTimeout} onClick={onSaveTimeout}>
              保存配置
            </Button>
            <Button variant="secondary" loading={checking} onClick={onCheckTimeout}>
              ⏱ 检测超时
            </Button>
          </div>
          <div
            style={{
              flex: '1 1 100%',
              fontSize: 12.5,
              color: 'var(--color-text-light)',
              background: 'var(--color-bg-soft)',
              padding: '10px 12px',
              borderRadius: 8,
              lineHeight: 1.6,
            }}
          >
            「检测超时」将扫描所有「暂离」状态座位，对超过阈值的座位自动释放并向用户推送座位警告通知。
          </div>
        </div>
      </Card>

      {/* 自习室选择 + 刷新 */}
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
            <Select
              label="选择自习室"
              value={currentRoomId}
              placeholder={loading ? '加载中...' : '请选择自习室'}
              options={roomOptions}
              onChange={setCurrentRoomId}
            />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <Button variant="secondary" onClick={refresh}>
              🔄 刷新
            </Button>
          </div>
        </div>
      </Card>

      {/* 座位地图 */}
      <Card
        title={`座位图${currentRoom ? ` · ${currentRoom.name}` : ''}`}
        extra={
          <div className="sr-legend">
            <span><span className="sr-legend__dot" style={{ background: 'linear-gradient(135deg,#22c55e,#16a34a)' }} />空闲</span>
            <span><span className="sr-legend__dot" style={{ background: 'linear-gradient(135deg,#3b82f6,#2563eb)' }} />已预约</span>
            <span><span className="sr-legend__dot" style={{ background: 'linear-gradient(135deg,#a855f7,#7c3aed)' }} />使用中</span>
            <span><span className="sr-legend__dot" style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)' }} />暂离</span>
          </div>
        }
        bodyFlush
      >
        <div style={{ padding: 'var(--space-lg)' }}>
          {!loading && seats.length === 0 ? (
            <EmptyState icon="🪑" text={currentRoomId ? '该自习室暂无座位数据' : '请先选择自习室'} />
          ) : (
            <div className="sr-grid">
              {seats.map((seat) => {
                const meta = STATUS_META[seat.status];
                const tip =
                  seat.status === 'free'
                    ? `${seat.seatNo} · 空闲`
                    : `${seat.seatNo} · ${meta.label}（${userName(seat)}）`;
                return (
                  <button
                    key={seat.id}
                    type="button"
                    className={`sr-seat sr-seat--${seat.status}`}
                    onClick={() => setActiveSeat(seat)}
                  >
                    <span className="sr-seat__no">{seat.seatNo}</span>
                    <span className="sr-seat__lbl">{meta.label}</span>
                    {seat.currentUser && (
                      <span className="sr-seat__user">{userName(seat)}</span>
                    )}
                    <span className="sr-seat__tip">{tip} · 点击查看 / 强制释放</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* 全部座位实时状态表 */}
      <Card title={`座位明细${currentRoom ? ` · ${currentRoom.name}` : ''}`} bodyFlush className={flashClass}>
        <Table
          columns={columns}
          data={seats}
          rowKey="id"
          emptyText={loading ? '加载中...' : '该自习室暂无座位数据'}
        />
      </Card>

      {/* 座位详情 / 强制释放弹窗 */}
      <Modal
        open={!!activeSeat}
        title={activeSeat ? `座位 ${activeSeat.seatNo}` : ''}
        onClose={() => setActiveSeat(null)}
        width={440}
        footer={
          <>
            <Button variant="ghost" onClick={() => setActiveSeat(null)}>
              关闭
            </Button>
            {activeSeat && activeSeat.status !== 'free' && (
              <Button variant="danger" loading={acting} onClick={() => onForceRelease(activeSeat)}>
                强制释放
              </Button>
            )}
          </>
        }
      >
        {activeSeat && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {detailRows(activeSeat).map((row) => (
              <div key={row.label} className="sr-detail-row">
                <span className="sr-detail-row__label">{row.label}</span>
                <span className="sr-detail-row__value">{row.value}</span>
              </div>
            ))}
            {activeSeat.status !== 'free' && (
              <div
                style={{
                  marginTop: 12,
                  fontSize: 12.5,
                  color: '#fbbf24',
                  background: 'rgba(251,191,36,0.18)',
                  padding: '10px 12px',
                  borderRadius: 8,
                  lineHeight: 1.6,
                }}
              >
                强制释放将立即结束该用户的预约并清空座位状态，系统会向占用用户推送一条座位警告通知。
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
