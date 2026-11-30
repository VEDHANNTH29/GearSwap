import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CATEGORIES,
  DEPARTMENTS,
  LISTING_TYPES,
  SEMESTERS,
} from '../constants/marketplace';
import { useAuth } from '../context/AuthContext';
import {
  createItem,
  uploadImageToCloudinary,
  validateImageFile,
} from '../services/itemService';

export default function PostItem() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Book',
    listingType: 'Borrow',
    price: '',
    department: DEPARTMENTS.some((d) => d.value === user?.department)
      ? user.department
      : 'IT',
    semester: 'Sem 1',
    isUrgent: false,
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSavingItem, setIsSavingItem] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const isBusy = isUploadingImage || isSavingItem;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;
    setFormData((prev) => {
      const updated = { ...prev, [name]: nextValue };
      if (name === 'listingType' && nextValue === 'Borrow') {
        updated.price = '0';
      } else if (
        name === 'listingType' &&
        prev.listingType === 'Borrow' &&
        nextValue !== 'Borrow'
      ) {
        updated.price = '';
      }
      return updated;
    });
    if (error) setError('');
  };

  const applySelectedFile = (file) => {
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setError('');
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (event) => {
    applySelectedFile(event.target.files?.[0]);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) return;
    applySelectedFile(event.dataTransfer.files?.[0]);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      return 'Please enter an item title.';
    }
    if (formData.title.trim().length > 120) {
      return 'Title must be 120 characters or fewer.';
    }
    if (!formData.description.trim()) {
      return 'Please enter an item description.';
    }
    if (formData.description.trim().length > 1000) {
      return 'Description must be 1000 characters or fewer.';
    }

    if (formData.listingType !== 'Borrow') {
      if (formData.price === '' || formData.price === null) {
        return `Please enter a ${
          formData.listingType === 'Rent' ? 'weekly rental price' : 'selling price'
        }.`;
      }
      const numericPrice = Number(formData.price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return 'Price must be a valid non-negative number.';
      }
    }

    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isBusy) return;

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    let uploadedImageUrl = '';

    try {
      if (selectedFile) {
        setIsUploadingImage(true);
        uploadedImageUrl = await uploadImageToCloudinary(selectedFile);
        setIsUploadingImage(false);
      }

      setIsSavingItem(true);

      const finalPrice =
        formData.listingType === 'Borrow' ? 0 : Number(formData.price);

      await createItem(
        {
          title: formData.title.trim(),
          description: formData.description.trim(),
          category: formData.category,
          listingType: formData.listingType,
          price: finalPrice,
          department: formData.department,
          semester: formData.semester,
          imageUrl: uploadedImageUrl,
          isUrgent: Boolean(formData.isUrgent),
        },
        token
      );

      navigate('/marketplace', {
        replace: true,
        state: { createdMessage: 'Your item has been posted to GearSwap!' },
      });
    } catch (submitError) {
      setError(submitError.message || 'Could not post item. Please try again.');
    } finally {
      setIsUploadingImage(false);
      setIsSavingItem(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-5">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#555184] hover:text-[#D58218] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-stone-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-md sm:p-8">
        <div className="mb-6 border-b border-[#E8E0D5] pb-5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#10A982]">
            New Listing
          </span>
          <h1 className="font-editorial mt-1 text-2xl font-bold tracking-tight text-[#29236F]">
            Post Your Gear or Book
          </h1>
          <p className="mt-1 text-sm text-[#555184]">
            Share textbooks, calculators, or lab equipment with students across campus.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <section className="space-y-4">
            <h2 className="font-editorial text-base font-bold text-[#29236F]">
              Product Information
            </h2>

            <div>
              <label
                htmlFor="title"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
              >
                Title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                maxLength={120}
                required
                disabled={isBusy}
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Casio fx-991EX Scientific Calculator"
                className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2.5 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
              >
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={1000}
                required
                disabled={isBusy}
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the condition, edition, or included accessories..."
                className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2.5 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="category"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
                >
                  Category
                </label>
                <select
                  id="category"
                  name="category"
                  disabled={isBusy}
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3 py-2.5 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="department"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
                >
                  Department
                </label>
                <select
                  id="department"
                  name="department"
                  disabled={isBusy}
                  value={formData.department}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3 py-2.5 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept.value} value={dept.value}>
                      {dept.label} ({dept.shortLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="semester"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
                >
                  Semester
                </label>
                <select
                  id="semester"
                  name="semester"
                  disabled={isBusy}
                  value={formData.semester}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3 py-2.5 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem.value} value={sem.value}>
                      {sem.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-[#E8E0D5] pt-5">
            <h2 className="font-editorial text-base font-bold text-[#29236F]">
              Listing Type, Pricing &amp; Availability
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]">
                  Listing Type
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {LISTING_TYPES.map((type) => {
                    const selected = formData.listingType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleChange({ target: { name: 'listingType', value: type } })
                        }
                        className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          selected
                            ? 'border-[#D58218] bg-[#F1C99B]/40 text-[#29236F]'
                            : 'border-[#E8E0D5] bg-white text-[#555184] hover:bg-[#F8F6F1] hover:text-[#29236F]'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]">
                  Initial Availability
                </span>
                <div className="flex h-10.5 items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-sm font-medium text-[#10A982]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Available upon posting</span>
                </div>
              </div>
            </div>

            {formData.listingType === 'Borrow' ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <strong>Borrow listing:</strong> Price is automatically set to{' '}
                <strong>₹0 (Free)</strong>.
              </div>
            ) : (
              <div>
                <label
                  htmlFor="price"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
                >
                  {formData.listingType === 'Rent' ? 'Price per Week' : 'Selling Price'} (₹)
                </label>
                <input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="1"
                  required
                  disabled={isBusy}
                  value={formData.price}
                  onChange={handleChange}
                  placeholder={formData.listingType === 'Rent' ? 'e.g. 50' : 'e.g. 450'}
                  className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2.5 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
                />
              </div>
            )}

            <label
              htmlFor="isUrgent"
              className={`flex items-center justify-between rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 cursor-pointer ${
                formData.isUrgent
                  ? 'border-[#1E1B4B] bg-[#1E1B4B] text-white shadow-xs'
                  : 'border-[#E5E2DC] bg-[#F7F5F0] text-[#1E1B4B] hover:bg-[#EFECE4]'
              }`}
            >
              <span>Exam Ready</span>
              <input
                id="isUrgent"
                name="isUrgent"
                type="checkbox"
                disabled={isBusy}
                checked={Boolean(formData.isUrgent)}
                onChange={handleChange}
                className="h-4 w-4 rounded accent-[#1E1B4B] cursor-pointer"
              />
            </label>
          </section>

          <section className="space-y-3 border-t border-[#E8E0D5] pt-5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="item-image"
                className="font-editorial text-base font-bold text-[#29236F]"
              >
                Item Photo
              </label>
              <span className="text-xs text-[#555184]">
                Optional · JPG, PNG, WebP, or GIF (max 5 MB)
              </span>
            </div>

            <input
              ref={fileInputRef}
              id="item-image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={isBusy}
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="space-y-3 rounded-xl border border-[#E8E0D5] bg-[#F8F6F1] p-3">
                <div className="overflow-hidden rounded-lg bg-white">
                  <img
                    src={previewUrl}
                    alt="Selected item preview"
                    className="h-56 w-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[#555184]">
                    {selectedFile?.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8E0D5] bg-white px-3 py-1.5 font-semibold text-[#29236F] hover:border-[#D58218] hover:text-[#D58218] disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Replace Image</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isBusy) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                  isDragging
                    ? 'border-[#D58218] bg-[#F1C99B]/35'
                    : 'border-[#E8E0D5] bg-[#F8F6F1]'
                }`}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E8E0D5] bg-white text-[#D58218] shadow-2xs">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#29236F]">
                    Drag &amp; drop an image here, or select a file
                  </p>
                  <p className="text-xs text-[#555184]">
                    Uploaded securely via Cloudinary
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#29236F] hover:border-[#D58218] hover:text-[#D58218] disabled:opacity-50 cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Select Image</span>
                </button>
              </div>
            )}
          </section>

          {isUploadingImage && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-[#D58218]/30 bg-[#F1C99B]/35 px-4 py-3 text-sm font-medium text-[#29236F]"
            >
              <Loader2 className="h-4 w-4 animate-spin text-[#D58218]" />
              <span>Uploading image to Cloudinary...</span>
            </div>
          )}

          {isSavingItem && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-[#D58218]/30 bg-[#F1C99B]/35 px-4 py-3 text-sm font-medium text-[#29236F]"
            >
              <Loader2 className="h-4 w-4 animate-spin text-[#D58218]" />
              <span>Saving item listing...</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D58218] px-4 py-3 text-sm font-semibold text-white shadow-2xs hover:bg-[#B86E10] disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {isUploadingImage
                ? 'Uploading Image...'
                : isSavingItem
                  ? 'Saving Listing...'
                  : 'Post Item'}
            </span>
          </button>
        </form>
      </div>
    </main>
  );
}
