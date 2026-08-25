/**
 * 统计卡片
 * @param {object} props
 * @param {React.ReactNode} [props.icon] 图标（emoji）
 * @param {string|number} [props.value]
 * @param {string} [props.title]
 * @param {{value:string,up?:boolean}|string} [props.trend]
 */
export default function StatCard({ icon = '📊', value = 0, title, trend }) {
  let trendNode = null;
  if (trend && typeof trend === 'object') {
    trendNode = (
      <div className={`lms-stat-card__trend ${trend.up ? 'lms-stat-card__trend--up' : 'lms-stat-card__trend--down'}`}>
        {trend.up ? '▲' : '▼'} {trend.value}
      </div>
    );
  } else if (typeof trend === 'string') {
    trendNode = <div className="lms-stat-card__trend lms-stat-card__trend--up">{trend}</div>;
  }

  return (
    <div className="lms-stat-card">
      <div className="lms-stat-card__icon">{icon}</div>
      <div className="lms-stat-card__main">
        <div className="lms-stat-card__title">{title}</div>
        <div className="lms-stat-card__value">{value}</div>
        {trendNode}
      </div>
    </div>
  );
}
