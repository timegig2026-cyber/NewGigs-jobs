import React, { useState } from 'react';
import {
  X,
  Heart,
  MapPin,
  Navigation,
  Check,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  ShoppingBag,
  Tag,
  Pencil,
  Trash2,
  Maximize2
} from 'lucide-react';
import { MarketplaceItem, UserProfile } from '../types';
import { CurrencyInfo, formatCurrencyAmount } from '../utils/currency';
import { formatDistanceMiles } from '../utils/distance';

interface MarketplaceDetailModalProps {
  item: MarketplaceItem;
  currency: CurrencyInfo;
  user?: UserProfile | null;
  distanceMiles?: number | null;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onFlyToLocation?: (lat: number, lon: number, title: string) => void;
  onArrangeViewing: (itemId: string, details: { date: string; time: string; note: string }) => void;
  onBuyItem: (itemId: string) => void;
  onEditItem?: (item: MarketplaceItem) => void;
  onDeleteItem?: (itemId: string) => void;
}

export function isMarketplaceOwner(
  item: MarketplaceItem,
  user: UserProfile | null | undefined
): boolean {
  if (!user) return false;
  if (item.sellerId && item.sellerId === user.id) return true;
  if (
    item.sellerEmail &&
    user.email &&
    item.sellerEmail.toLowerCase() === user.email.toLowerCase()
  ) {
    return true;
  }
  if (!item.sellerId && !item.sellerEmail && item.sellerName === user.name) {
    return true;
  }
  return false;
}

export default function MarketplaceDetailModal({
  item,
  currency,
  user,
  distanceMiles,
  onClose,
  onToggleSave,
  onFlyToLocation,
  onArrangeViewing,
  onBuyItem,
  onEditItem,
  onDeleteItem
}: MarketplaceDetailModalProps) {
  const isOwner = isMarketplaceOwner(item, user);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const galleryImages = (
    item.images && item.images.length > 0
      ? item.images
      : item.image
      ? [item.image]
      : []
  ).filter(Boolean);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isImageFullScreen, setIsImageFullScreen] = useState(false);
  const [imageError, setImageError] = useState<Record<number, boolean>>({});
  const [showViewingForm, setShowViewingForm] = useState(false);
  const [viewingDate, setViewingDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split('T')[0];
  });
  const [viewingTime, setViewingTime] = useState('14:00');
  const [viewingNote, setViewingNote] = useState('');
  const [viewingConfirmed, setViewingConfirmed] = useState(false);
  const [buyConfirmed, setBuyConfirmed] = useState(false);
  const [messageText, setMessageText] = useState('Hi, is this still available?');
  const [messageSent, setMessageSent] = useState(false);

  const itemCurrency = item.currencyCode || currency.code;
  const formattedPrice =
    item.price === 0 ? 'FREE' : formatCurrencyAmount(item.price, itemCurrency);

  const currentImage = galleryImages[activeImageIdx];
  const hasValidImage = Boolean(currentImage && !imageError[activeImageIdx]);

  const handlePrevImage = () => {
    setActiveImageIdx((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setActiveImageIdx((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1));
  };

  const handleViewingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingDate || !viewingTime) return;
    onArrangeViewing(item.id, {
      date: viewingDate,
      time: viewingTime,
      note: viewingNote.trim()
    });
    setViewingConfirmed(true);
    setShowViewingForm(false);
  };

  const handleBuy = () => {
    if (item.status === 'sold') return;
    onBuyItem(item.id);
    setBuyConfirmed(true);
  };

  const handleSendMessage = () => {
    if (!messageText.trim()) return;
    setMessageSent(true);
    setTimeout(() => {
      setMessageSent(false);
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-[3500] bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Image Carousel */}
        <div className="relative aspect-[4/3] bg-gray-900 overflow-hidden flex-shrink-0">
          {hasValidImage ? (
            <img
              src={currentImage}
              alt={`${item.title} photo ${activeImageIdx + 1}`}
              referrerPolicy="no-referrer"
              onClick={() => setIsImageFullScreen(true)}
              onError={() =>
                setImageError((prev) => ({ ...prev, [activeImageIdx]: true }))
              }
              className="w-full h-full object-cover cursor-zoom-in"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-300 p-6 text-center">
              <Tag className="w-12 h-12 mb-2 text-slate-400" />
              <p className="text-sm font-semibold">{item.category}</p>
              <p className="text-xs text-slate-400 mt-0.5">{item.title}</p>
            </div>
          )}

          {/* Top Bar Controls */}
          <div className="absolute top-3 right-3 flex items-center gap-2">
            {hasValidImage && (
              <button
                type="button"
                onClick={() => setIsImageFullScreen(true)}
                className="p-2.5 bg-black/55 hover:bg-black/75 rounded-full text-white transition-colors"
                aria-label="View image full screen"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleSave(item.id)}
              className="p-2.5 bg-black/55 hover:bg-black/75 rounded-full text-white transition-colors"
              aria-label="Save item"
            >
              <Heart
                className={`w-4 h-4 ${
                  item.saved ? 'fill-red-500 text-red-500' : 'text-white'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 bg-black/55 hover:bg-black/75 rounded-full text-white transition-colors"
              aria-label="Close listing details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Image Counter & Arrows */}
          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/55 hover:bg-black/75 rounded-full text-white transition-colors"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/55 hover:bg-black/75 rounded-full text-white transition-colors"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/65 text-white text-xs font-semibold rounded-lg tabular-nums">
                {activeImageIdx + 1} / {galleryImages.length}
              </div>
            </>
          )}

          {/* Listing Status Indicator */}
          {item.status === 'sold' && (
            <div className="absolute bottom-3 left-3 px-3 py-1 bg-red-600 text-white text-xs font-bold rounded-lg">
              Sold
            </div>
          )}
          {item.status === 'viewing_arranged' && (
            <div className="absolute bottom-3 left-3 px-3 py-1 bg-amber-500 text-white text-xs font-bold rounded-lg">
              Viewing Arranged
            </div>
          )}
        </div>

        {/* Thumbnail Strip when multiple photos */}
        {galleryImages.length > 1 && (
          <div className="flex gap-2 px-5 pt-3 overflow-x-auto">
            {galleryImages.map((imgSrc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${
                  activeImageIdx === idx
                    ? 'border-[#242526] scale-95'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={imgSrc}
                  alt={`Thumbnail ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className="p-5 flex-1 flex flex-col gap-4">
          {/* Title & Price */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black text-gray-900 tabular-nums">
                {formattedPrice}
              </h2>
              <h3 className="text-base font-semibold text-gray-800 mt-0.5">
                {item.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-gray-500 mt-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  {item.location}
                </span>
                {typeof distanceMiles === 'number' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-blue-600 tabular-nums">
                      {formatDistanceMiles(distanceMiles)}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{item.condition}</span>
                <span aria-hidden="true">·</span>
                <span>Listed {item.datePosted}</span>
              </div>
            </div>
          </div>

          {/* Owner Controls: Edit or Delete Own Post (from Map or Marketplace) */}
          {isOwner && (onEditItem || onDeleteItem) && (
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-700">
                Your Listing
              </span>
              {!confirmDelete ? (
                <div className="flex items-center gap-2">
                  {onEditItem && (
                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      className="px-3 py-1.5 bg-white hover:bg-gray-100 border border-gray-300 text-gray-900 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Post
                    </button>
                  )}
                  {onDeleteItem && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="px-3 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-red-700">
                    Remove from map & app?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteItem?.(item.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold"
                  >
                    Confirm Delete
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Primary Actions: Arrange Viewing or Buy */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={item.status === 'sold'}
              onClick={() => setShowViewingForm((prev) => !prev)}
              className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                item.status === 'sold'
                  ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                  : 'bg-white hover:bg-gray-50 text-gray-900 border-gray-300'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Arrange Viewing</span>
            </button>

            <button
              type="button"
              disabled={item.status === 'sold'}
              onClick={handleBuy}
              className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                item.status === 'sold'
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-[#242526] hover:bg-black text-white shadow-sm'
              }`}
            >
              {item.status === 'sold' ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Purchased</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>{item.price === 0 ? 'Claim Item' : `Buy · ${formattedPrice}`}</span>
                </>
              )}
            </button>
          </div>

          {/* Viewing Feedback */}
          {viewingConfirmed && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-medium flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>
                Viewing arranged for {viewingDate} at {viewingTime}. The seller has been notified.
              </span>
            </div>
          )}

          {/* Purchase Feedback */}
          {buyConfirmed && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-medium flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>
                Order confirmed for {formattedPrice}. Seller pickup & handover details sent to your Alerts.
              </span>
            </div>
          )}

          {/* Arrange Viewing Form */}
          {showViewingForm && item.status !== 'sold' && (
            <form
              onSubmit={handleViewingSubmit}
              className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3"
            >
              <h4 className="text-xs font-bold text-gray-900">
                Choose Date & Time to Inspect Item
              </h4>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      required
                      value={viewingDate}
                      onChange={(e) => setViewingDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Time
                  </label>
                  <div className="relative flex items-center">
                    <Clock className="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" />
                    <input
                      type="time"
                      required
                      value={viewingTime}
                      onChange={(e) => setViewingTime(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Note to Seller (Optional)
                </label>
                <input
                  type="text"
                  value={viewingNote}
                  onChange={(e) => setViewingNote(e.target.value)}
                  placeholder="e.g. Meeting near main entrance"
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowViewingForm(false)}
                  className="flex-1 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-semibold rounded-xl hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl"
                >
                  Confirm Viewing
                </button>
              </div>
            </form>
          )}

          {/* Description */}
          <div className="border-t border-gray-100 pt-3">
            <h4 className="text-xs font-bold text-gray-900 mb-1">
              Description
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">
              {item.description}
            </p>
          </div>

          {/* Seller Info + Map Focus */}
          <div className="border-t border-gray-100 pt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={
                  item.sellerAvatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    item.sellerName
                  )}&background=242526&color=ffffff`
                }
                alt={item.sellerName}
                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
              />
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-gray-900 truncate">
                  {item.sellerName}
                </h4>
                <p className="text-[11px] text-gray-500">
                  Verified Marketplace Seller
                </p>
              </div>
            </div>

            {item.coordinates && onFlyToLocation && (
              <button
                type="button"
                onClick={() => {
                  const coords = item.coordinates!;
                  onClose();
                  onFlyToLocation(
                    coords[0],
                    coords[1],
                    `Marketplace: ${item.title} (${formattedPrice})`
                  );
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                View on Map
              </button>
            )}
          </div>

          {/* Quick Message Box */}
          <div className="bg-gray-50 rounded-2xl p-3 border border-gray-200/80">
            <p className="text-xs font-medium text-gray-700 mb-2">
              Message seller directly
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleSendMessage}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  messageSent
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#242526] hover:bg-black text-white'
                }`}
              >
                {messageSent ? (
                  <span className="flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    Sent
                  </span>
                ) : (
                  'Send'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* True Edge-to-Edge Full-Screen Image Viewer */}
      {isImageFullScreen && hasValidImage && (
        <div className="fixed inset-0 z-[5000] bg-black flex flex-col items-center justify-center select-none">
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
            <div className="px-3 py-1.5 bg-black/60 text-white text-xs font-semibold rounded-full tabular-nums">
              {galleryImages.length > 1
                ? `${activeImageIdx + 1} / ${galleryImages.length}`
                : item.title}
            </div>
            <button
              type="button"
              onClick={() => setIsImageFullScreen(false)}
              className="p-2.5 bg-white/15 hover:bg-white/25 text-white rounded-full transition-colors"
              aria-label="Exit full screen image"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <img
            src={currentImage}
            alt={`${item.title} full screen`}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-full w-auto h-auto object-contain"
          />

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-3 bg-white/15 hover:bg-white/25 rounded-full text-white transition-colors"
                aria-label="Previous full screen photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-3 bg-white/15 hover:bg-white/25 rounded-full text-white transition-colors"
                aria-label="Next full screen photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
