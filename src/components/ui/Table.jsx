import EmptyState from './EmptyState.jsx';

/**
 * 表格
 * @param {object} props
 * @param {Array<{title:string,dataKey:string,render?:(val,row,idx)=>React.ReactNode,width?:string|number,align?:'left'|'center'|'right'}>} props.columns
 * @param {Array<object>} [props.data]
 * @param {string} [props.emptyText]
 * @param {string} [props.rowKey] 行唯一字段，默认取 index
 * @param {boolean} [props.bordered]
 */
export default function Table({
  columns = [],
  data = [],
  emptyText = '暂无数据',
  rowKey,
  bordered = false,
}) {
  const isEmpty = !data || data.length === 0;

  return (
    <div className="lms-table-wrap">
      <table className="lms-table" style={bordered ? { border: '1px solid var(--color-border-light)' } : undefined}>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th
                key={col.dataKey || i}
                style={{ width: col.width, textAlign: col.align || 'left' }}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isEmpty ? (
            <tr>
              <td colSpan={columns.length} style={{ border: 'none' }}>
                <EmptyState text={emptyText} />
              </td>
            </tr>
          ) : (
            data.map((row, idx) => (
              <tr key={rowKey ? row[rowKey] : idx}>
                {columns.map((col, ci) => {
                  const val = col.dataKey ? row[col.dataKey] : null;
                  return (
                    <td key={col.dataKey || ci} style={{ textAlign: col.align || 'left' }}>
                      {col.render ? col.render(val, row, idx) : val}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
