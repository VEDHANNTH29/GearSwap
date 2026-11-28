import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import CompleteProfileModal from './components/CompleteProfileModal';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Marketplace from './pages/Marketplace';
import MyListings from './pages/MyListings';
import PostItem from './pages/PostItem';
import RequestsDashboard from './pages/RequestsDashboard';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-transparent text-[#29236F]">
          <Navbar />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/marketplace"
              element={
                <ProtectedRoute>
                  <Marketplace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/post-item"
              element={
                <ProtectedRoute>
                  <PostItem />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-listings"
              element={
                <ProtectedRoute>
                  <MyListings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests"
              element={
                <ProtectedRoute>
                  <RequestsDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <CompleteProfileModal />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
