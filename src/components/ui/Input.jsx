/**
 * 输入框
 * @param {object} props
 * @param {string} [props.label]
 * @param {string} [props.error]
 * @param {React.ReactNode} [props.prefix] 前缀图标
 * @param {string} [props.className]
 */
export default function Input({ label, error, prefix, className = '', id, ...rest }) {
  const fieldCls = [
    'lms-field',
    prefix ? 'lms-field--has-prefix' : '',
    error ? 'lms-field--error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={fieldCls}>
      {label && (
        <label className="lms-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="lms-field__wrap">
        {prefix && <span className="lms-field__prefix">{prefix}</span>}
        <input id={id} className={`lms-input ${className}`} {...rest} />
      </div>
      {error && <div className="lms-field__error">{error}</div>}
    </div>
  );
}
