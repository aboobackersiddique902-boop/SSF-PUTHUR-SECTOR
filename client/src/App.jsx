import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { UnitDashboard } from './pages/unit/UnitDashboard';
import { UnitParticipants } from './pages/unit/UnitParticipants';
import { SectorDashboard } from './pages/sector/SectorDashboard';
import { UnitManagement } from './pages/sector/UnitManagement';
import { CandidatesAndAttendance } from './pages/sector/CandidatesAndAttendance';
import { SectorReports } from './pages/sector/SectorReports';

const RoleRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'sector_admin' ? '/sector/dashboard' : '/unit/dashboard'}
      replace
    />
  );
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RoleRedirect />} />

          {/* Unit Admin Panel (Strictly View-Only) */}
          <Route
            path="/unit"
            element={
              <ProtectedRoute allowedRoles={['unit_admin']}>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<UnitDashboard />} />
            <Route path="participants" element={<UnitParticipants />} />
          </Route>

          {/* Sector Admin Panel (Full Control) */}
          <Route
            path="/sector"
            element={
              <ProtectedRoute allowedRoles={['sector_admin']}>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<SectorDashboard />} />
            <Route path="units" element={<UnitManagement />} />
            <Route path="attendance" element={<CandidatesAndAttendance />} />
            <Route path="reports" element={<SectorReports />} />
          </Route>

          <Route path="*" element={<RoleRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
