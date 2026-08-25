/**
 * 小标签
 */
export default function Tag({ className = '', children }) {
  return <span className={`lms-tag ${className}`}>{children}</span>;
}
