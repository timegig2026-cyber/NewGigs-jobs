import React, { useState } from 'react';
import {
  User,
  Star,
  Award,
  MapPin,
  Settings,
  Bell,
  LogOut,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Pencil,
  Check,
  X,
  UserPlus,
  Camera
} from 'lucide-react';
import { UserProfile } from '../types';

interface ProfileScreenProps {
  user: UserProfile | null;
  onLogout: () => void;
  onOpenAuth: () => void;
  onOpenVerification?: () => void;
  onUpdateProfile?: (updatedUser: UserProfile) => void;
}

export default function ProfileScreen({
  user,
  onLogout,
  onOpenAuth,
  onOpenVerification,
  onUpdateProfile
}: ProfileScreenProps) {
  const [availableForGigs, setAvailableForGigs] = useState(true);
  const [locationSharing, setLocationSharing] = useState(true);
  const [notifyMatches, setNotifyMatches] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editLocation, setEditLocation] = useState(user?.location || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editRole, setEditRole] = useState<UserProfile['role']>(user?.role || 'both');

  const isMissingVerification = user && (!user.hasFaceSelfie || !user.idDocumentName);

  const handleStartEdit = () => {
    if (!user) return;
    setEditName(user.name);
    setEditLocation(user.location);
    setEditBio(user.bio);
    setEditRole(user.role);
    setIsEditingProfile(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !onUpdateProfile) return;
    onUpdateProfile({
      ...user,
      name: editName.trim() || user.name,
      location: editLocation.trim() || user.location,
      bio: editBio.trim() || user.bio,
      role: editRole
    });
    setIsEditingProfile(false);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full">
      {!user ? (
        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm text-center my-6">
          <div className="w-20 h-20 bg-gray-100 text-[#242526] rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No Profile Found</h2>
          <p className="text-xs text-gray-500 mb-6">
            Sign in with Google or your email to access your profile, post gigs, and view Marketplace.
          </p>
          <button
            onClick={onOpenAuth}
            className="w-full py-3.5 bg-[#242526] hover:bg-black text-white rounded-2xl font-semibold shadow-md transition-all active:scale-95"
          >
            Sign In / Sign Up
          </button>
        </div>
      ) : (
        <>
          {/* Profile Header Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
              <div className="relative">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-24 h-24 rounded-full object-cover border-4 border-gray-100 shadow-md"
                />
                {onUpdateProfile ? (
                  <label
                    className="absolute bottom-0 right-0 w-8 h-8 bg-[#242526] hover:bg-black border-2 border-white rounded-full flex items-center justify-center text-white cursor-pointer shadow-sm transition-colors"
                    title="Update Face Selfie"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result !== 'string') return;
                          const img = new Image();
                          img.onload = () => {
                            const size = 360;
                            const canvas = document.createElement('canvas');
                            canvas.width = size;
                            canvas.height = size;
                            const ctx = canvas.getContext('2d');
                            if (ctx) {
                              const minSide = Math.min(img.width, img.height);
                              const sx = (img.width - minSide) / 2;
                              const sy = (img.height - minSide) / 2;
                              ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
                              onUpdateProfile({
                                ...user,
                                avatar: canvas.toDataURL('image/jpeg', 0.85),
                                hasFaceSelfie: true
                              });
                            }
                          };
                          img.src = reader.result;
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                ) : (
                  <span className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-2 border-white rounded-full flex items-center justify-center text-white text-[10px]">
                    ✓
                  </span>
                )}
              </div>

              <div className="flex-1 w-full">
                {isEditingProfile ? (
                  <form onSubmit={handleSaveProfile} className="space-y-3 text-left">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Name
                        </label>
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#242526]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Location
                        </label>
                        <input
                          type="text"
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#242526]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Role
                      </label>
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as UserProfile['role'])}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:bg-white focus:outline-none"
                      >
                        <option value="both">Buyer, Seller & GiG Seeker</option>
                        <option value="seeker">GiG Seeker</option>
                        <option value="poster">Marketplace Seller & GiG Poster</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Bio
                      </label>
                      <textarea
                        rows={2}
                        value={editBio}
                        onChange={(e) => setEditBio(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#242526]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-3.5 py-2 bg-[#242526] hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="text-2xl font-bold text-gray-900 flex items-center justify-center sm:justify-start gap-2">
                          {user.name}
                          <CheckCircle2 className="w-5 h-5 text-blue-500" />
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">{user.email}</p>
                      </div>

                      <div className="flex items-center justify-center sm:justify-end gap-2">
                        <span className="px-3 py-1 bg-gray-100 text-gray-800 text-xs font-semibold rounded-full uppercase tracking-wider">
                          {user.role}
                        </span>
                        {onUpdateProfile && (
                          <button
                            type="button"
                            onClick={handleStartEdit}
                            className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition-colors"
                            title="Edit Profile"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-gray-600 mt-3 leading-relaxed">
                      {user.bio}
                    </p>

                    <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-gray-500 mt-2">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      <span>{user.location}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Direct user to complete verification if selfie or ID missing */}
            {isMissingVerification && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center text-red-600 flex-shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-red-900">Verification Incomplete</h4>
                    <p className="text-[11px] text-red-700 mt-0.5 leading-normal">
                      {!user.hasFaceSelfie && !user.idDocumentName
                        ? "You haven't captured a live face selfie or uploaded an ID document."
                        : !user.hasFaceSelfie
                        ? "You need to capture a live face selfie to display your profile logo on the map."
                        : "You need to upload an ID document to complete identity verification."}
                    </p>
                    {onOpenVerification && (
                      <button
                        type="button"
                        onClick={onOpenVerification}
                        className="mt-2.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all active:scale-95 flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Complete Verification Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Verification under review status */}
            {!isMissingVerification && user.verificationStatus === 'under_review' && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 flex-shrink-0">
                  <Clock className="w-4 h-4 animate-spin" style={{ animationDuration: '6s' }} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-900">ID Verification in Progress (25 Hours)</h4>
                  <p className="text-[11px] text-amber-700">Your profile logo is active on the map, and you have full access to use all features while under review.</p>
                </div>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-gray-100 text-center">
              <div className="p-3 bg-gray-50 rounded-2xl">
                <div className="flex items-center justify-center gap-1 text-amber-500 font-bold text-base">
                  <Star className="w-4 h-4 fill-current" />
                  {user.rating}
                </div>
                <span className="text-[11px] text-gray-400 font-medium">Rating</span>
              </div>

              <div className="p-3 bg-gray-50 rounded-2xl">
                <div className="flex items-center justify-center gap-1 text-[#242526] font-bold text-base">
                  <Award className="w-4 h-4" />
                  {user.completedGigs}
                </div>
                <span className="text-[11px] text-gray-400 font-medium">GiGs Done</span>
              </div>

              <div className="p-3 bg-gray-50 rounded-2xl">
                <div className="text-emerald-600 font-bold text-base">100%</div>
                <span className="text-[11px] text-gray-400 font-medium">On-Time</span>
              </div>
            </div>
          </div>

          {/* Preferences & Settings */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-6 space-y-4">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
              <Settings className="w-4 h-4 text-gray-400" />
              GiG & Account Preferences
            </h3>

            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Available for Instant GiGs</p>
                    <p className="text-xs text-gray-400">Shows your active status badge on your Seeker posts</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={availableForGigs}
                  onChange={(e) => setAvailableForGigs(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Share Real-Time Location</p>
                    <p className="text-xs text-gray-400">Calculates accurate distance to posted gigs and marketplace items</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={locationSharing}
                  onChange={(e) => setLocationSharing(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Notify Nearby GiGs & Marketplace</p>
                    <p className="text-xs text-gray-400">Receive alerts when items or tasks are posted within 5 km</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyMatches}
                  onChange={(e) => setNotifyMatches(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
              </label>
            </div>
          </div>

          {/* Account Actions */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                onLogout();
                onOpenAuth();
              }}
              className="w-full py-3.5 bg-[#242526] hover:bg-black text-white rounded-2xl font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Sign Up / Switch Email Account</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-3.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out (Keep Profile Saved)</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
