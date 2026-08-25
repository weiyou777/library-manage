import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Select,
  Badge,
  StatCard,
  EmptyState,
  Modal,
  useToast,
} from '../../components/ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import * as studyRoomService from '../../services/studyRoomService.js';

/* 座位状态元信息：标签 + 渐变色 + Badge variant */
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

export default function StudyRoom() {
  const toast = useToast();
  const { user } = useAuth();

  const [rooms, setRooms] = useState([]);
  const [currentRoomId, setCurrentRoomId] = useState('');
  const [seats, setSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flashClass, setFlashClass] = useState('');
  const [activeSeat, setActiveSeat] = useState(null);
  const [acting, setActing] = useState(false);

  /* 初始化：拉取自习室列表 */
  useEffect(() => {
    try {
      const list = studyRoomService.getStudyRooms();
      setRooms(list);
      if (list.length > 0) setCurrentRoomId(list[0].id);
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

  /* 顶部统计：各状态座位数 */
  const stats = useMemo(() => {
    const s = { free: 0, reserved: 0, 'in-use': 0, away: 0 };
    seats.forEach((seat) => {
      if (s[seat.status] != null) s[seat.status] += 1;
    });
    return s;
  }, [seats]);

  /* 当前登录学生是否占有该座位 */
  const isMine = useCallback(
    (seat) => !!user && seat.currentUser === user.id,
    [user]
  );

  /* 我当前的预约 / 座位（任一非空闲状态） */
  const mySeat = useMemo(
    () => seats.find((s) => isMine(s) && s.status !== 'free') || null,
    [seats, isMine]
  );

  /* 统一执行座位操作：成功 toast + 闪光 + 刷新 + 关闭弹窗 */
  const runAction = (fn, okMsg) => {
    setActing(true);
    try {
      fn();
      toast.success(okMsg);
      fireFlash();
      setActiveSeat(null);
      refresh();
    } catch (err) {
      toast.error(err.message || '操作失败');
    } finally {
      setActing(false);
    }
  };

  const onReserve = (seat) =>
    runAction(
      () => studyRoomService.reserveSeat(user.id, seat.id, {}),
      `已预约座位 ${seat.seatNo}，请及时入座`
    );
  const onCheckIn = (seat) =>
    runAction(
      () => studyRoomService.checkIn(user.id, seat.id),
      `已入座 ${seat.seatNo}，祝学习愉快`
    );
  const onCheckOut = (seat) =>
    runAction(
      () => studyRoomService.checkOut(user.id, seat.id),
      `已离座 ${seat.seatNo}，座位已释放`
    );
  const onMarkAway = (seat) =>
    runAction(
      () => studyRoomService.markAway(user.id, seat.id),
      `已标记暂离 ${seat.seatNo}，请在超时前返回`
    );
  const onResume = (seat) =>
    runAction(
      () => studyRoomService.resumeSeat(user.id, seat.id),
      `已恢复入座 ${seat.seatNo}`
    );

  /* 根据座位状态与归属，计算弹窗内可执行的按钮 */
  const seatActions = (seat) => {
    if (!seat) return [];
    if (seat.status === 'free') {
      return [{ key: 'reserve', label: '预约此座位', variant: 'primary', run: () => onReserve(seat) }];
    }
    if (!isMine(seat)) return [];
    switch (seat.status) {
      case 'reserved':
        return [{ key: 'checkin', label: '入座签到', variant: 'primary', run: () => onCheckIn(seat) }];
      case 'in-use':
        return [
          { key: 'away', label: '暂离', variant: 'secondary', run: () => onMarkAway(seat) },
          { key: 'checkout', label: '离座', variant: 'danger', run: () => onCheckOut(seat) },
        ];
      case 'away':
        return [
          { key: 'resume', label: '恢复入座', variant: 'primary', run: () => onResume(seat) },
          { key: 'checkout', label: '离座', variant: 'danger', run: () => onCheckOut(seat) },
        ];
      default:
        return [];
    }
  };

  const currentRoom = rooms.find((r) => r.id === currentRoomId);
  const roomOptions = rooms.map((r) => ({ value: r.id, label: `${r.name}（${r.location}）` }));

  /* 弹窗内座位详情描述行 */
  const detailRows = (seat) => [
    { label: '状态', value: <Badge variant={STATUS_META[seat.status].variant}>{STATUS_META[seat.status].label}</Badge> },
    { label: '当前占用', value: isMine(seat) ? '我' : seat.currentUser ? '其他同学' : '—' },
    { label: '预约时间', value: fmtTime(seat.reserveTime) },
    { label: '入座时间', value: fmtTime(seat.checkInTime) },
    { label: '暂离时间', value: fmtTime(seat.awayTime) },
  ];

  const activeActions = seatActions(activeSeat);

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
        .sr-seat--mine { outline: 3px solid #fde047; outline-offset: 1px; }
        .sr-seat__no { font-size: 18px; line-height: 1; }
        .sr-seat__lbl { font-size: 11px; opacity: 0.92; font-weight: 600; }
        .sr-seat__mine {
          position: absolute; top: 6px; right: 6px;
          background: #fde047; color: #713f12;
          font-size: 10px; font-weight: 700;
          padding: 1px 6px; border-radius: 999px;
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

      {/* 顶部统计 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 'var(--space-md)',
        }}
      >
        <StatCard icon="🟢" value={stats.free} title="空闲座位" />
        <StatCard icon="🔵" value={stats.reserved} title="已预约" />
        <StatCard icon="🟣" value={stats['in-use']} title="使用中" />
        <StatCard icon="🟠" value={stats.away} title="暂离" />
      </div>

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

      {/* 我的当前预约 / 座位 */}
      <Card title="我的当前预约" extra={mySeat ? <Badge variant={STATUS_META[mySeat.status].variant}>{STATUS_META[mySeat.status].label}</Badge> : null}>
        {mySeat ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-lg)',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 240px' }}>
              <div style={{ fontSize: 22, fontWeight: 700 }}>
                座位 {mySeat.seatNo}
                <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontWeight: 500, marginLeft: 8 }}>
                  {currentRoom ? `${currentRoom.name}` : ''}
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-lg)', fontSize: 13, color: 'var(--color-text-secondary)' }}>
                <span>预约时间：<b style={{ color: 'var(--color-text)' }}>{fmtTime(mySeat.reserveTime)}</b></span>
                <span>入座时间：<b style={{ color: 'var(--color-text)' }}>{fmtTime(mySeat.checkInTime)}</b></span>
                <span>暂离时间：<b style={{ color: 'var(--color-text)' }}>{fmtTime(mySeat.awayTime)}</b></span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
              {seatActions(mySeat).map((a) => (
                <Button
                  key={a.key}
                  variant={a.variant}
                  loading={acting}
                  onClick={a.run}
                >
                  {a.label}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState icon="🪑" text="您当前没有预约的座位，点击下方座位图选择一个空闲座位预约吧" />
        )}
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
        className={flashClass}
      >
        <div style={{ padding: 'var(--space-lg)' }}>
          {!loading && seats.length === 0 ? (
            <EmptyState icon="🪑" text={currentRoomId ? '该自习室暂无座位数据' : '请先选择自习室'} />
          ) : (
            <div className="sr-grid">
              {seats.map((seat) => {
                const meta = STATUS_META[seat.status];
                const mine = isMine(seat);
                const tip = mine
                  ? `${seat.seatNo} · ${meta.label}（我的座位）`
                  : seat.currentUser
                  ? `${seat.seatNo} · ${meta.label}（其他同学）`
                  : `${seat.seatNo} · ${meta.label}，点击预约`;
                return (
                  <button
                    key={seat.id}
                    type="button"
                    className={`sr-seat sr-seat--${seat.status} ${mine ? 'sr-seat--mine' : ''}`}
                    onClick={() => setActiveSeat(seat)}
                  >
                    <span className="sr-seat__no">{seat.seatNo}</span>
                    <span className="sr-seat__lbl">{meta.label}</span>
                    {mine && <span className="sr-seat__mine">我</span>}
                    <span className="sr-seat__tip">{tip}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* 物品占座警告说明 */}
      <Card title="物品占座与暂离规则">
        <div
          style={{
            fontSize: 13.5,
            lineHeight: 1.8,
            color: 'var(--color-text-secondary)',
          }}
        >
          <div style={{ marginBottom: 8 }}>
            <b style={{ color: 'var(--color-warning)' }}>⚠ 暂离超时警告：</b>
            标记「暂离」后，系统将按管理员设定的暂离超时阈值倒计时；超时未返回并恢复入座的座位将被自动释放，并生成一条座位警告通知。
          </div>
          <div>
            <b style={{ color: 'var(--color-text)' }}>使用建议：</b>
            短时离开（如接水、用餐）请使用「暂离」；离开自习室请主动「离座」释放座位，避免占用资源影响其他同学。每日仅可保留一个有效预约。
          </div>
        </div>
      </Card>

      {/* 座位详情 / 操作弹窗 */}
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
            {activeActions.map((a) => (
              <Button
                key={a.key}
                variant={a.variant}
                loading={acting}
                onClick={a.run}
              >
                {a.label}
              </Button>
            ))}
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
            {activeSeat.status !== 'free' && !isMine(activeSeat) && (
              <div
                style={{
                  marginTop: 12,
                  fontSize: 12.5,
                  color: 'var(--color-text-light)',
                  background: 'var(--color-bg-soft)',
                  padding: '10px 12px',
                  borderRadius: 8,
                  lineHeight: 1.6,
                }}
              >
                该座位已被其他同学占用，您暂时无法操作。请选择空闲（绿色）座位预约。
              </div>
            )}
            {activeSeat.status === 'away' && isMine(activeSeat) && (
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
                您当前处于暂离状态，请尽快「恢复入座」；超时未返回座位将被系统自动释放。
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
