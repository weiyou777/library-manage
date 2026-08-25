import { useEffect, useState } from 'react';

/**
 * 通用按钮
 * @param {object} props
 * @param {'primary'|'secondary'|'ghost'|'danger'} [props.variant='primary']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.loading]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.flash] 触发 success-flash 闪耀动画（由 false→true 触发）
 * @param {string} [props.className]
 * @param {React.ReactNode} [props.icon]
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  flash = false,
  className = '',
  icon,
  type = 'button',
  children,
  ...rest
}) {
  const [flashing, setFlashing] = useState(false);

  useEffect(() => {
    if (flash) {
      setFlashing(true);
      const t = setTimeout(() => setFlashing(false), 800);
      return () => clearTimeout(t);
    }
  }, [flash]);

  const cls = [
    'lms-btn',
    `lms-btn--${variant}`,
    size !== 'md' ? `lms-btn--${size}` : '',
    flashing ? 'success-flash' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={cls} disabled={disabled || loading} {...rest}>
      {loading && <span className="lms-btn__spinner" aria-hidden />}
      {!loading && icon}
      {children}
    </button>
  );
}
