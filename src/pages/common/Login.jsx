import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button, Input, useToast } from '../../components/ui/index.js';
import './Login.css';

const HOME_BY_ROLE = {
  admin: '/admin/dashboard',
  student: '/student/home',
};

const QUICK_LOGINS = [
  { label: '管理员', account: 'admin', password: 'admin123', icon: '🛡️' },
  { label: '学生', account: 's001', password: '123456', icon: '🎓' },
];

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // 登录按钮默认带引导脉冲，输入框获得焦点或登录成功后移除
  const [guide, setGuide] = useState(true);

  const dismissGuide = () => setGuide(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('请输入账号和密码');
      return;
    }

    setLoading(true);
    try {
      const user = login(username.trim(), password);
      if (!user) {
        setError('账号或密码错误，请重试');
        setLoading(false);
        return;
      }
      setGuide(false);
      toast.success(`欢迎回来，${user.name}`);
      const target = HOME_BY_ROLE[user.role] || '/login';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || '登录失败');
      setLoading(false);
    }
  };

  const fillQuick = (q) => {
    setUsername(q.account);
    setPassword(q.password);
    setError('');
    setGuide(true);
  };

  return (
    <div className="login-page">
      <div className="glass-strong login-card stagger-in">
        <div className="login-card__brand">
          <div className="login-card__logo" aria-hidden>
            <svg viewBox="0 0 48 48" width="46" height="46" fill="none">
              <defs>
                <linearGradient id="loginLogoGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
              <path
                d="M8 10c0-1.1.9-2 2-2h12c2.2 0 4 1.8 4 4v26c0-1.1-.9-2-2-2H10c-1.1 0-2-.9-2-2V10z"
                fill="url(#loginLogoGrad)"
              />
              <path
                d="M40 10c0-1.1-.9-2-2-2H26c-2.2 0-4 1.8-4 4v26c0-1.1.9-2 2-2h14c1.1 0 2-.9 2-2V10z"
                fill="url(#loginLogoGrad)"
                opacity="0.82"
              />
            </svg>
          </div>
        </div>
        <h1 className="login-card__title">图书馆管理系统</h1>
        <p className="login-card__subtitle">知识殿堂 · 借阅管理 · 智慧服务</p>

        {error && <div className="login-card__error login-card__error--shake">{error}</div>}

        <form className="login-card__form" onSubmit={handleSubmit}>
          <Input
            label="账号"
            id="login-username"
            prefix={<span>👤</span>}
            placeholder="请输入账号"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onFocus={dismissGuide}
            autoComplete="username"
          />
          <Input
            label="密码"
            id="login-password"
            type="password"
            prefix={<span>🔒</span>}
            placeholder="请输入密码"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={dismissGuide}
            autoComplete="current-password"
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className={guide ? 'guide-pulse' : ''}
            style={{ marginTop: 8 }}
          >
            登 录
          </Button>
        </form>

        <div className="login-card__hint">
          <div className="login-card__hint-title">快捷登录 · 点击即可填充</div>
          <div className="login-card__chips">
            {QUICK_LOGINS.map((q) => (
              <button
                key={q.account}
                type="button"
                className="login-chip"
                onClick={() => fillQuick(q)}
                title={`填充 ${q.label} 账号`}
              >
                <span className="login-chip__icon">{q.icon}</span>
                <span className="login-chip__text">
                  <span className="login-chip__role">{q.label}</span>
                  <span className="login-chip__cred">
                    {q.account} / {q.password}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
