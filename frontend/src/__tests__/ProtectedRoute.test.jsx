import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ProtectedRoute from '../components/ProtectedRoute';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('ProtectedRoute', () => {
  it('shows session verification state while loading', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, loading: true });

    render(
      <MemoryRouter initialEntries={['/marketplace']}>
        <ProtectedRoute>
          <div>Marketplace Content</div>
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(screen.getByText(/Verifying student session/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors to login', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, loading: false });

    render(
      <MemoryRouter initialEntries={['/marketplace']}>
        <Routes>
          <Route
            path="/marketplace"
            element={
              <ProtectedRoute>
                <div>Marketplace Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Marketplace Content')).not.toBeInTheDocument();
  });

  it('renders protected content for authenticated students', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true, loading: false });

    render(
      <MemoryRouter initialEntries={['/marketplace']}>
        <ProtectedRoute>
          <div>Marketplace Content</div>
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(screen.getByText('Marketplace Content')).toBeInTheDocument();
  });
});
