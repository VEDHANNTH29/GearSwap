export const CATEGORIES = [
  { value: 'Book', label: 'Books' },
  { value: 'Calculator', label: 'Calculators' },
  { value: 'Lab Gear', label: 'Lab Equipment' },
  { value: 'Other', label: 'Other' },
];

export const DEPARTMENTS = [
  { value: 'IT', label: 'Information Technology', shortLabel: 'IT' },
  { value: 'CSE', label: 'Computer Science', shortLabel: 'CSE' },
  { value: 'ECE', label: 'Electronics', shortLabel: 'ECE' },
  { value: 'EEE', label: 'Electrical', shortLabel: 'EEE' },
  { value: 'Mech', label: 'Mechanical', shortLabel: 'Mech' },
  { value: 'Civil', label: 'Civil', shortLabel: 'Civil' },
];

export const SEMESTERS = [
  { value: 'Sem 1', label: 'Semester 1' },
  { value: 'Sem 2', label: 'Semester 2' },
  { value: 'Sem 3', label: 'Semester 3' },
  { value: 'Sem 4', label: 'Semester 4' },
  { value: 'Sem 5', label: 'Semester 5' },
  { value: 'Sem 6', label: 'Semester 6' },
  { value: 'Sem 7', label: 'Semester 7' },
  { value: 'Sem 8', label: 'Semester 8' },
];

export const LISTING_TYPES = ['Borrow', 'Rent', 'Sell'];

export const AVAILABILITY_OPTIONS = [
  { value: 'Available', label: 'Available' },
  { value: 'Unavailable', label: 'Unavailable' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

export const getCategoryLabel = (value) =>
  CATEGORIES.find((cat) => cat.value === value)?.label || value;

export const getDepartmentLabel = (value) =>
  DEPARTMENTS.find((dept) => dept.value === value)?.label || value;

export const formatItemPrice = (listingType, price) => {
  if (listingType === 'Borrow') return 'Free';
  const numeric = Number(price) || 0;
  if (listingType === 'Rent') return `₹${numeric}/week`;
  return `₹${numeric}`;
};
