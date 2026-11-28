const API_BASE_URL = import.meta.env.VITE_API_URL;

const parseJsonSafely = async (response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

export const checkBackendHealth = async (signal) => {
  const response = await fetch(`${API_BASE_URL}/api/health`, { signal });
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return parseJsonSafely(response);
};

export const registerStudent = async (studentData) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(studentData),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Registration failed. Please try again.');
  }

  return data;
};

export const verifyOtp = async ({ email, otp }) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, otp }),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'OTP verification failed. Please try again.');
  }

  return data;
};

export const resendOtp = async (email) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/resend-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email }),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Could not resend OTP. Please try again.');
  }

  return data;
};

export const loginStudent = async (credentials) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    const error = new Error(data.message || 'Login failed. Please check your credentials.');
    error.status = response.status;
    error.requiresOtp = Boolean(data.requiresOtp);
    error.email = data.email;
    throw error;
  }

  return data;
};

export const googleAuth = async (credential) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ credential }),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Google sign-in failed. Please try again.');
  }

  return data;
};

export const completeStudentProfile = async (profileData, token) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/complete-profile`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(profileData),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to update student profile.');
  }

  return data;
};

export const getCurrentUser = async (token) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Session expired or invalid.');
  }

  return data;
};

export const deleteCurrentUserAccount = async (token) => {
  const response = await fetch(`${API_BASE_URL}/api/users/me`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to delete account. Please try again.');
  }

  return data;
};
