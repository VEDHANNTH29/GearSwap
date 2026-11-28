const API_BASE_URL = import.meta.env.VITE_API_URL;

const parseJsonSafely = async (response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

export const createRequest = async (requestData, token) => {
  const response = await fetch(`${API_BASE_URL}/api/requests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(requestData),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to send request. Please try again.');
  }

  return data;
};

export const getIncomingRequests = async (token) => {
  const response = await fetch(`${API_BASE_URL}/api/requests/incoming`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to load incoming requests.');
  }

  return data;
};

export const getOutgoingRequests = async (token) => {
  const response = await fetch(`${API_BASE_URL}/api/requests/outgoing`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to load your requests.');
  }

  return data;
};

export const respondToRequest = async (requestId, action, token) => {
  const response = await fetch(`${API_BASE_URL}/api/requests/${requestId}/respond`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action }),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to update request status.');
  }

  return data;
};

export const markRequestReturned = async (requestId, token) => {
  const response = await fetch(`${API_BASE_URL}/api/requests/${requestId}/return`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to confirm item return.');
  }

  return data;
};

export const submitTrustReport = async (reportData, token) => {
  const response = await fetch(`${API_BASE_URL}/api/reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(reportData),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to submit report. Please try again.');
  }

  return data;
};
