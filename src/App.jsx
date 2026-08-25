import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './components/ui/index.js';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/common/Login.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import StudentLayout from './pages/student/StudentLayout.jsx';

// 已实现页面
import BookList from './pages/admin/BookList.jsx';
import CategoryManage from './pages/admin/CategoryManage.jsx';
import PurchaseManage from './pages/admin/PurchaseManage.jsx';
import ReaderList from './pages/admin/ReaderList.jsx';
import MemberLevels from './pages/admin/MemberLevels.jsx';
import StudyRoomManage from './pages/admin/StudyRoomManage.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Stats from './pages/admin/Stats.jsx';
import FineManage from './pages/admin/FineManage.jsx';
import BorrowRecords from './pages/admin/BorrowRecords.jsx';
import BookSearch from './pages/student/BookSearch.jsx';
import StudyRoom from './pages/student/StudyRoom.jsx';
import MyBorrows from './pages/student/MyBorrows.jsx';
import MyReservations from './pages/student/MyReservations.jsx';
import MyFines from './pages/student/MyFines.jsx';
import Feedback from './pages/student/Feedback.jsx';
import Home from './pages/student/Home.jsx';
import FeedbackManage from './pages/admin/FeedbackManage.jsx';
import Notifications from './pages/common/Notifications.jsx';
import BookDetail from './pages/common/BookDetail.jsx';

function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* 登录 */}
            <Route path="/login" element={<Login />} />

            {/* 管理员端 */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="books" element={<BookList />} />
              <Route path="categories" element={<CategoryManage />} />
              <Route path="purchases" element={<PurchaseManage />} />
              <Route path="borrow-records" element={<BorrowRecords />} />
              <Route path="fines" element={<FineManage />} />
              <Route path="readers" element={<ReaderList />} />
              <Route path="member-levels" element={<MemberLevels />} />
              <Route path="study-room" element={<StudyRoomManage />} />
              <Route path="stats" element={<Stats />} />
              <Route path="feedback" element={<FeedbackManage />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="book/:id" element={<BookDetail />} />
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </Route>

            {/* 学生端 */}
            <Route
              path="/student"
              element={
                <ProtectedRoute role="student">
                  <StudentLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/student/home" replace />} />
              <Route path="home" element={<Home />} />
              <Route path="search" element={<BookSearch />} />
              <Route path="reservations" element={<MyReservations />} />
              <Route path="my-borrows" element={<MyBorrows />} />
              <Route path="study-room" element={<StudyRoom />} />
              <Route path="fines" element={<MyFines />} />
              <Route path="feedback" element={<Feedback />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="book/:id" element={<BookDetail />} />
              <Route path="*" element={<Navigate to="/student/home" replace />} />
            </Route>

            {/* 根路径与 404 → 登录页 */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}

export default App;
