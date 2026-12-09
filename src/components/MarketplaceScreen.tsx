import React, { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Heart,
  MapPin,
  Tag,
  X,
  DollarSign,
  Navigation,
  Pencil,
  Trash2
} from 'lucide-react';
import { MarketplaceItem, UserProfile } from '../types';
import { CurrencyInfo, formatCurrencyAmount } from '../utils/currency';
import { calculateDistanceMiles, formatDistanceMiles } from '../utils/distance';
import MarketplaceDetailModal, { isMarketplaceOwner } from './MarketplaceDetailModal';
import ListingFormModal from './ListingFormModal';

interface MarketplaceScreenProps {
  items: MarketplaceItem[];
  currency: CurrencyInfo;
  userCoords: [number, number] | null;
  onRequestLocation?: () => void;
  onFlyToLocation: (lat: number, lon: number, title: string) => void;
  onAddItem: (item: MarketplaceItem) => void;
  onUpdateItem: (item: MarketplaceItem) => void;
  onDeleteItem: (itemId: string) => void;
  onToggleSaveItem: (id: string) => void;
  onArrangeViewing: (itemId: string, details: { date: string; time: string; note: string }) => void;
  onBuyItem: (itemId: string) => void;
  user: UserProfile | null;
  onFullScreenOverlayChange?: (open: boolean) => void;
}

const MILE_OPTIONS = [
  { label: 'All Distances', value: null },
  { label: 'Within 5 mi', value: 5 },
  { label: 'Within 10 mi', value: 10 },
  { label: 'Within 25 mi', value: 25 },
  { label: 'Within 50 mi', value: 50 },
  { label: 'Within 100 mi', value: 100 }
] as const;

export default function MarketplaceScreen({
  items,
  currency,
  userCoords,
  onRequestLocation,
  onFlyToLocation,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onToggleSaveItem,
  onArrangeViewing,
  onBuyItem,
  user,
  onFullScreenOverlayChange
}: MarketplaceScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [maxMiles, setMaxMiles] = useState<number | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MarketplaceItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const selectedItem = items.find((i) => i.id === selectedItemId) || null;

  useEffect(() => {
    onFullScreenOverlayChange?.(Boolean(selectedItem || showCreateForm || editingItem));
    return () => {
      onFullScreenOverlayChange?.(false);
    };
  }, [selectedItem, showCreateForm, editingItem, onFullScreenOverlayChange]);

  const categories = [
    'All',
    'Vehicles',
    'Rentals',
    'Electronics',
    'Furniture',
    'Apparel',
    'Tools',
    'Free'
  ];

  // Enrich items with distance in miles from user's location
  const itemsWithDistance = items.map((item) => {
    const distanceMiles =
      userCoords && item.coordinates
        ? calculateDistanceMiles(
            userCoords[0],
            userCoords[1],
            item.coordinates[0],
            item.coordinates[1]
          )
        : null;
    return { item, distanceMiles };
  });

  const filteredItems = itemsWithDistance
    .filter(({ item, distanceMiles }) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.location.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === 'All' ||
        (selectedCategory === 'Free'
          ? item.price === 0
          : item.category.toLowerCase() === selectedCategory.toLowerCase());

      const matchesDistance =
        maxMiles === null ||
        (distanceMiles !== null && distanceMiles <= maxMiles);

      return matchesSearch && matchesCategory && matchesDistance;
    })
    .sort((a, b) => {
      if (maxMiles !== null && a.distanceMiles !== null && b.distanceMiles !== null) {
        return a.distanceMiles - b.distanceMiles;
      }
      if (a.distanceMiles !== null && b.distanceMiles !== null) {
        return a.distanceMiles - b.distanceMiles;
      }
      return 0;
    });

  const selectedItemDistance =
    selectedItem && userCoords && selectedItem.coordinates
      ? calculateDistanceMiles(
          userCoords[0],
          userCoords[1],
          selectedItem.coordinates[0],
          selectedItem.coordinates[1]
        )
      : null;

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 max-w-5xl mx-auto w-full">
      {/* Facebook Marketplace Style Header */}
      <div className="mb-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Market
            </h1>
            <span className="hidden sm:inline-block text-xs font-medium text-gray-500">
              {currency.code} · Local Deals
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Nearby Miles Selector */}
            <div className="relative flex items-center">
              <MapPin className="w-3.5 h-3.5 text-blue-600 absolute left-3 pointer-events-none" />
              <select
                value={maxMiles === null ? 'all' : String(maxMiles)}
                onChange={(e) => {
                  const val = e.target.value;
                  const nextMiles = val === 'all' ? null : Number(val);
                  setMaxMiles(nextMiles);
                  if (nextMiles !== null && !userCoords && onRequestLocation) {
                    onRequestLocation();
                  }
                }}
                aria-label="Filter nearby listings by miles"
                className="pl-8 pr-7 py-2 bg-white border border-gray-200 hover:border-gray-300 rounded-full text-xs font-semibold text-gray-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#242526] cursor-pointer"
              >
                {MILE_OPTIONS.map((opt) => (
                  <option
                    key={opt.label}
                    value={opt.value === null ? 'all' : String(opt.value)}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Sell Button */}
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#242526] hover:bg-black text-white text-xs font-bold rounded-full shadow-xs transition-all active:scale-95 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Sell</span>
            </button>
          </div>
        </div>

        {/* Location hint if user filtered by miles without coordinates */}
        {maxMiles !== null && !userCoords && (
          <div className="mb-3 px-3.5 py-2.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between gap-2 text-xs text-blue-900">
            <span>Turn on location access to measure distance in miles from you.</span>
            {onRequestLocation && (
              <button
                type="button"
                onClick={onRequestLocation}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold whitespace-nowrap shrink-0 flex items-center gap-1"
              >
                <Navigation className="w-3 h-3" />
                Enable Location
              </button>
            )}
          </div>
        )}

        {/* Marketplace Search */}
        <div className="relative mb-3">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Market..."
            className="w-full pl-10 pr-9 py-2.5 bg-gray-100 hover:bg-gray-200/70 focus:bg-white border border-transparent focus:border-gray-300 rounded-full text-sm text-gray-900 focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-full"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap shrink-0 transition-all ${
                selectedCategory === cat
                  ? 'bg-[#242526] text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredItems.map(({ item, distanceMiles }) => {
            const coverImage =
              item.images && item.images.length > 0 ? item.images[0] : item.image;
            const photoCount = item.images?.length || (item.image ? 1 : 0);
            const itemPriceText =
              item.price === 0
                ? 'FREE'
                : formatCurrencyAmount(item.price, item.currencyCode || currency.code);
            const isOwner = isMarketplaceOwner(item, user);

            return (
              <div
                key={item.id}
                onClick={() => setSelectedItemId(item.id)}
                className="group bg-white rounded-2xl overflow-hidden border border-gray-200/70 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col"
              >
                {/* Product Image or Clean Category Fallback */}
                <div className="relative aspect-square bg-gray-100 overflow-hidden">
                  {coverImage && !brokenThumbs[item.id] ? (
                    <img
                      src={coverImage}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenThumbs((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 p-4 text-center">
                      <Tag className="w-8 h-8 mb-1.5 text-slate-400" />
                      <span className="text-xs font-semibold text-slate-600 line-clamp-1">
                        {item.category}
                      </span>
                    </div>
                  )}

                  {/* Save Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSaveItem(item.id);
                    }}
                    className="absolute top-2 right-2 p-1.5 bg-black/45 hover:bg-black/65 backdrop-blur-xs rounded-full text-white transition-colors"
                    title="Save item"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        item.saved ? 'fill-red-500 text-red-500' : 'text-white'
                      }`}
                    />
                  </button>

                  {photoCount > 1 && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/60 text-white text-[10px] font-semibold rounded-md tabular-nums">
                      {photoCount} photos
                    </span>
                  )}

                  {item.status === 'sold' && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-red-600 text-white text-[10px] font-bold rounded-md">
                      Sold
                    </span>
                  )}
                  {item.status === 'viewing_arranged' && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-amber-500 text-white text-[10px] font-bold rounded-md">
                      Viewing
                    </span>
                  )}
                  {item.status !== 'sold' &&
                    item.status !== 'viewing_arranged' &&
                    item.price === 0 && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-md">
                        Free
                      </span>
                    )}
                </div>

                {/* Product Info */}
                <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-baseline justify-between gap-1">
                      <div className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight tabular-nums">
                        {itemPriceText}
                      </div>
                      {distanceMiles !== null && (
                        <span className="text-[10px] font-semibold text-blue-600 tabular-nums whitespace-nowrap">
                          {formatDistanceMiles(distanceMiles)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-xs sm:text-sm text-gray-800 font-normal line-clamp-1 mt-0.5">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-1 text-[11px] text-gray-500 mt-1 truncate">
                      <MapPin className="w-3 h-3 text-gray-400 flex-shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  </div>

                  {/* Owner Quick Edit / Delete */}
                  {isOwner && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="pt-2 border-t border-gray-100 flex items-center justify-between gap-1.5"
                    >
                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1 w-full">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteItem(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="flex-1 py-1 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold rounded-lg"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 bg-gray-100 text-gray-700 text-[10px] font-semibold rounded-lg"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            className="flex-1 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="flex-1 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 mt-4">
          <div className="w-16 h-16 bg-gray-100 text-[#242526] rounded-2xl flex items-center justify-center mx-auto mb-3">
            <DollarSign className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-gray-900">
            No Market Listings Found
          </h3>
          <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
            {maxMiles !== null
              ? `No listings found within ${maxMiles} miles of your location.`
              : searchQuery
              ? `No items found matching "${searchQuery}".`
              : 'Be the first to create a listing on Market!'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            {maxMiles !== null && (
              <button
                type="button"
                onClick={() => setMaxMiles(null)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-xl transition-all"
              >
                Show All Distances
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="px-5 py-2.5 bg-[#242526] hover:bg-black text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
            >
              Create Listing
            </button>
          </div>
        </div>
      )}

      {/* Item Details Modal */}
      {selectedItem && (
        <MarketplaceDetailModal
          item={selectedItem}
          currency={currency}
          user={user}
          distanceMiles={selectedItemDistance}
          onClose={() => setSelectedItemId(null)}
          onToggleSave={onToggleSaveItem}
          onFlyToLocation={onFlyToLocation}
          onArrangeViewing={onArrangeViewing}
          onBuyItem={onBuyItem}
          onEditItem={(itemToEdit) => {
            setSelectedItemId(null);
            setEditingItem(itemToEdit);
          }}
          onDeleteItem={(id) => {
            onDeleteItem(id);
            setSelectedItemId(null);
          }}
        />
      )}

      {/* Full-Screen Create Listing Board */}
      {showCreateForm && (
        <ListingFormModal
          currency={currency}
          userCoords={userCoords}
          user={user}
          onSave={(newItem) => {
            onAddItem(newItem);
            setShowCreateForm(false);
          }}
          onClose={() => setShowCreateForm(false)}
        />
      )}

      {/* Full-Screen Edit Listing Board */}
      {editingItem && (
        <ListingFormModal
          currency={currency}
          userCoords={userCoords}
          user={user}
          initialItem={editingItem}
          onSave={(updatedItem) => {
            onUpdateItem(updatedItem);
            setEditingItem(null);
          }}
          onClose={() => setEditingItem(null)}
        />
      )}
    </div>
  );
}
