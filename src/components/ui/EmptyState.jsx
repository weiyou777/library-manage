/**
 * 空状态占位
 * @param {object} props
 * @param {React.ReactNode} [props.icon] 图标（emoji）
 * @param {string} [props.text]
 * @param {React.ReactNode} [props.action]
 */
export default function EmptyState({ icon = '📭', text = '暂无数据', action, className = '' }) {
  return (
    <div className={`lms-empty ${className}`}>
      <div className="lms-empty__icon">{icon}</div>
      <div className="lms-empty__text">{text}</div>
      {action}
    </div>
  );
}
