import { useEffect } from 'react';

/**
 * 模态弹窗
 * @param {object} props
 * @param {boolean} props.open
 * @param {string} [props.title]
 * @param {()=>void} [props.onClose]
 * @param {React.ReactNode} [props.footer]
 * @param {string|number} [props.width]
 */
export default function Modal({ open, title, onClose, footer, width = 520, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="lms-modal__mask" onMouseDown={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div className="lms-modal__panel" style={{ maxWidth: typeof width === 'number' ? `${width}px` : width }}>
        <div className="lms-modal__head">
          <div className="lms-modal__title">{title}</div>
          {onClose && (
            <button className="lms-modal__close" onClick={onClose} aria-label="关闭">
              ×
            </button>
          )}
        </div>
        <div className="lms-modal__body">{children}</div>
        {footer && <div className="lms-modal__footer">{footer}</div>}
      </div>
    </div>
  );
}
