const API_BASE_URL = import.meta.env.VITE_API_URL;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const PLACEHOLDER_VALUES = new Set([
  'your_cloudinary_cloud_name',
  'your_unsigned_upload_preset',
  'your_cloudinary_upload_preset',
]);

const parseJsonSafely = async (response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

export const validateImageFile = (file) => {
  if (!file) {
    return 'Please choose an image file.';
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return 'Unsupported file type. Please upload a JPG, PNG, WebP, or GIF image.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image file size must be 5 MB or smaller.';
  }
  return null;
};

export const uploadImageToCloudinary = async (file) => {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (
    !cloudName ||
    !uploadPreset ||
    PLACEHOLDER_VALUES.has(cloudName) ||
    PLACEHOLDER_VALUES.has(uploadPreset)
  ) {
    throw new Error(
      'Cloudinary upload is not configured properly. Please check VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in frontend/.env.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = await parseJsonSafely(response);

  if (!response.ok || !data.secure_url) {
    throw new Error(
      data?.error?.message || 'Image upload to Cloudinary failed. Please try again.'
    );
  }

  return data.secure_url;
};

export const createItem = async (itemData, token) => {
  const response = await fetch(`${API_BASE_URL}/api/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(itemData),
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to create listing. Please try again.');
  }

  return data;
};

export const getItems = async (filters = {}, signal) => {
  const params = new URLSearchParams();

  if (filters.category && filters.category !== 'All') {
    params.set('category', filters.category);
  }
  if (filters.listingType && filters.listingType !== 'All') {
    params.set('listingType', filters.listingType);
  }
  if (filters.department && filters.department !== 'All') {
    params.set('department', filters.department);
  }
  if (filters.semester && filters.semester !== 'All') {
    params.set('semester', filters.semester);
  }
  if (filters.search && filters.search.trim()) {
    params.set('search', filters.search.trim());
  }
  if (filters.urgentOnly) {
    params.set('urgentOnly', 'true');
  }
  if (filters.page) {
    params.set('page', String(filters.page));
  }
  if (filters.limit) {
    params.set('limit', String(filters.limit));
  }

  const queryString = params.toString();
  const url = queryString
    ? `${API_BASE_URL}/api/items?${queryString}`
    : `${API_BASE_URL}/api/items`;

  const response = await fetch(url, {
    method: 'GET',
    signal,
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to load marketplace items.');
  }

  return data;
};

export const getMyItems = async (token) => {
  const response = await fetch(`${API_BASE_URL}/api/items/my-items`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to load your listings.');
  }

  return data;
};

export const deleteItem = async (itemId, token) => {
  const response = await fetch(`${API_BASE_URL}/api/items/${itemId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafely(response);

  if (!response.ok) {
    throw new Error(data.message || 'Failed to delete listing.');
  }

  return data;
};
