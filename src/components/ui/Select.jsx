/**
 * 下拉选择
 * @param {object} props
 * @param {string} [props.label]
 * @param {string} [props.error]
 * @param {Array<{value:string,label:string}>} [props.options]
 * @param {string|number} [props.value]
 * @param {string} [props.placeholder]
 * @param {(v:string)=>void} [props.onChange]
 */
export default function Select({
  label,
  error,
  options = [],
  value,
  placeholder = '请选择',
  onChange,
  className = '',
  id,
  ...rest
}) {
  const fieldCls = ['lms-field', error ? 'lms-field--error' : ''].filter(Boolean).join(' ');

  return (
    <div className={fieldCls}>
      {label && (
        <label className="lms-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="lms-field__wrap">
        <select
          id={id}
          className={`lms-select ${className}`}
          value={value ?? ''}
          onChange={(e) => onChange && onChange(e.target.value)}
          {...rest}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      {error && <div className="lms-field__error">{error}</div>}
    </div>
  );
}
