/**
 * 状态标签
 * @param {'success'|'warning'|'danger'|'info'} [props.variant='info']
 */
export default function Badge({ variant = 'info', className = '', children }) {
  return (
    <span className={`lms-badge lms-badge--${variant} ${className}`}>{children}</span>
  );
}
