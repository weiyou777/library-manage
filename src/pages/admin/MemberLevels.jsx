import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  Badge,
  Table,
  EmptyState,
  useToast,
} from '../../components/ui/index.js';
import * as userService from '../../services/userService.js';

/* 默认等级配置（当 localStorage 缺失时兜底，确保页面始终可展示） */
const DEFAULT_LEVELS = {
  gold: { key: 'gold', name: '黄金会员', maxBorrow: 10, borrowDays: 30, renewalLimit: 2 },
  silver: { key: 'silver', name: '白银会员', maxBorrow: 5, borrowDays: 20, renewalLimit: 1 },
  bronze: { key: 'bronze', name: '青铜会员', maxBorrow: 3, borrowDays: 15, renewalLimit: 1 },
};

/* 等级主题：金 / 银 / 铜 */
const LEVEL_THEME = {
  gold: {
    icon: '🥇',
    accent: '#d4a017',
    grad: 'linear-gradient(135deg,#ffd86b,#f5a623)',
    text: '#5a3d00',
    desc: '面向高频借阅的核心读者，享有最高借阅额度与最长相借期。',
    suit: '核心读者 / 资深读者',
  },
  silver: {
    icon: '🥈',
    accent: '#8a93a2',
    grad: 'linear-gradient(135deg,#e6eaf0,#b6c2cf)',
    text: '#3a4453',
    desc: '面向常规读者的标准等级，借阅额度与周期均衡。',
    suit: '常规在读读者',
  },
  bronze: {
    icon: '🥉',
    accent: '#b8743f',
    grad: 'linear-gradient(135deg,#e0a878,#a05a2c)',
    text: '#ffffff',
    desc: '面向新注册读者的入门等级，额度较低，便于培养借阅习惯。',
    suit: '新注册读者',
  },
};

const ORDER = ['gold', 'silver', 'bronze'];

/* 单项指标小块 */
function Metric({ label, value, accent }) {
  return (
    <div
      style={{
        background: 'var(--color-bg-soft)',
        borderRadius: 10,
        padding: '10px 8px',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 12, color: 'var(--color-text-light)', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: accent }}>{value}</div>
    </div>
  );
}

export default function MemberLevels() {
  const toast = useToast();
  const [levels, setLevels] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchLevels = () => {
    setLoading(true);
    try {
      const cfg = userService.getMemberLevels() || {};
      setLevels(cfg);
    } catch (err) {
      toast.error(err.message || '加载等级配置失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLevels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* 合并默认配置，确保三个等级都有展示数据 */
  const merged = useMemo(() => {
    const result = {};
    ORDER.forEach((key) => {
      const stored = levels[key];
      result[key] = stored
        ? { ...DEFAULT_LEVELS[key], ...stored }
        : { ...DEFAULT_LEVELS[key] };
    });
    return result;
  }, [levels]);

  /* 权限差异对比表 */
  const compareColumns = [
    { title: '配置项', dataKey: 'label', render: (v) => <span style={{ fontWeight: 600 }}>{v}</span> },
    {
      title: '🥇 黄金',
      dataKey: 'gold',
      align: 'center',
      render: (v) => <span style={{ color: LEVEL_THEME.gold.accent, fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '🥈 白银',
      dataKey: 'silver',
      align: 'center',
      render: (v) => <span style={{ color: LEVEL_THEME.silver.accent, fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '🥉 青铜',
      dataKey: 'bronze',
      align: 'center',
      render: (v) => <span style={{ color: LEVEL_THEME.bronze.accent, fontWeight: 600 }}>{v}</span>,
    },
  ];

  const compareData = [
    {
      label: '借阅上限',
      gold: `${merged.gold.maxBorrow} 册`,
      silver: `${merged.silver.maxBorrow} 册`,
      bronze: `${merged.bronze.maxBorrow} 册`,
    },
    {
      label: '借阅天数',
      gold: `${merged.gold.borrowDays} 天`,
      silver: `${merged.silver.borrowDays} 天`,
      bronze: `${merged.bronze.borrowDays} 天`,
    },
    {
      label: '续借次数上限',
      gold: `${merged.gold.renewalLimit} 次`,
      silver: `${merged.silver.renewalLimit} 次`,
      bronze: `${merged.bronze.renewalLimit} 次`,
    },
    {
      label: '适用对象',
      gold: LEVEL_THEME.gold.suit,
      silver: LEVEL_THEME.silver.suit,
      bronze: LEVEL_THEME.bronze.suit,
    },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      {/* 页头说明 */}
      <Card
        title="会员等级配置"
        extra={
          <Badge variant="info">系统默认配置 · 只读</Badge>
        }
      >
        <div
          style={{
            fontSize: 13.5,
            color: 'var(--color-text-secondary)',
            lineHeight: 1.7,
          }}
        >
          会员等级决定了读者的 <b>借阅上限</b>、<b>借阅天数</b> 与 <b>续借次数上限</b>。系统在借书、续借时会自动按读者所属等级进行校验。
          <div
            style={{
              marginTop: 8,
              padding: '8px 12px',
              background: 'var(--color-bg-soft)',
              borderRadius: 8,
              fontSize: 12.5,
              color: 'var(--color-text-light)',
            }}
          >
            ⚠️ 配置说明：当前 <code>userService</code> 仅提供等级配置的读取接口（getMemberLevels / getMemberLevelConfig），未提供修改等级配置的方法，因此本页配置项为只读展示。如需调整某读者的等级归属，请前往「读者管理」页操作。
          </div>
        </div>
      </Card>

      {/* 三个等级卡片 */}
      {loading ? (
        <EmptyState icon="⏳" text="加载等级配置..." />
      ) : (
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-md)',
            flexWrap: 'wrap',
          }}
        >
          {ORDER.map((key) => {
            const cfg = merged[key];
            const theme = LEVEL_THEME[key];
            return (
              <div
                key={key}
                className="lms-card"
                style={{
                  flex: '1 1 280px',
                  minWidth: 260,
                  overflow: 'hidden',
                  padding: 0,
                }}
              >
                {/* 主题色顶条 */}
                <div style={{ height: 6, background: theme.grad }} />
                <div style={{ padding: 'var(--space-lg)' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      marginBottom: 'var(--space-md)',
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 14,
                        background: theme.grad,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        boxShadow: '0 4px 12px rgba(15,23,42,0.18)',
                        flexShrink: 0,
                      }}
                    >
                      {theme.icon}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--color-text)' }}>
                        {cfg.name}
                      </div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: 'var(--color-text-light)',
                          lineHeight: 1.5,
                        }}
                      >
                        {theme.desc}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr',
                      gap: 'var(--space-sm)',
                      marginTop: 'var(--space-md)',
                    }}
                  >
                    <Metric
                      label="借阅上限"
                      value={`${cfg.maxBorrow} 册`}
                      accent={theme.accent}
                    />
                    <Metric
                      label="借阅天数"
                      value={`${cfg.borrowDays} 天`}
                      accent={theme.accent}
                    />
                    <Metric
                      label="续借次数"
                      value={`${cfg.renewalLimit} 次`}
                      accent={theme.accent}
                    />
                  </div>

                  <div
                    style={{
                      marginTop: 'var(--space-md)',
                      fontSize: 12.5,
                      color: 'var(--color-text-light)',
                    }}
                  >
                    适用对象：{theme.suit}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 权限差异说明 */}
      <Card title="配置说明 · 各等级权限差异">
        <Table columns={compareColumns} data={compareData} rowKey="label" />
        <div
          style={{
            marginTop: 'var(--space-md)',
            fontSize: 12.5,
            color: 'var(--color-text-light)',
            lineHeight: 1.8,
          }}
        >
          <div>· 借书时，系统按读者所属等级的 <b>maxBorrow</b> 校验在借数量是否超上限。</div>
          <div>· 每次借阅可借天数为 <b>borrowDays</b>，到期前可续借；续借次数受 <b>renewalLimit</b> 限制。</div>
          <div>· 续借时以原到期日为基准顺延一个 <b>borrowDays</b> 周期；已逾期记录不可续借。</div>
          <div>· 账号被禁用的读者无法登录与借阅；等级越高，可借册数越多、借期越长。</div>
        </div>
      </Card>
    </div>
  );
}
