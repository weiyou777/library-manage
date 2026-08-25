import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Modal,
  Badge,
  EmptyState,
  useToast,
} from '../../components/ui/index.js';
import * as categoryService from '../../services/categoryService.js';

export default function CategoryManage() {
  const toast = useToast();
  const [tree, setTree] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);

  /* modal 状态：mode = 'add-root' | 'add-child' | 'edit' */
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add-root');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', parentId: '' });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [flashClass, setFlashClass] = useState('');

  const refresh = () => {
    setLoading(true);
    try {
      setTree(categoryService.getCategoryTree());
    } catch (err) {
      toast.error(err.message || '加载分类失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fireFlash = () => {
    setFlashClass('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashClass('success-flash'));
    });
  };

  const rootOptions = useMemo(
    () => tree.map((r) => ({ value: r.id, label: r.name })),
    [tree],
  );

  const stats = useMemo(() => {
    let childCount = 0;
    tree.forEach((r) => {
      childCount += (r.children || []).length;
    });
    return { rootCount: tree.length, childCount };
  }, [tree]);

  const toggle = (id) =>
    setExpanded((s) => ({ ...s, [id]: !s[id] }));

  const openAddRoot = () => {
    setModalMode('add-root');
    setEditing(null);
    setForm({ name: '', parentId: '' });
    setModalOpen(true);
  };

  const openAddChild = (root) => {
    setModalMode('add-child');
    setEditing(root);
    setForm({ name: '', parentId: root.id });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setModalMode('edit');
    setEditing(cat);
    setForm({ name: cat.name, parentId: cat.parentId || '' });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setForm({ name: '', parentId: '' });
  };

  const handleSubmit = () => {
    const name = form.name.trim();
    if (!name) {
      toast.error('请输入分类名称');
      return;
    }
    setSaving(true);
    try {
      if (modalMode === 'edit') {
        const patch = { name };
        if (editing.level === 2) {
          patch.parentId = form.parentId || null;
        }
        categoryService.updateCategory(editing.id, patch);
        toast.success('分类更新成功');
      } else if (modalMode === 'add-child') {
        categoryService.addCategory({
          name,
          parentId: form.parentId || (editing && editing.id) || null,
        });
        toast.success('二级分类新增成功');
        if (editing) {
          setExpanded((s) => ({ ...s, [editing.id]: true }));
        }
      } else {
        categoryService.addCategory({ name, parentId: null });
        toast.success('一级分类新增成功');
      }
      closeModal();
      fireFlash();
      refresh();
    } catch (err) {
      toast.error(err.message || '操作失败');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      categoryService.deleteCategory(deleteTarget.id);
      toast.success('分类删除成功');
      setDeleteTarget(null);
      fireFlash();
      refresh();
    } catch (err) {
      toast.error(err.message || '删除失败');
    } finally {
      setDeleting(false);
    }
  };

  const modalTitle =
    modalMode === 'add-root'
      ? '新增一级分类'
      : modalMode === 'add-child'
        ? `新增二级分类（父分类：${editing?.name || ''}）`
        : '编辑分类';

  const showParentSelect =
    modalMode === 'add-child' ||
    (modalMode === 'edit' && editing?.level === 2);

  return (
    <div
      className="fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-lg)',
      }}
    >
      <Card
        className={flashClass}
        title="分类管理"
        extra={
          <Button variant="primary" icon={<span>＋</span>} onClick={openAddRoot}>
            新增一级分类
          </Button>
        }
      >
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-lg)',
            marginBottom: 'var(--space-md)',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            一级分类：
            <b style={{ color: 'var(--color-text)' }}>{stats.rootCount}</b> 个
          </div>
          <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            二级分类：
            <b style={{ color: 'var(--color-text)' }}>{stats.childCount}</b> 个
          </div>
        </div>

        {loading && tree.length === 0 ? (
          <EmptyState icon="🗂️" text="加载中..." />
        ) : tree.length === 0 ? (
          <EmptyState
            icon="🗂️"
            text="暂无分类，请先新增一级分类"
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={openAddRoot}
                style={{ marginTop: 'var(--space-sm)' }}
              >
                立即新增
              </Button>
            }
          />
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-sm)',
            }}
          >
            {tree.map((root) => {
              const isOpen = !!expanded[root.id];
              const children = root.children || [];
              return (
                <div
                  key={root.id}
                  style={{
                    border: '1px solid var(--color-border-light)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                  }}
                >
                  {/* 一级分类行 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-sm)',
                      padding: '10px 14px',
                      background: 'rgba(99, 102, 241, 0.06)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(root.id)}
                      style={{
                        width: 24,
                        height: 24,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--color-primary-dark)',
                        transition: 'transform var(--transition-fast)',
                        transform: isOpen ? 'rotate(90deg)' : 'none',
                        fontSize: 12,
                      }}
                      title={isOpen ? '收起' : '展开'}
                    >
                      ▶
                    </button>
                    <span style={{ fontSize: 16 }}>📁</span>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>
                      {root.name}
                    </span>
                    <Badge variant="info">一级</Badge>
                    <span
                      style={{ fontSize: 12.5, color: 'var(--color-text-light)' }}
                    >
                      {children.length} 个子分类
                    </span>
                    <div
                      style={{
                        marginLeft: 'auto',
                        display: 'flex',
                        gap: 6,
                      }}
                    >
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openAddChild(root)}
                      >
                        新增二级
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEdit(root)}
                      >
                        编辑
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleteTarget(root)}
                      >
                        删除
                      </Button>
                    </div>
                  </div>

                  {/* 二级分类列表 */}
                  {isOpen && (
                    <div style={{ padding: '6px 14px 10px 38px' }}>
                      {children.length === 0 ? (
                        <div
                          style={{
                            padding: '8px 0',
                            fontSize: 13,
                            color: 'var(--color-text-light)',
                          }}
                        >
                          暂无二级分类
                        </div>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          {children.map((child) => (
                            <div
                              key={child.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-sm)',
                                padding: '8px 12px',
                                borderRadius: 'var(--radius-sm)',
                                background: 'rgba(255,255,255,0.5)',
                                border: '1px solid var(--color-border-light)',
                              }}
                            >
                              <span style={{ fontSize: 14 }}>📂</span>
                              <span style={{ fontWeight: 500 }}>
                                {child.name}
                              </span>
                              <Badge variant="warning">二级</Badge>
                              <div
                                style={{
                                  marginLeft: 'auto',
                                  display: 'flex',
                                  gap: 6,
                                }}
                              >
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openEdit(child)}
                                >
                                  编辑
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => setDeleteTarget(child)}
                                >
                                  删除
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* 新增/编辑弹窗 */}
      <Modal
        open={modalOpen}
        title={modalTitle}
        onClose={closeModal}
        width={460}
        footer={
          <>
            <Button variant="ghost" onClick={closeModal}>
              取消
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSubmit}>
              {modalMode === 'edit' ? '保存修改' : '确认新增'}
            </Button>
          </>
        }
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-md)',
          }}
        >
          <Input
            label="分类名称 *"
            value={form.name}
            onChange={(e) =>
              setForm((f) => ({ ...f, name: e.target.value }))
            }
            placeholder="请输入分类名称"
          />
          {showParentSelect && (
            <Select
              label="父分类"
              value={form.parentId}
              options={rootOptions}
              onChange={(v) => setForm((f) => ({ ...f, parentId: v }))}
            />
          )}
          {modalMode === 'edit' && editing?.level === 1 && (
            <div
              style={{
                fontSize: 12.5,
                color: 'var(--color-text-light)',
                background: 'rgba(99,102,241,0.06)',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              提示：一级分类不支持调整层级，仅可修改名称。
            </div>
          )}
        </div>
      </Modal>

      {/* 删除确认 */}
      <Modal
        open={!!deleteTarget}
        title="删除确认"
        onClose={() => setDeleteTarget(null)}
        width={420}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              onClick={confirmDelete}
            >
              确认删除
            </Button>
          </>
        }
      >
        <div style={{ fontSize: 14, lineHeight: 1.7 }}>
          确定要删除分类 <b>「{deleteTarget?.name}」</b> 吗？
          <div
            style={{
              marginTop: 8,
              color: 'var(--color-text-light)',
              fontSize: 13,
            }}
          >
            若该分类下存在子分类或图书，将无法删除。
          </div>
        </div>
      </Modal>
    </div>
  );
}
