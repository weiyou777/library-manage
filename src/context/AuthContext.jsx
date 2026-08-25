import { createContext, useContext, useMemo, useReducer, useCallback } from 'react';
import authService from '../services/authService.js';

const AuthContext = createContext(null);

/**
 * 登录态 reducer
 * state: { user, isAuthenticated }
 */
function authReducer(state, action) {
  switch (action.type) {
    case 'LOGIN':
      return { user: action.payload, isAuthenticated: true };
    case 'LOGOUT':
      return { user: null, isAuthenticated: false };
    default:
      return state;
  }
}

function init() {
  const user = authService.getCurrentUser();
  return { user, isAuthenticated: !!user };
}

/**
 * AuthProvider：管理全局登录态
 * login(username, password) → 成功返回 user，失败返回 null，账号禁用抛错
 * logout() → 清除会话并 dispatch LOGOUT
 */
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, undefined, init);

  const login = useCallback((username, password) => {
    // authService.login 账号禁用会抛 Error，由调用方捕获
    const user = authService.login(username, password);
    if (user) {
      authService.setCurrentUser(user);
      dispatch({ type: 'LOGIN', payload: user });
    }
    return user;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    dispatch({ type: 'LOGOUT' });
  }, []);

  const value = useMemo(
    () => ({
      user: state.user,
      isAuthenticated: state.isAuthenticated,
      login,
      logout,
    }),
    [state.user, state.isAuthenticated, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** useAuth：获取登录态与登录/登出方法 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用');
  return ctx;
}

export default { AuthProvider, useAuth };
