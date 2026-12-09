import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Star, MapPin, CheckCircle, Navigation, Check, UserPlus, X, Briefcase, Camera, ChevronRight } from 'lucide-react';
import { Seeker, SearchResult, UserProfile } from '../types';
import { CurrencyInfo, formatLocalRate } from '../utils/currency';
import { calculateDistanceMiles, formatDistanceMiles } from '../utils/distance';
import { getInitialsSvgDataUrl, isRealFaceSelfie, resolveHirerSelfie, resolveSeekerSelfie } from '../utils/avatars';
import { isOwnSeekerPost } from '../utils/ownership';
import LocationAutocompleteInput from './LocationAutocompleteInput';
import SeekerProfileModal from './SeekerProfileModal';

interface SeekersScreenProps {
  seekers: Seeker[];
  user: UserProfile | null;
  currency: CurrencyInfo;
  userCoords: [number, number] | null;
  onFlyToLocation: (lat: number, lon: number, title: string) => void;
  onAddSeeker?: (seeker: Seeker) => void;
  onHireSeeker: (seekerId: string, details: { task: string; hours: string; note: string }) => void;
  onFullScreenOverlayChange?: (open: boolean) => void;
}

export default function SeekersScreen({
  seekers,
  user,
  currency,
  userCoords,
  onFlyToLocation,
  onAddSeeker,
  onHireSeeker,
  onFullScreenOverlayChange
}: SeekersScreenProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedSeekerId, setSelectedSeekerId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New Seeker Form State
  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState('');
  const [skills, setSkills] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [location, setLocation] = useState('');
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);
  const [selectedProvince, setSelectedProvince] = useState('');
  const [bio, setBio] = useState('');
  const [customSelfie, setCustomSelfie] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const effectiveSeekerSelfie =
    customSelfie ||
    (isRealFaceSelfie(user?.avatar) ? user!.avatar : '') ||
    '';

  const selectedSeeker = seekers.find((s) => s.id === selectedSeekerId) || null;

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    onFullScreenOverlayChange?.(Boolean(selectedSeeker || showCreateModal));
    return () => {
      onFullScreenOverlayChange?.(false);
    };
  }, [selectedSeeker, showCreateModal, onFullScreenOverlayChange]);

  useEffect(() => {
    if (!showCreateModal) {
      stopCamera();
    }
    return () => stopCamera();
  }, [showCreateModal]);

  const startCamera = async () => {
    setCameraError('');
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 640 }
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch {
      setCameraError('Camera unavailable here. Use Upload Photo instead.');
      setIsCameraActive(false);
    }
  };

  const captureLiveSelfie = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const vw = video.videoWidth || 480;
      const vh = video.videoHeight || 480;
      const minSide = Math.min(vw, vh);
      const sx = (vw - minSide) / 2;
      const sy = (vh - minSide) / 2;
      ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
      setCustomSelfie(canvas.toDataURL('image/jpeg', 0.85));
      stopCamera();
    }
  };

  const openCreateModal = () => {
    if (!name && user?.name) {
      setName(user.name);
    }
    setCameraError('');
    setShowCreateModal(true);
  };

  const handleSeekerSelfieUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        stopCamera();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const filteredSeekers = seekers.filter((seeker) => {
    const query = filterQuery.toLowerCase();
    return (
      seeker.name.toLowerCase().includes(query) ||
      seeker.role.toLowerCase().includes(query) ||
      seeker.location.toLowerCase().includes(query) ||
      seeker.province.toLowerCase().includes(query) ||
      seeker.skills.some((s) => s.toLowerCase().includes(query))
    );
  });

  const selectedSeekerDistance =
    selectedSeeker && userCoords
      ? calculateDistanceMiles(
          userCoords[0],
          userCoords[1],
          selectedSeeker.coordinates[0],
          selectedSeeker.coordinates[1]
        )
      : null;

  const handleCreateSeeker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !role || !hourlyRate || !location) return;

    let finalCoords: [number, number] | null = selectedCoords;
    if (!finalCoords && location.trim()) {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            location.trim()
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

    const newSeeker: Seeker = {
      id: 'sk_' + Date.now(),
      userId: user?.id,
      name,
      role,
      skills: skills
        ? skills.split(',').map((s) => s.trim()).filter(Boolean)
        : ['General Labor', 'Handyman'],
      hourlyRate: formatLocalRate(hourlyRate.includes('/hr') ? hourlyRate : `${hourlyRate}/hr`, currency),
      rating: 5.0,
      reviewsCount: 1,
      location,
      province: selectedProvince || currency.countryCode,
      coordinates:
        finalCoords ||
        (userCoords
          ? [userCoords[0] + (Math.random() - 0.5) * 0.02, userCoords[1] + (Math.random() - 0.5) * 0.02]
          : [43.6532 + (Math.random() - 0.5) * 0.04, -79.3832 + (Math.random() - 0.5) * 0.04]),
      availableNow: true,
      avatar:
        customSelfie ||
        (isRealFaceSelfie(user?.avatar) ? user!.avatar : '') ||
        getInitialsSvgDataUrl(name, '#242526'),
      bio: bio || 'Available for immediate local gigs, tasks, and assistance.'
    };

    if (onAddSeeker) {
      onAddSeeker(newSeeker);
    }
    setShowCreateModal(false);

    // Reset
    setName(user?.name || '');
    setRole('');
    setSkills('');
    setHourlyRate('');
    setLocation('');
    setSelectedCoords(null);
    setSelectedProvince('');
    setBio('');
    setCustomSelfie('');
  };

  const groupedContacts = useMemo(() => {
    const sorted = [...filteredSeekers].sort((a, b) =>
      a.name.trim().localeCompare(b.name.trim(), undefined, { sensitivity: 'base' })
    );

    const groups: { letter: string; items: Seeker[] }[] = [];
    const byLetter = new Map<string, Seeker[]>();

    sorted.forEach((seeker) => {
      const firstChar = (seeker.name || '').trim().charAt(0).toUpperCase();
      const letter = /^[A-Z]$/.test(firstChar) ? firstChar : '#';
      const existing = byLetter.get(letter);
      if (existing) {
        existing.push(seeker);
      } else {
        const list = [seeker];
        byLetter.set(letter, list);
        groups.push({ letter, items: list });
      }
    });

    return groups;
  }, [filteredSeekers]);

  const availableLetters = useMemo(
    () => new Set(groupedContacts.map((g) => g.letter)),
    [groupedContacts]
  );

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('');

  const jumpToLetter = (letter: string) => {
    const el = document.getElementById(`seeker-contact-group-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 max-w-4xl mx-auto w-full">
      {/* Top Search Bar with embedded Create Seeker icon */}
      <div className="sticky top-0 z-20 pb-3">
        <div className="relative flex items-center bg-white/95 backdrop-blur-md rounded-full shadow-sm border border-gray-200/90 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all px-1">
          <div className="pl-3.5 text-gray-400">
            <Search className="w-5 h-5" />
          </div>

          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Search contacts by name, skill, role, or area..."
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

            {/* Create Seeker Icon Inside Search Bar */}
            <button
              type="button"
              onClick={openCreateModal}
              className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1 group"
              title="Create Seeker Contact"
              aria-label="Create Seeker Contact"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contact Directory Subheader */}
        {seekers.length > 0 && (
          <div className="flex items-center justify-between px-2 pt-2.5 text-xs text-gray-600 font-medium">
            <span>
              {filteredSeekers.length}{' '}
              {filteredSeekers.length === 1 ? 'Seeker Contact' : 'Seeker Contacts'}
            </span>
            <span className="text-gray-500">Tap any contact to view full profile</span>
          </div>
        )}
      </div>

      {/* Contact List + A-Z Quick Jump Strip */}
      <div className="relative flex gap-2 pb-8">
        <div className="flex-1 min-w-0 space-y-5">
          {groupedContacts.length > 0 ? (
            groupedContacts.map((group) => (
              <section
                key={group.letter}
                id={`seeker-contact-group-${group.letter}`}
                className="scroll-mt-24"
              >
                {/* Alphabetical Contact Section Header */}
                <div className="px-3 pb-1.5 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-gray-700 tracking-wide">
                    {group.letter}
                  </span>
                  <span className="text-[11px] text-gray-400 font-medium">
                    {group.items.length}
                  </span>
                </div>

                {/* Contact Bubble List Container */}
                <div className="bg-white/92 backdrop-blur-md rounded-[1.75rem] border border-white shadow-[0_10px_30px_rgba(15,23,42,0.07)] divide-y divide-gray-100 overflow-hidden">
                  {group.items.map((seeker) => {
                    const ownPost = isOwnSeekerPost(seeker, user);
                    const resolvedSelfie = resolveSeekerSelfie(seeker, user);
                    const resolvedHirer = resolveHirerSelfie(seeker, user);
                    const distanceMiles = userCoords
                      ? calculateDistanceMiles(
                          userCoords[0],
                          userCoords[1],
                          seeker.coordinates[0],
                          seeker.coordinates[1]
                        )
                      : null;

                    return (
                      <div
                        key={seeker.id}
                        onClick={() => setSelectedSeekerId(seeker.id)}
                        className="p-4 sm:px-5 hover:bg-blue-50/45 transition-colors cursor-pointer flex flex-col gap-3"
                      >
                        <div className="flex items-center gap-3.5 sm:gap-4">
                          {/* Circular Contact Face Selfie */}
                          <div className="relative shrink-0">
                            <img
                              src={resolvedSelfie}
                              alt={seeker.name}
                              className="w-14 h-14 rounded-full object-cover shadow-sm border-2 border-white bg-[#242526]"
                            />
                            {seeker.hired && resolvedHirer ? (
                              <img
                                src={resolvedHirer}
                                alt={seeker.hiredByName || 'Hiring user'}
                                title={
                                  seeker.hiredByName
                                    ? `Hired by ${seeker.hiredByName}`
                                    : 'Hired'
                                }
                                className="w-6 h-6 rounded-full object-cover border-2 border-white shadow-xs absolute -bottom-1 -right-1 bg-blue-600"
                              />
                            ) : (
                              seeker.availableNow && (
                                <span
                                  className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"
                                  title="Available now"
                                />
                              )
                            )}
                          </div>

                          {/* Primary Contact Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <h3 className="font-bold text-gray-900 text-base truncate">
                                  {seeker.name}
                                </h3>
                                <CheckCircle className="w-4 h-4 text-blue-500 shrink-0" />
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-sm sm:text-base font-extrabold text-gray-900 tabular-nums">
                                  {formatLocalRate(seeker.hourlyRate, currency)}
                                </span>
                                <ChevronRight className="w-4 h-4 text-gray-400" />
                              </div>
                            </div>

                            <p className="text-xs font-semibold text-blue-600 truncate">
                              {seeker.role}
                            </p>

                            <div className="flex items-center gap-2 text-xs text-gray-500 mt-1 flex-wrap">
                              <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                                <Star className="w-3.5 h-3.5 fill-current" />
                                {seeker.rating} ({seeker.reviewsCount})
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-gray-600">
                                <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                {seeker.location}
                                {seeker.province ? `, ${seeker.province}` : ''}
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

                        {/* Contact Details Line + Actions */}
                        <div className="pl-[4.35rem] space-y-2">
                          <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                            {seeker.bio}
                          </p>

                          {seeker.skills && seeker.skills.length > 0 && (
                            <p className="text-[11px] text-gray-500 font-medium">
                              Skills: {seeker.skills.join(' · ')}
                            </p>
                          )}

                          {seeker.hired && (
                            <p className="text-[11px] font-semibold text-emerald-700">
                              {seeker.hiredByName
                                ? `Hired by ${seeker.hiredByName}`
                                : 'Currently Hired'}
                              {seeker.hiredTask ? ` · ${seeker.hiredTask}` : ''}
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
                                  seeker.coordinates[0],
                                  seeker.coordinates[1],
                                  `${seeker.name} (${seeker.role})`
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-full bg-blue-50/80 hover:bg-blue-100/80 transition-colors"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              Map
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedSeekerId(seeker.id)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 ${
                                ownPost
                                  ? 'bg-gray-100 hover:bg-gray-200 text-gray-800'
                                  : seeker.hired
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-[#242526] hover:bg-black text-white'
                              }`}
                            >
                              {ownPost ? (
                                <span>Your Contact</span>
                              ) : seeker.hired ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  Hired · Details
                                </>
                              ) : (
                                <>
                                  <Briefcase className="w-3.5 h-3.5" />
                                  View &amp; Hire
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          ) : seekers.length === 0 ? (
          <div className="bg-white/92 backdrop-blur-md rounded-3xl p-10 text-center border border-white shadow-sm">
            <div className="w-14 h-14 bg-gray-100 text-[#242526] rounded-2xl flex items-center justify-center mx-auto mb-3">
              <UserPlus className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">No Seekers Yet</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
              Tap the user icon inside the search bar above to create and pin a seeker profile.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 px-5 py-2.5 bg-[#242526] hover:bg-black text-white text-xs font-semibold rounded-full shadow-sm transition-all active:scale-95"
            >
              Create Seeker Profile
            </button>
          </div>
        ) : (
          <div className="bg-white/92 backdrop-blur-md rounded-3xl p-10 text-center border border-white shadow-sm">
            <p className="text-sm text-gray-500">No seeker contacts found matching "{filterQuery}".</p>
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

        {/* Right-Hand A-Z Contact Index Bar */}
        {groupedContacts.length > 1 && (
          <nav
            aria-label="Contact alphabetical index"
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

      {/* Create Seeker Profile Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[3000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                Create Seeker Profile
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSeeker} className="space-y-4">
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {effectiveSeekerSelfie ? (
                      <img
                        src={effectiveSeekerSelfie}
                        alt={name || 'Face selfie'}
                        className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                        <Camera className="w-5 h-5" />
                      </div>
                    )}
                    <p className="text-xs text-blue-900 font-medium leading-snug">
                      Face selfie shown on your Seeker post on the map for all users to see.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={isCameraActive ? stopCamera : startCamera}
                      className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-bold transition-colors"
                    >
                      {isCameraActive ? 'Cancel' : 'Camera'}
                    </button>
                    <label className="px-2.5 py-1.5 bg-white hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-[11px] font-bold cursor-pointer transition-colors">
                      {effectiveSeekerSelfie ? 'Change' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        onChange={handleSeekerSelfieUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {cameraError && (
                  <p className="text-[11px] text-amber-800 bg-amber-100/80 px-2.5 py-1.5 rounded-lg">
                    {cameraError}
                  </p>
                )}

                {isCameraActive && (
                  <div className="relative bg-black rounded-2xl overflow-hidden aspect-square max-w-[190px] mx-auto flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={captureLiveSelfie}
                      className="absolute bottom-2.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-bold shadow-md flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Take Selfie
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Liam Anderson"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Role / Specialty
                </label>
                <input
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Electrician, Courier, Photographer, Cleaner"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Hourly Rate ({currency.code})
                </label>
                <input
                  type="text"
                  required
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  placeholder={`e.g. ${currency.symbol}35/hr`}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <LocationAutocompleteInput
                label="Area / Location"
                value={location}
                coords={selectedCoords}
                userCoords={userCoords}
                placeholder="Type area, street, or city to choose..."
                onChange={(nextLoc, nextCoords, nextProvince) => {
                  setLocation(nextLoc);
                  setSelectedCoords(nextCoords ?? null);
                  if (nextProvince !== undefined) {
                    setSelectedProvince(nextProvince);
                  }
                }}
              />

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. Wiring, Installation, Diagnostics"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Short Bio & Experience
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Detail your experience, certifications, and availability..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-3 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20 transition-all active:scale-95"
                >
                  Create Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View-Only Seeker Profile Modal + Hire Flow */}
      {selectedSeeker && (
        <SeekerProfileModal
          seeker={selectedSeeker}
          user={user}
          currency={currency}
          distanceMiles={selectedSeekerDistance}
          onClose={() => setSelectedSeekerId(null)}
          onHireSeeker={onHireSeeker}
          onFlyToLocation={onFlyToLocation}
        />
      )}
    </div>
  );
}
