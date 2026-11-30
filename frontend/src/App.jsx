import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import CompleteProfileModal from './components/CompleteProfileModal';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import LandingPage from './pages/LandingPage';

const Login = lazy(() => import('./pages/Login'));
const Marketplace = lazy(() => import('./pages/Marketplace'));
const MyListings = lazy(() => import('./pages/MyListings'));
const PostItem = lazy(() => import('./pages/PostItem'));
const RequestsDashboard = lazy(() => import('./pages/RequestsDashboard'));

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-transparent text-[#29236F]">
          <Navbar />
          <Suspense fallback={<div className="min-h-[calc(100vh-72px)] bg-transparent" />}>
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
          </Suspense>
          <CompleteProfileModal />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
