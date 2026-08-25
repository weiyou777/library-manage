import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { genId } from '../../utils/id.js';

const ToastContext = createContext(null);

const ICONS = {
  success: '✓',
  error: '✕',
  warning: '!',
  info: 'i',
};

const DEFAULT_DURATION = {
  success: 2500,
  error: 3500,
  warning: 3000,
  info: 2500,
};

function ToastItem({ toast, onClose }) {
  return (
    <div className={`lms-toast lms-toast--${toast.type}`} role="alert">
      <span className="lms-toast__bar" />
      <span className="lms-toast__icon">{ICONS[toast.type]}</span>
      <span>{toast.message}</span>
      {toast.type === 'success' && <span className="lms-toast__shimmer" />}
      <button
        onClick={() => onClose(toast.id)}
        style={{
          marginLeft: 'auto',
          color: 'var(--color-text-light)',
          fontSize: 14,
          lineHeight: 1,
          padding: 2,
        }}
        aria-label="关闭"
      >
        ×
      </button>
    </div>
  );
}

/**
 * Toast 提供者，包裹在应用最外层
 * useToast() → { success, error, info, warning }
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message, duration) => {
      const id = genId('toast');
      setToasts((list) => [...list, { id, type, message }]);
      const ms = duration ?? DEFAULT_DURATION[type];
      setTimeout(() => remove(id), ms);
    },
    [remove]
  );

  const api = useMemo(
    () => ({
      success: (msg, d) => push('success', msg, d),
      error: (msg, d) => push('error', msg, d),
      warning: (msg, d) => push('warning', msg, d),
      info: (msg, d) => push('info', msg, d),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="lms-toast-container">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // 兜底：在 Provider 外使用时不报错（返回空操作）
    return {
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
    };
  }
  return ctx;
}

export default { ToastProvider, useToast };
