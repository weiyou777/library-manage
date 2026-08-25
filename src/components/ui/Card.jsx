/**
 * 玻璃拟态卡片
 * @param {object} props
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.extra]
 * @param {boolean} [props.bodyFlush] 内容区无内边距（适合表格）
 * @param {string} [props.className]
 */
export default function Card({ title, extra, bodyFlush = false, className = '', children, ...rest }) {
  const hasHead = title || extra;
  return (
    <div className={`lms-card ${className}`} {...rest}>
      {hasHead && (
        <div className="lms-card__head">
          <div className="lms-card__title">{title}</div>
          {extra && <div className="lms-card__extra">{extra}</div>}
        </div>
      )}
      <div className={`lms-card__body ${bodyFlush ? 'lms-card__body--flush' : ''}`}>{children}</div>
    </div>
  );
}
