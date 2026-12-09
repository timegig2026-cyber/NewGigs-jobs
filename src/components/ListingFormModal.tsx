import React, { useState, useRef, useEffect } from 'react';
import {
  Tag,
  X,
  Camera,
  ImagePlus,
  Trash2,
  MapPin,
  Navigation,
  Loader2
} from 'lucide-react';
import { MarketplaceItem, UserProfile, SearchResult } from '../types';
import { CurrencyInfo } from '../utils/currency';

interface ListingFormModalProps {
  currency: CurrencyInfo;
  userCoords: [number, number] | null;
  user: UserProfile | null;
  initialItem?: MarketplaceItem | null;
  onSave: (item: MarketplaceItem) => void;
  onClose: () => void;
}

const MAX_LISTING_IMAGES = 4;

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 900;
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Could not process image'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export default function ListingFormModal({
  currency,
  userCoords,
  user,
  initialItem,
  onSave,
  onClose
}: ListingFormModalProps) {
  const isEditing = Boolean(initialItem);

  const [newTitle, setNewTitle] = useState(initialItem?.title || '');
  const [newPrice, setNewPrice] = useState(
    initialItem ? String(initialItem.price) : ''
  );
  const [newCategory, setNewCategory] = useState(
    initialItem?.category || 'Electronics'
  );
  const [newCondition, setNewCondition] = useState<MarketplaceItem['condition']>(
    initialItem?.condition || 'Used - Like New'
  );
  const [newLocation, setNewLocation] = useState(
    initialItem?.location || user?.location || ''
  );
  const [chosenCoords, setChosenCoords] = useState<[number, number] | null>(
    initialItem?.coordinates || userCoords
  );
  const [locationResults, setLocationResults] = useState<SearchResult[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isLocatingMe, setIsLocatingMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newDescription, setNewDescription] = useState(
    initialItem?.description || ''
  );
  const [uploadedImages, setUploadedImages] = useState<string[]>(() => {
    if (!initialItem) return [];
    if (initialItem.images && initialItem.images.length > 0) {
      return initialItem.images.slice(0, MAX_LISTING_IMAGES);
    }
    return initialItem.image ? [initialItem.image] : [];
  });
  const [uploadError, setUploadError] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const locationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!initialItem && userCoords && !chosenCoords) {
      setChosenCoords(userCoords);
    }
  }, [userCoords, chosenCoords, initialItem]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadError('');
    const remainingSlots = MAX_LISTING_IMAGES - uploadedImages.length;

    if (remainingSlots <= 0) {
      setUploadError(
        `Maximum ${MAX_LISTING_IMAGES} images allowed per listing.`
      );
      e.target.value = '';
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setUploadError(
        `Maximum ${MAX_LISTING_IMAGES} images allowed. Added ${
          filesToProcess.length
        } image${filesToProcess.length === 1 ? '' : 's'}.`
      );
    }

    try {
      const compressed = await Promise.all(
        filesToProcess.map((f) => compressImageFile(f))
      );
      setUploadedImages((prev) =>
        [...prev, ...compressed].slice(0, MAX_LISTING_IMAGES)
      );
    } catch {
      setUploadError('One or more selected files could not be loaded as images.');
    }

    e.target.value = '';
  };

  const handleRemoveUploadedImage = (idx: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== idx));
    setUploadError('');
  };

  const handleLocationInputChange = (value: string) => {
    setNewLocation(value);
    setChosenCoords(null);

    if (locationTimerRef.current) {
      window.clearTimeout(locationTimerRef.current);
    }

    if (value.trim().length < 2) {
      setLocationResults([]);
      setIsSearchingLocation(false);
      return;
    }

    setIsSearchingLocation(true);
    locationTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            value.trim()
          )}&limit=5&addressdetails=1`,
          { headers: { 'Accept-Language': 'en' } }
        );
        if (res.ok) {
          const data: SearchResult[] = await res.json();
          setLocationResults(data);
        }
      } catch {
        setLocationResults([]);
      } finally {
        setIsSearchingLocation(false);
      }
    }, 350);
  };

  const handlePickLocationResult = (result: SearchResult) => {
    const addr = result.address;
    const shortName =
      addr?.road ||
      addr?.suburb ||
      addr?.city ||
      addr?.town ||
      result.display_name.split(',')[0];
    const region = addr?.city || addr?.town || addr?.state || addr?.country || '';
    const displayLabel =
      region && shortName !== region
        ? `${shortName}, ${region}`
        : result.display_name.split(',').slice(0, 2).join(',').trim();

    setNewLocation(displayLabel);
    setChosenCoords([parseFloat(result.lat), parseFloat(result.lon)]);
    setLocationResults([]);
  };

  const handleUseCurrentLocation = async () => {
    setIsLocatingMe(true);
    const resolveCoords = async (lat: number, lon: number) => {
      setChosenCoords([lat, lon]);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
          { headers: { 'Accept-Language': 'en' } }
        );
        if (res.ok) {
          const data = await res.json();
          const addr = data.address;
          const place =
            addr?.suburb ||
            addr?.road ||
            addr?.city ||
            addr?.town ||
            addr?.village ||
            data.display_name?.split(',')[0];
          const country = addr?.country || '';
          setNewLocation(
            [place, country].filter(Boolean).join(', ') ||
              `${lat.toFixed(4)}, ${lon.toFixed(4)}`
          );
        } else {
          setNewLocation(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
        }
      } catch {
        setNewLocation(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
      } finally {
        setLocationResults([]);
        setIsLocatingMe(false);
      }
    };

    if (userCoords) {
      await resolveCoords(userCoords[0], userCoords[1]);
      return;
    }

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolveCoords(pos.coords.latitude, pos.coords.longitude);
        },
        () => {
          setIsLocatingMe(false);
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
      );
    } else {
      setIsLocatingMe(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || newPrice === '' || !newLocation.trim() || isSubmitting)
      return;

    setIsSubmitting(true);
    try {
      let finalCoords: [number, number] | undefined = chosenCoords || undefined;

      if (!finalCoords && newLocation.trim()) {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
              newLocation.trim()
            )}&limit=1`
          );
          if (res.ok) {
            const matches: SearchResult[] = await res.json();
            if (matches.length > 0) {
              finalCoords = [
                parseFloat(matches[0].lat),
                parseFloat(matches[0].lon)
              ];
            }
          }
        } catch {
          // Fallback below
        }
      }

      if (!finalCoords) {
        finalCoords =
          initialItem?.coordinates || userCoords || [43.6532, -79.3832];
      }

      const parsedPrice = parseFloat(newPrice.replace(/[^0-9.]/g, '')) || 0;
      const primaryImage = uploadedImages[0] || '';

      const savedItem: MarketplaceItem = {
        id: initialItem?.id || 'item_' + Date.now(),
        title: newTitle.trim(),
        price: parsedPrice,
        currencyCode: initialItem?.currencyCode || currency.code,
        category: newCategory,
        location: newLocation.trim(),
        coordinates: finalCoords,
        image: primaryImage,
        images: uploadedImages,
        description:
          newDescription.trim() || `Available at ${newLocation.trim()}.`,
        sellerName: initialItem?.sellerName || user?.name || 'Verified Seller',
        sellerId: initialItem?.sellerId || user?.id,
        sellerEmail: initialItem?.sellerEmail || user?.email,
        sellerAvatar: initialItem?.sellerAvatar || user?.avatar,
        datePosted: initialItem?.datePosted || 'Just now',
        condition: newCondition,
        saved: initialItem?.saved ?? false,
        status: initialItem?.status ?? 'available'
      };

      onSave(savedItem);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[3600] bg-white flex flex-col w-screen h-screen overflow-hidden">
      {/* Top Sticky Header */}
      <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-gray-200 bg-white flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <Tag className="w-5 h-5 text-[#242526]" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">
            {isEditing ? 'Edit Listing' : 'Create New Listing'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
          aria-label={isEditing ? 'Close Edit Listing' : 'Close Create Listing'}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Full-Screen Scrollable Form Body */}
      <form
        onSubmit={handleSubmit}
        className="flex-1 overflow-y-auto px-4 sm:px-8 py-6"
      >
        <div className="max-w-3xl mx-auto space-y-6 pb-8">
          {/* Upload up to 4 Photos from Device */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-gray-700" />
                Photos from Device
              </label>
              <span className="text-xs font-semibold text-gray-500 tabular-nums">
                {uploadedImages.length} / {MAX_LISTING_IMAGES} photos
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {uploadedImages.map((imgSrc, idx) => (
                <div
                  key={idx}
                  className="relative aspect-square rounded-2xl overflow-hidden border border-gray-200 bg-gray-100 group"
                >
                  <img
                    src={imgSrc}
                    alt={`Upload ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/70 text-white text-[10px] font-semibold rounded-md">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveUploadedImage(idx)}
                    className="absolute top-2 right-2 p-1.5 bg-black/65 hover:bg-red-600 text-white rounded-full transition-colors"
                    aria-label={`Remove photo ${idx + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {uploadedImages.length < MAX_LISTING_IMAGES && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-square rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#242526] bg-gray-50 hover:bg-gray-100 flex flex-col items-center justify-center gap-2 text-gray-600 transition-all p-3"
                >
                  <ImagePlus className="w-7 h-7 text-gray-500" />
                  <span className="text-xs font-semibold text-center">
                    Add Photos ({MAX_LISTING_IMAGES - uploadedImages.length} left)
                  </span>
                </button>
              )}
            </div>

            {uploadError && (
              <p className="text-xs text-red-600 font-medium mt-2">{uploadError}</p>
            )}
          </div>

          {/* Item Title */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Item Title
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="What are you selling?"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#242526] focus:outline-none"
            />
          </div>

          {/* Price (Local Currency) & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Price ({initialItem?.currencyCode || currency.code} · {currency.symbol})
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-sm font-bold text-gray-500 select-none">
                  {currency.symbol}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="0 for Free"
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#242526] focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#242526] focus:outline-none"
              >
                <option value="Electronics">Electronics</option>
                <option value="Furniture">Furniture</option>
                <option value="Vehicles">Vehicles</option>
                <option value="Tools">Tools</option>
                <option value="Apparel">Apparel</option>
                <option value="Rentals">Rentals</option>
                <option value="Free">Free Stuff</option>
              </select>
            </div>
          </div>

          {/* Condition & Chosen Map Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Condition
              </label>
              <select
                value={newCondition}
                onChange={(e) =>
                  setNewCondition(e.target.value as MarketplaceItem['condition'])
                }
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#242526] focus:outline-none"
              >
                <option value="New">New</option>
                <option value="Used - Like New">Used - Like New</option>
                <option value="Used - Good">Used - Good</option>
                <option value="Used - Fair">Used - Fair</option>
              </select>
            </div>

            <div className="relative">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-gray-700">
                  Map Location (Appears on Map)
                </label>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={isLocatingMe}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                  {isLocatingMe ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Navigation className="w-3 h-3" />
                  )}
                  Use Current Location
                </button>
              </div>

              <div className="relative">
                <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={newLocation}
                  onChange={(e) => handleLocationInputChange(e.target.value)}
                  placeholder="Search street, neighborhood, or city..."
                  className="w-full pl-10 pr-8 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#242526] focus:outline-none"
                />
                {isSearchingLocation && (
                  <Loader2 className="w-4 h-4 text-gray-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                )}
              </div>

              {chosenCoords && (
                <p className="text-[11px] text-emerald-700 font-medium mt-1">
                  Pinned coordinates ready ({chosenCoords[0].toFixed(4)},{' '}
                  {chosenCoords[1].toFixed(4)})
                </p>
              )}

              {/* Autocomplete Location Suggestions */}
              {locationResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl z-20 max-h-48 overflow-y-auto divide-y divide-gray-100">
                  {locationResults.map((res) => (
                    <button
                      key={res.place_id}
                      type="button"
                      onClick={() => handlePickLocationResult(res)}
                      className="w-full text-left px-3.5 py-2.5 text-xs text-gray-700 hover:bg-gray-50 flex items-start gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2">{res.display_name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={5}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Include details about item condition, viewing availability, pickup options, or accessories..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#242526] focus:outline-none"
            />
          </div>

          {/* Action Footer */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={onClose}
              className="sm:w-44 py-3.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3.5 text-sm font-bold text-white bg-[#242526] hover:bg-black rounded-xl shadow-md transition-all active:scale-99 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isEditing ? 'Saving Changes...' : 'Posting to Map...'}
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Post Listing to Map'
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
