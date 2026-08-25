import { useCallback, useEffect, useMemo, useState } from 'react';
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
  useToast,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import * as feedbackService from '../../services/feedbackService.js';
import { formatDate } from '../../utils/date.js';

/* 反馈类型元信息：标签文案 + Tag 配色类 */
const TYPE_META = {
  bug: { label: '报错', tag: 'fb-tag--bug' },
  suggestion: { label: '建议', tag: 'fb-tag--suggestion' },
  complaint: { label: '投诉', tag: 'fb-tag--complaint' },
  other: { label: '其他', tag: 'fb-tag--other' },
};

const TYPE_OPTIONS = [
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

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: '待处理' },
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

export default function Feedback() {
  const toast = useToast();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');

  // 提交反馈弹窗
  const [submitOpen, setSubmitOpen] = useState(false);
  const [form, setForm] = useState({ type: 'suggestion', title: '', content: '' });
  const [submitting, setSubmitting] = useState(false);

  // 详情弹窗
  const [detail, setDetail] = useState(null);

  // 列表闪光
  const [listFlash, setListFlash] = useState('');

  const loadList = useCallback(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      const data = feedbackService.getFeedbacks({ userId: user.id });
      data.sort((a, b) => (b.submitDate || '').localeCompare(a.submitDate || ''));
      setList(data);
    } catch (err) {
      toast.error(err?.message || '加载反馈失败');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const filteredList = useMemo(() => {
    if (statusFilter === 'all') return list;
    return list.filter((f) => f.status === statusFilter);
  }, [list, statusFilter]);

  const fireFlash = () => {
    setListFlash('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setListFlash('success-flash'));
    });
  };

  const openSubmit = () => {
    setForm({ type: 'suggestion', title: '', content: '' });
    setSubmitOpen(true);
  };

  const submit = () => {
    if (!form.title.trim()) {
      toast.error('请输入反馈标题');
      return;
    }
    if (!form.content.trim()) {
      toast.error('请输入反馈内容');
      return;
    }
    setSubmitting(true);
    try {
      feedbackService.addFeedback(user.id, {
        type: form.type,
        title: form.title.trim(),
        content: form.content.trim(),
      });
      toast.success('反馈已提交，我们会尽快处理');
      setSubmitOpen(false);
      fireFlash();
      loadList();
    } catch (err) {
      toast.error(err?.message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '标题',
      dataKey: 'title',
      render: (v) => <span style={{ fontWeight: 600 }}>{v || '-'}</span>,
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
      title: '管理员回复',
      dataKey: 'adminReply',
      render: (v) =>
        v ? (
          <span
            title={v}
            style={{
              display: 'inline-block',
              maxWidth: 220,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              verticalAlign: 'middle',
              fontSize: 13,
              color: 'var(--color-text-secondary)',
            }}
          >
            {v}
          </span>
        ) : (
          <span style={{ color: 'var(--color-text-light)' }}>暂无回复</span>
        ),
    },
    {
      title: '操作',
      dataKey: 'actions',
      render: (_v, row) => (
        <Button size="sm" variant="secondary" onClick={() => setDetail(row)}>
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div
      className="fade-in"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}
    >
      <style>{FB_STYLE}</style>

      <Card
        title="我的反馈"
        extra={
          <Button variant="primary" onClick={openSubmit}>
            + 提交反馈
          </Button>
        }
      >
        <div className="fb-filter">
          <div style={{ width: 200 }}>
            <Select
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={(v) => setStatusFilter(v)}
            />
          </div>
          <span className="fb-filter__count">共 {filteredList.length} 条反馈</span>
        </div>
      </Card>

      <Card bodyFlush className={listFlash}>
        {loading ? (
          <div className="fb-loading">⏳ 正在加载反馈…</div>
        ) : filteredList.length === 0 ? (
          <EmptyState
            icon="💬"
            text={list.length === 0 ? '您还没有提交过反馈' : '该状态下暂无反馈'}
            action={
              list.length === 0 ? (
                <Button variant="primary" onClick={openSubmit}>
                  提交第一条反馈
                </Button>
              ) : null
            }
          />
        ) : (
          <Table columns={columns} data={filteredList} rowKey="id" />
        )}
      </Card>

      {/* 提交反馈弹窗 */}
      <Modal
        open={submitOpen}
        title="提交反馈"
        onClose={() => !submitting && setSubmitOpen(false)}
        width={520}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setSubmitOpen(false)}
              disabled={submitting}
            >
              取消
            </Button>
            <Button variant="primary" loading={submitting} onClick={submit}>
              提交反馈
            </Button>
          </>
        }
      >
        <div className="fb-form">
          <Select
            label="反馈类型"
            value={form.type}
            options={TYPE_OPTIONS}
            onChange={(v) => setForm((f) => ({ ...f, type: v }))}
          />
          <Input
            label="标题"
            value={form.title}
            maxLength={50}
            placeholder="请简要描述反馈主题"
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <div className="lms-field">
            <label className="lms-field__label">内容</label>
            <div className="lms-field__wrap">
              <textarea
                className="lms-input"
                rows={5}
                value={form.content}
                placeholder="请详细描述您遇到的问题或建议…"
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                style={{ resize: 'vertical', minHeight: 96 }}
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* 反馈详情弹窗 */}
      <Modal
        open={!!detail}
        title="反馈详情"
        onClose={() => setDetail(null)}
        width={560}
        footer={
          <Button variant="primary" onClick={() => setDetail(null)}>
            关闭
          </Button>
        }
      >
        {detail && (
          <div className="fb-detail">
            <div className="fb-detail__title">{detail.title}</div>
            <div className="fb-detail__meta">
              <TypeTag type={detail.type} />
              <StatusBadge status={detail.status} />
              <span className="fb-detail__date">
                提交于 {formatDate(detail.submitDate)}
              </span>
            </div>
            <div className="fb-detail__section">
              <div className="fb-detail__label">反馈内容</div>
              <div className="fb-detail__content">{detail.content}</div>
            </div>
            <div className="fb-detail__section">
              <div className="fb-detail__label">管理员回复</div>
              {detail.adminReply ? (
                <div className="fb-detail__reply">
                  <div>{detail.adminReply}</div>
                  {detail.replyDate && (
                    <div className="fb-detail__reply-date">
                      回复于 {formatDate(detail.replyDate)}
                    </div>
                  )}
                </div>
              ) : (
                <div className="fb-detail__empty">
                  管理员尚未回复，请耐心等待
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const FB_STYLE = `
.fb-filter {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  flex-wrap: wrap;
}
.fb-filter__count {
  font-size: 13px;
  color: var(--color-text-secondary);
}
.fb-loading {
  padding: 40px;
  text-align: center;
  color: var(--color-text-secondary);
  font-size: 14px;
}
.fb-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
.fb-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
.fb-detail__title {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text);
}
.fb-detail__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.fb-detail__date {
  font-size: 12.5px;
  color: var(--color-text-light);
}
.fb-detail__section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.fb-detail__label {
  font-size: 12.5px;
  color: var(--color-text-secondary);
  font-weight: 600;
}
.fb-detail__content {
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text);
  background: var(--color-bg-soft, #f8fafc);
  padding: 12px 14px;
  border-radius: 8px;
  white-space: pre-wrap;
  word-break: break-word;
}
.fb-detail__reply {
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text);
  background: rgba(59, 130, 246, 0.08);
  padding: 12px 14px;
  border-radius: 8px;
  border-left: 3px solid var(--color-primary);
  white-space: pre-wrap;
  word-break: break-word;
}
.fb-detail__reply-date {
  margin-top: 8px;
  font-size: 12.5px;
  color: var(--color-text-light);
}
.fb-detail__empty {
  font-size: 13.5px;
  color: var(--color-text-light);
  background: var(--color-bg-soft, #f8fafc);
  padding: 12px 14px;
  border-radius: 8px;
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
