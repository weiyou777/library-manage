import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Table,
  Modal,
  Badge,
  Tag,
  EmptyState,
  Pagination,
  StatCard,
  useToast,
} from '../../components/ui';
import * as feedbackService from '../../services/feedbackService.js';
import * as userService from '../../services/userService.js';
import { formatDate } from '../../utils/date.js';

const PAGE_SIZE = 8;

/* 反馈类型元信息：标签文案 + Tag 配色类 */
const TYPE_META = {
  bug: { label: '报错', tag: 'fb-tag--bug' },
  suggestion: { label: '建议', tag: 'fb-tag--suggestion' },
  complaint: { label: '投诉', tag: 'fb-tag--complaint' },
  other: { label: '其他', tag: 'fb-tag--other' },
};

const TYPE_FILTER_OPTIONS = [
  { value: 'all', label: '全部类型' },
  { value: 'bug', label: '报错' },
  { value: 'suggestion', label: '建议' },
  { value: 'complaint', label: '投诉' },
  { value: 'other', label: '其他' },
];

const STATUS_META = {
  pending: { label: '待处理', variant: 'warning' },
  processing: { label: '处理中', variant: 'info' },
  resolved: { label: '已解决', variant: 'success' },
};

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: '待处理' },
  { value: 'processing', label: '处理中' },
  { value: 'resolved', label: '已解决' },
];

/* 回复弹窗中的状态选择：仅可改为 处理中 / 已解决 */
const REPLY_STATUS_OPTIONS = [
  { value: 'processing', label: '处理中' },
  { value: 'resolved', label: '已解决' },
];

function TypeTag({ type }) {
  const meta = TYPE_META[type] || TYPE_META.other;
  return <Tag className={meta.tag}>{meta.label}</Tag>;
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.pending;
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export default function FeedbackManage() {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);

  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [appliedKw, setAppliedKw] = useState('');
  const [page, setPage] = useState(1);

  const [flashClass, setFlashClass] = useState('');

  // 回复弹窗
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('processing');
  const [savingReply, setSavingReply] = useState(false);

  const loadList = () => {
    setLoading(true);
    try {
      const data = feedbackService.getFeedbacks();
      data.sort((a, b) => (b.submitDate || '').localeCompare(a.submitDate || ''));
      setList(data);
      setPage(1);
    } catch (err) {
      toast.error(err?.message || '加载反馈失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* 学生 id → 姓名映射（一次性拉取全部用户，避免逐条查询） */
  const userMap = useMemo(() => {
    const m = {};
    try {
      userService.getUsers().forEach((u) => {
        m[u.id] = u;
      });
    } catch {
      /* ignore */
    }
    return m;
  }, []);

  /* 顶部统计 */
  const stats = useMemo(
    () => ({
      pending: list.filter((f) => f.status === 'pending').length,
      processing: list.filter((f) => f.status === 'processing').length,
      resolved: list.filter((f) => f.status === 'resolved').length,
    }),
    [list]
  );

  /* 组合筛选：类型 + 状态 + 关键词（标题 / 内容） */
  const filteredList = useMemo(() => {
    const kw = appliedKw.trim().toLowerCase();
    return list.filter((f) => {
      if (typeFilter !== 'all' && f.type !== typeFilter) return false;
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (kw) {
        const hay = `${f.title || ''} ${f.content || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [list, typeFilter, statusFilter, appliedKw]);

  const pagedList = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, page]);

  const fireFlash = () => {
    setFlashClass('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashClass('success-flash'));
    });
  };

  const hasFilter =
    appliedKw || typeFilter !== 'all' || statusFilter !== 'all';

  const onSearch = () => {
    setAppliedKw(keyword);
    setPage(1);
  };

  const onReset = () => {
    setKeyword('');
    setAppliedKw('');
    setTypeFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  /* 打开回复弹窗：预填已有回复与状态（pending 默认进入「处理中」） */
  const openReply = (fb) => {
    setReplyTarget(fb);
    setReplyText(fb.adminReply || '');
    setReplyStatus(
      fb.status === 'resolved' ? 'resolved' : fb.status === 'processing' ? 'processing' : 'processing'
    );
  };

  const closeReply = () => {
    setReplyTarget(null);
    setReplyText('');
    setReplyStatus('processing');
  };

  const submitReply = () => {
    if (!replyTarget) return;
    const reply = replyText.trim();
    const existingReply = (replyTarget.adminReply || '').trim();
    const replyChanged = reply.length > 0 && reply !== existingReply;
    const statusChanged = replyStatus !== replyTarget.status;

    if (!replyChanged && !statusChanged) {
      toast.info('回复内容与状态均未变更');
      return;
    }

    setSavingReply(true);
    try {
      if (replyChanged) {
        // 有新 / 改动回复：replyFeedback 会写入回复、置为已解决并自动给学生推通知
        feedbackService.replyFeedback(replyTarget.id, reply);
        // 管理员若选择「处理中」则覆盖 replyFeedback 自动设置的「已解决」
        if (replyStatus !== 'resolved') {
          feedbackService.updateFeedbackStatus(replyTarget.id, replyStatus);
        }
      } else if (statusChanged) {
        // 仅更新状态（无新回复，不发通知）
        feedbackService.updateFeedbackStatus(replyTarget.id, replyStatus);
      }
      toast.success(replyChanged ? '回复已发送，已通知学生' : '反馈状态已更新');
      closeReply();
      fireFlash();
      loadList();
    } catch (err) {
      toast.error(err?.message || '操作失败');
    } finally {
      setSavingReply(false);
    }
  };

  const columns = [
    {
      title: '学生',
      dataKey: 'userId',
      render: (v) => {
        const u = userMap[v];
        return (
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
              {(u?.name || '?').charAt(0)}
            </div>
            <span style={{ fontWeight: 600 }}>{u?.name || '未知学生'}</span>
          </div>
        );
      },
    },
    {
      title: '标题',
      dataKey: 'title',
      render: (v) => (
        <span style={{ fontWeight: 600 }} title={v}>
          {v || '-'}
        </span>
      ),
    },
    {
      title: '类型',
      dataKey: 'type',
      render: (v) => <TypeTag type={v} />,
    },
    {
      title: '状态',
      dataKey: 'status',
      render: (v) => <StatusBadge status={v} />,
    },
    {
      title: '提交日期',
      dataKey: 'submitDate',
      render: (v) => (
        <span style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
          {formatDate(v)}
        </span>
      ),
    },
    {
      title: '操作',
      dataKey: 'actions',
      render: (_v, row) => (
        <Button size="sm" variant="secondary" onClick={() => openReply(row)}>
          查看 / 回复
        </Button>
      ),
    },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{AF_STYLE}</style>

      {/* 顶部统计 */}
      <div className="af-stats">
        <StatCard icon="💬" value={stats.pending} title="待处理" />
        <StatCard icon="🔄" value={stats.processing} title="处理中" />
        <StatCard icon="✅" value={stats.resolved} title="已解决" />
      </div>

      {/* 筛选栏 */}
      <Card>
        <div className="af-filters">
          <div className="af-filters__item" style={{ width: 170 }}>
            <Select
              value={typeFilter}
              options={TYPE_FILTER_OPTIONS}
              onChange={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
            />
          </div>
          <div className="af-filters__item" style={{ width: 170 }}>
            <Select
              value={statusFilter}
              options={STATUS_FILTER_OPTIONS}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            />
          </div>
          <div className="af-filters__item" style={{ flex: '1 1 240px', minWidth: 220 }}>
            <Input
              prefix={<span>🔍</span>}
              placeholder="按标题 / 内容搜索"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearch();
              }}
            />
          </div>
          <div className="af-filters__btns">
            <Button variant="secondary" onClick={onSearch}>
              查询
            </Button>
            {hasFilter && (
              <Button variant="ghost" onClick={onReset}>
                重置
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 反馈表格 */}
      <Card bodyFlush className={flashClass}>
        <Table
          columns={columns}
          data={pagedList}
          rowKey="id"
          emptyText={loading ? '加载中...' : '暂无反馈数据'}
        />
        <div style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
          <Pagination
            current={page}
            total={filteredList.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </div>
      </Card>

      {/* 查看 / 回复弹窗 */}
      <Modal
        open={!!replyTarget}
        title="查看 / 回复反馈"
        onClose={() => !savingReply && closeReply()}
        width={620}
        footer={
          <>
            <Button variant="ghost" onClick={closeReply} disabled={savingReply}>
              取消
            </Button>
            <Button variant="primary" loading={savingReply} onClick={submitReply}>
              保存
            </Button>
          </>
        }
      >
        {replyTarget && (
          <div className="af-reply">
            <div>
              <div className="af-reply__title">{replyTarget.title}</div>
              <div className="af-reply__meta">
                <TypeTag type={replyTarget.type} />
                <StatusBadge status={replyTarget.status} />
                <span className="af-reply__date">
                  提交于 {formatDate(replyTarget.submitDate)}
                </span>
              </div>
            </div>
            <div className="af-reply__section">
              <div className="af-reply__label">学生反馈内容</div>
              <div className="af-reply__content">{replyTarget.content}</div>
            </div>
            {replyTarget.adminReply && (
              <div className="af-reply__section">
                <div className="af-reply__label">上一次回复</div>
                <div className="af-reply__old-reply">
                  {replyTarget.adminReply}
                  {replyTarget.replyDate && (
                    <div className="af-reply__reply-date">
                      回复于 {formatDate(replyTarget.replyDate)}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="af-reply__section">
              <div className="af-reply__label">回复内容</div>
              <textarea
                className="lms-input"
                rows={4}
                value={replyText}
                placeholder="输入给学生的回复（留空则仅更新状态）"
                onChange={(e) => setReplyText(e.target.value)}
                style={{ resize: 'vertical', minHeight: 88 }}
              />
            </div>
            <Select
              label="反馈状态"
              value={replyStatus}
              options={REPLY_STATUS_OPTIONS}
              onChange={setReplyStatus}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}

const AF_STYLE = `
.af-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-md);
}
@media (max-width: 760px) {
  .af-stats { grid-template-columns: 1fr; }
}
.af-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  align-items: flex-end;
}
.af-filters__btns {
  display: flex;
  gap: var(--space-sm);
}
.af-reply {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
.af-reply__title {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text);
}
.af-reply__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 6px;
}
.af-reply__date {
  font-size: 12.5px;
  color: var(--color-text-light);
}
.af-reply__section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.af-reply__label {
  font-size: 12.5px;
  color: var(--color-text-secondary);
  font-weight: 600;
}
.af-reply__content {
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text);
  background: var(--color-bg-soft, #f8fafc);
  padding: 12px 14px;
  border-radius: 8px;
  white-space: pre-wrap;
  word-break: break-word;
}
.af-reply__old-reply {
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text);
  background: rgba(245, 158, 11, 0.08);
  padding: 12px 14px;
  border-radius: 8px;
  border-left: 3px solid #f59e0b;
  white-space: pre-wrap;
  word-break: break-word;
}
.af-reply__reply-date {
  margin-top: 8px;
  font-size: 12.5px;
  color: var(--color-text-light);
}
/* 类型 Tag 配色（复用 lms-tag 基类） */
.fb-tag--bug {
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
}
.fb-tag--suggestion {
  background: rgba(34, 197, 94, 0.12);
  color: #16a34a;
}
.fb-tag--complaint {
  background: rgba(249, 115, 22, 0.12);
  color: #ea580c;
}
.fb-tag--other {
  background: rgba(100, 116, 139, 0.14);
  color: #475569;
}
`;
