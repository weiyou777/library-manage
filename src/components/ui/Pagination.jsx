/**
 * 简易分页
 * @param {object} props
 * @param {number} props.current 当前页（从 1 开始）
 * @param {number} props.total 总条数
 * @param {number} [props.pageSize=10]
 * @param {(page:number)=>void} props.onChange
 */
export default function Pagination({ current, total, pageSize = 10, onChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) {
    return (
      <div className="lms-pagination">
        <span>共 {total} 条</span>
      </div>
    );
  }

  const pages = [];
  const add = (p) => pages.push(p);
  const window = 1; // 当前页前后各显示 1 页
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || (p >= current - window && p <= current + window)) {
      add(p);
    } else if (pages[pages.length - 1] !== '...') {
      add('...');
    }
  }

  return (
    <div className="lms-pagination">
      <span style={{ marginRight: 8 }}>共 {total} 条</span>
      <button
        className="lms-pagination__btn"
        disabled={current <= 1}
        onClick={() => onChange(current - 1)}
      >
        ‹
      </button>
      {pages.map((p, i) =>
        p === '...' ? (
          <span key={`e${i}`} style={{ padding: '0 4px' }}>
            …
          </span>
        ) : (
          <button
            key={p}
            className={`lms-pagination__btn ${p === current ? 'lms-pagination__btn--active' : ''}`}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        )
      )}
      <button
        className="lms-pagination__btn"
        disabled={current >= totalPages}
        onClick={() => onChange(current + 1)}
      >
        ›
      </button>
    </div>
  );
}
