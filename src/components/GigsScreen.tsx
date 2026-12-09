import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, MapPin, Clock, Plus, Flame, Check, Navigation, Search, X, Camera, ChevronRight, CheckCircle } from 'lucide-react';
import { GiG, SearchResult, UserProfile } from '../types';
import { CurrencyInfo, formatLocalRate } from '../utils/currency';
import { calculateDistanceMiles, formatDistanceMiles } from '../utils/distance';
import { getInitialsSvgDataUrl, isRealFaceSelfie, resolveGigPosterSelfie } from '../utils/avatars';
import { isOwnGigPost } from '../utils/ownership';
import LocationAutocompleteInput from './LocationAutocompleteInput';
import GigDetailModal from './GigDetailModal';

interface GigsScreenProps {
  gigs: GiG[];
  user: UserProfile | null;
  currency: CurrencyInfo;
  userCoords: [number, number] | null;
  onFlyToLocation: (lat: number, lon: number, title: string) => void;
  onPostGig: (gig: GiG) => void;
  onApplyGig: (gigId: string) => void;
  onFullScreenOverlayChange?: (open: boolean) => void;
}

export default function GigsScreen({
  gigs,
  user,
  currency,
  userCoords,
  onFlyToLocation,
  onPostGig,
  onApplyGig,
  onFullScreenOverlayChange
}: GigsScreenProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [showPostModal, setShowPostModal] = useState<boolean>(false);
  const [selectedGigId, setSelectedGigId] = useState<string | null>(null);

  // New GiG Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Moving & Labor');
  const [newPay, setNewPay] = useState('');
  const [newPayType, setNewPayType] = useState<'Fixed' | 'Hourly'>('Fixed');
  const [newLocation, setNewLocation] = useState('');
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);
  const [selectedProvince, setSelectedProvince] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newUrgent, setNewUrgent] = useState(false);
  const [customSelfie, setCustomSelfie] = useState('');

  const selectedGig = gigs.find((g) => g.id === selectedGigId) || null;
  const effectivePosterSelfie =
    customSelfie ||
    (isRealFaceSelfie(user?.avatar) ? user!.avatar : '') ||
    '';

  useEffect(() => {
    onFullScreenOverlayChange?.(Boolean(showPostModal || selectedGig));
    return () => {
      onFullScreenOverlayChange?.(false);
    };
  }, [showPostModal, selectedGig, onFullScreenOverlayChange]);

  const openPostModal = () => {
    setShowPostModal(true);
  };

  const handlePosterSelfieUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          setCustomSelfie(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          setCustomSelfie(reader.result as string);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const filteredGigs = gigs.filter((gig) => {
    const query = filterQuery.toLowerCase();
    return (
      gig.title.toLowerCase().includes(query) ||
      gig.category.toLowerCase().includes(query) ||
      gig.location.toLowerCase().includes(query) ||
      gig.province.toLowerCase().includes(query) ||
      gig.description.toLowerCase().includes(query) ||
      (gig.requirements && gig.requirements.some((r) => r.toLowerCase().includes(query)))
    );
  });

  const handleCreateGig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newPay || !newLocation) return;

    let finalCoords: [number, number] | null = selectedCoords;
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
            finalCoords = [parseFloat(matches[0].lat), parseFloat(matches[0].lon)];
          }
        }
      } catch {
        // Fallback below
      }
    }

    const createdGig: GiG = {
      id: 'gig_' + Date.now(),
      posterId: user?.id,
      posterAvatar:
        customSelfie ||
        (isRealFaceSelfie(user?.avatar) ? user!.avatar : '') ||
        getInitialsSvgDataUrl(user?.name || 'Gig Poster', '#f59e0b'),
      title: newTitle,
      posterName: user?.name || 'You',
      category: newCategory,
      pay: formatLocalRate(newPay, currency),
      payType: newPay.toLowerCase().includes('/hr') ? 'Hourly' : newPayType,
      location: newLocation,
      province: selectedProvince || currency.countryCode,
      coordinates:
        finalCoords ||
        (userCoords
          ? [userCoords[0] + (Math.random() - 0.5) * 0.02, userCoords[1] + (Math.random() - 0.5) * 0.02]
          : [43.6532 + (Math.random() - 0.5) * 0.05, -79.3832 + (Math.random() - 0.5) * 0.05]),
      urgent: newUrgent,
      postedTime: 'Just now',
      description: newDescription || 'Immediate local task with fast payout upon completion.',
      requirements: ['Reliable & on time', 'Good communication'],
      applied: false
    };

    onPostGig(createdGig);
    setShowPostModal(false);

    // Reset form
    setNewTitle('');
    setNewPay('');
    setNewLocation('');
    setSelectedCoords(null);
    setSelectedProvince('');
    setNewDescription('');
    setNewUrgent(false);
    setCustomSelfie('');
  };

  const selectedGigDistance =
    selectedGig && userCoords
      ? calculateDistanceMiles(
          userCoords[0],
          userCoords[1],
          selectedGig.coordinates[0],
          selectedGig.coordinates[1]
        )
      : null;

  const groupedGigs = useMemo(() => {
    const sorted = [...filteredGigs].sort((a, b) =>
      a.title.trim().localeCompare(b.title.trim(), undefined, { sensitivity: 'base' })
    );

    const groups: { letter: string; items: GiG[] }[] = [];
    const byLetter = new Map<string, GiG[]>();

    sorted.forEach((gig) => {
      const firstChar = (gig.title || '').trim().charAt(0).toUpperCase();
      const letter = /^[A-Z]$/.test(firstChar) ? firstChar : '#';
      const existing = byLetter.get(letter);
      if (existing) {
        existing.push(gig);
      } else {
        const list = [gig];
        byLetter.set(letter, list);
        groups.push({ letter, items: list });
      }
    });

    return groups;
  }, [filteredGigs]);

  const availableLetters = useMemo(
    () => new Set(groupedGigs.map((g) => g.letter)),
    [groupedGigs]
  );

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('');

  const jumpToLetter = (letter: string) => {
    const el = document.getElementById(`gig-directory-group-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 max-w-4xl mx-auto w-full">
      {/* Top Search Bar with embedded Create GiG icon */}
      <div className="sticky top-0 z-20 pb-3">
        <div className="relative flex items-center bg-white/95 backdrop-blur-md rounded-full shadow-sm border border-gray-200/90 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all px-1">
          <div className="pl-3.5 text-gray-400">
            <Search className="w-5 h-5" />
          </div>

          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Search gigs by title, category, poster, or area..."
            className="w-full py-3.5 pl-3 pr-24 text-sm text-gray-900 placeholder-gray-400 bg-transparent focus:outline-none"
          />

          <div className="absolute right-2 flex items-center gap-1.5">
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Create GiG Icon Inside Search Bar */}
            <button
              type="button"
              onClick={openPostModal}
              className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1"
              title="Post a GiG"
              aria-label="Post a GiG"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* GiGs Directory Subheader */}
        {gigs.length > 0 && (
          <div className="flex items-center justify-between px-2 pt-2.5 text-xs text-gray-600 font-medium">
            <span>
              {filteredGigs.length}{' '}
              {filteredGigs.length === 1 ? 'Active GiG' : 'Active GiGs'}
            </span>
            <span className="text-gray-500">Tap any gig to view full screen</span>
          </div>
        )}
      </div>

      {/* GiGs Contact-Style List + A-Z Quick Jump Strip */}
      <div className="relative flex gap-2 pb-8">
        <div className="flex-1 min-w-0 space-y-5">
          {groupedGigs.length > 0 ? (
            groupedGigs.map((group) => (
              <section
                key={group.letter}
                id={`gig-directory-group-${group.letter}`}
                className="scroll-mt-24"
              >
                {/* Alphabetical GiG Section Header */}
                <div className="px-3 pb-1.5 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-gray-700 tracking-wide">
                    {group.letter}
                  </span>
                  <span className="text-[11px] text-gray-400 font-medium">
                    {group.items.length}
                  </span>
                </div>

                {/* Frosted Bubble List Container */}
                <div className="bg-white/92 backdrop-blur-md rounded-[1.75rem] border border-white shadow-[0_10px_30px_rgba(15,23,42,0.07)] divide-y divide-gray-100 overflow-hidden">
                  {group.items.map((gig) => {
                    const ownGig = isOwnGigPost(gig, user);
                    const posterAvatar = resolveGigPosterSelfie(gig, user);
                    const distanceMiles = userCoords
                      ? calculateDistanceMiles(
                          userCoords[0],
                          userCoords[1],
                          gig.coordinates[0],
                          gig.coordinates[1]
                        )
                      : null;

                    return (
                      <div
                        key={gig.id}
                        onClick={() => setSelectedGigId(gig.id)}
                        className="p-4 sm:px-5 hover:bg-blue-50/45 transition-colors cursor-pointer flex flex-col gap-3"
                      >
                        <div className="flex items-center gap-3.5 sm:gap-4">
                          {/* Circular Poster Face Selfie */}
                          <div className="relative shrink-0">
                            <img
                              src={posterAvatar}
                              alt={gig.posterName}
                              className={`w-14 h-14 rounded-full object-cover shadow-sm border-2 bg-[#242526] ${
                                gig.urgent ? 'border-amber-400' : 'border-white'
                              }`}
                            />
                            <span
                              className={`w-5 h-5 rounded-full border-2 border-white shadow-xs absolute -bottom-0.5 -right-0.5 flex items-center justify-center text-[10px] ${
                                gig.urgent ? 'bg-red-500 text-white' : 'bg-amber-500 text-white'
                              }`}
                              title={gig.urgent ? 'Urgent GiG' : gig.category}
                            >
                              {gig.urgent ? (
                                <Flame className="w-3 h-3" />
                              ) : (
                                <Briefcase className="w-2.5 h-2.5" />
                              )}
                            </span>
                          </div>

                          {/* Primary GiG Header Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <h3 className="font-bold text-gray-900 text-base truncate">
                                  {gig.title}
                                </h3>
                                <CheckCircle className="w-4 h-4 text-blue-500 shrink-0" />
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-sm sm:text-base font-extrabold text-gray-900 tabular-nums">
                                  {formatLocalRate(gig.pay, currency)}
                                </span>
                                <ChevronRight className="w-4 h-4 text-gray-400" />
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 flex-wrap">
                              <span>{gig.category}</span>
                              <span aria-hidden="true" className="text-gray-300">·</span>
                              <span className="text-gray-600 font-medium">{gig.payType}</span>
                              {gig.urgent && (
                                <>
                                  <span aria-hidden="true" className="text-gray-300">·</span>
                                  <span className="text-amber-600 font-bold">Urgent</span>
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-gray-500 mt-1 flex-wrap">
                              <span className="font-medium text-gray-700">
                                {gig.posterName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-gray-400">
                                <Clock className="w-3 h-3" />
                                {gig.postedTime}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-gray-600">
                                <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                {gig.location}
                                {gig.province ? `, ${gig.province}` : ''}
                              </span>
                              {typeof distanceMiles === 'number' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-blue-600 tabular-nums">
                                    {formatDistanceMiles(distanceMiles)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* GiG Details & Actions */}
                        <div className="pl-[4.35rem] space-y-2">
                          <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                            {gig.description}
                          </p>

                          {gig.requirements && gig.requirements.length > 0 && (
                            <p className="text-[11px] text-gray-500 font-medium">
                              Requirements: {gig.requirements.join(' · ')}
                            </p>
                          )}

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="pt-1 flex items-center gap-2 flex-wrap"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onFlyToLocation(
                                  gig.coordinates[0],
                                  gig.coordinates[1],
                                  `GiG: ${gig.title} (${formatLocalRate(gig.pay, currency)})`
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-full bg-blue-50/80 hover:bg-blue-100/80 transition-colors"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              Map
                            </button>

                            {ownGig ? (
                              <button
                                type="button"
                                onClick={() => setSelectedGigId(gig.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-800 transition-colors"
                              >
                                Your GiG Post
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onApplyGig(gig.id)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 ${
                                  gig.applied
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-[#242526] hover:bg-black text-white'
                                }`}
                              >
                                {gig.applied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    Applied
                                  </>
                                ) : (
                                  <>
                                    <Briefcase className="w-3.5 h-3.5" />
                                    Apply Now
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          ) : gigs.length === 0 ? (
            <div className="bg-white/92 backdrop-blur-md rounded-3xl p-10 text-center border border-white shadow-sm">
              <div className="w-14 h-14 bg-gray-100 text-[#242526] rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-gray-900">No Active GiGs Yet</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                Tap the plus icon inside the search bar above to post a new gig and pin it to the map.
              </p>
              <button
                type="button"
                onClick={openPostModal}
                className="mt-4 px-5 py-2.5 bg-[#242526] hover:bg-black text-white text-xs font-semibold rounded-full shadow-sm transition-all active:scale-95"
              >
                Post a GiG
              </button>
            </div>
          ) : (
            <div className="bg-white/92 backdrop-blur-md rounded-3xl p-10 text-center border border-white shadow-sm">
              <p className="text-sm text-gray-500">No gigs found matching "{filterQuery}".</p>
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                className="mt-3 text-xs font-semibold text-blue-600 hover:underline"
              >
                Clear search
              </button>
            </div>
          )}
        </div>

        {/* Right-Hand A-Z GiGs Index Bar */}
        {groupedGigs.length > 1 && (
          <nav
            aria-label="GiGs alphabetical index"
            className="sticky top-28 self-start hidden sm:flex flex-col items-center py-2 px-1 bg-white/80 backdrop-blur-md rounded-full border border-white shadow-xs select-none"
          >
            {alphabet.map((letter) => {
              const enabled = availableLetters.has(letter);
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={!enabled}
                  onClick={() => jumpToLetter(letter)}
                  className={`w-5 h-5 text-[10px] font-bold rounded-full flex items-center justify-center transition-colors ${
                    enabled
                      ? 'text-blue-600 hover:bg-blue-600 hover:text-white cursor-pointer'
                      : 'text-gray-300 cursor-default'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Post a GiG Modal */}
      {showPostModal && (
        <div className="fixed inset-0 z-[3000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-blue-600" />
                Post a New GiG
              </h3>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateGig} className="space-y-4">
              <div className="flex items-center justify-between gap-3 p-3 bg-amber-50 border border-amber-100 rounded-2xl">
                <div className="flex items-center gap-3 min-w-0">
                  {effectivePosterSelfie ? (
                    <img
                      src={effectivePosterSelfie}
                      alt={user?.name || 'Poster selfie'}
                      className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}
                  <p className="text-xs text-amber-900 font-medium leading-snug">
                    Face selfie shown on your GiG post on the live map.
                  </p>
                </div>
                <label className="px-3 py-1.5 bg-white hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 transition-colors">
                  {effectivePosterSelfie ? 'Change' : 'Add Selfie'}
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handlePosterSelfieUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  GiG Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Help Moving Sofa & 4 Boxes"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none"
                  >
                    <option value="Moving & Labor">Moving & Labor</option>
                    <option value="Yard Care">Yard Care</option>
                    <option value="Hospitality">Hospitality</option>
                    <option value="Handyman">Handyman</option>
                    <option value="Delivery">Delivery</option>
                    <option value="Cleaning">Cleaning</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Compensation ({currency.code})
                  </label>
                  <input
                    type="text"
                    required
                    value={newPay}
                    onChange={(e) => setNewPay(e.target.value)}
                    placeholder={`e.g. ${currency.symbol}80 or ${currency.symbol}30/hr`}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <LocationAutocompleteInput
                label="Location / Area / Street"
                value={newLocation}
                coords={selectedCoords}
                userCoords={userCoords}
                placeholder="Type street, neighborhood, or city to choose..."
                onChange={(nextLoc, nextCoords, nextProvince) => {
                  setNewLocation(nextLoc);
                  setSelectedCoords(nextCoords ?? null);
                  if (nextProvince !== undefined) {
                    setSelectedProvince(nextProvince);
                  }
                }}
              />

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Task Details
                </label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe the job, approximate hours, and any gear needed..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="urgentCheck"
                  checked={newUrgent}
                  onChange={(e) => setNewUrgent(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="urgentCheck" className="text-xs font-medium text-gray-700">
                  Mark as Urgent GiG (highlights on map & alert feed)
                </label>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="flex-1 py-3 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20 transition-all active:scale-95"
                >
                  Publish GiG
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen GiG Detail View */}
      {selectedGig && (
        <GigDetailModal
          gig={selectedGig}
          user={user}
          currency={currency}
          distanceMiles={selectedGigDistance}
          onClose={() => setSelectedGigId(null)}
          onApplyGig={onApplyGig}
          onFlyToLocation={onFlyToLocation}
        />
      )}
    </div>
  );
}
