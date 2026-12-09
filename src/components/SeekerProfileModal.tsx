import React, { useState } from 'react';
import {
  X,
  Star,
  MapPin,
  CheckCircle,
  Briefcase,
  Check,
  Navigation,
  Clock
} from 'lucide-react';
import { Seeker, UserProfile } from '../types';
import { CurrencyInfo, formatLocalRate } from '../utils/currency';
import { formatDistanceMiles } from '../utils/distance';
import { resolveHirerSelfie, resolveSeekerSelfie } from '../utils/avatars';
import { isOwnSeekerPost } from '../utils/ownership';

interface SeekerProfileModalProps {
  seeker: Seeker;
  user?: UserProfile | null;
  currency: CurrencyInfo;
  distanceMiles?: number | null;
  onClose: () => void;
  onHireSeeker: (
    seekerId: string,
    details: { task: string; hours: string; note: string }
  ) => void;
  onFlyToLocation?: (lat: number, lon: number, title: string) => void;
}

export default function SeekerProfileModal({
  seeker,
  user = null,
  currency,
  distanceMiles,
  onClose,
  onHireSeeker,
  onFlyToLocation
}: SeekerProfileModalProps) {
  const [showHireForm, setShowHireForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [hoursNeeded, setHoursNeeded] = useState('2');
  const [hireNote, setHireNote] = useState('');
  const [justHired, setJustHired] = useState(false);

  const formattedRate = formatLocalRate(seeker.hourlyRate, currency);
  const resolvedSeekerAvatar = resolveSeekerSelfie(seeker, user);
  const resolvedHirerAvatar = resolveHirerSelfie(seeker, user);
  const isOwnProfile = isOwnSeekerPost(seeker, user);

  const handleConfirmHire = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOwnProfile || !taskTitle.trim()) return;
    onHireSeeker(seeker.id, {
      task: taskTitle.trim(),
      hours: hoursNeeded || '1',
      note: hireNote.trim()
    });
    setJustHired(true);
    setShowHireForm(false);
  };

  return (
    <div className="fixed inset-0 z-[3500] bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Top Banner + Close */}
        <div className="relative bg-gradient-to-br from-[#242526] to-slate-800 px-6 pt-6 pb-14 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-white/15 hover:bg-white/25 rounded-full text-white transition-colors"
            aria-label="Close Seeker Profile"
          >
            <X className="w-4 h-4" />
          </button>

          <p className="text-[11px] font-semibold text-gray-300 uppercase tracking-wider">
            Seeker Profile
          </p>
        </div>

        {/* Overlapping Face Selfie Avatar */}
        <div className="px-6 -mt-12 flex items-end justify-between gap-4">
          <div className="relative">
            <img
              src={resolvedSeekerAvatar}
              alt={seeker.name}
              className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg bg-[#242526]"
            />
            {seeker.availableNow && (
              <span
                className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-2 border-white rounded-full"
                title="Available Now"
              />
            )}
          </div>

          <div className="text-right pb-1">
            <div className="text-xl font-black text-gray-900 tabular-nums">
              {formattedRate}
            </div>
            <span className="text-xs font-medium text-emerald-600">
              {seeker.availableNow ? 'Available Now' : 'On Request'}
            </span>
          </div>
        </div>

        {/* Read-Only Profile Body */}
        <div className="p-6 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-gray-900">{seeker.name}</h2>
              <CheckCircle className="w-4 h-4 text-blue-500 flex-shrink-0" />
            </div>
            <p className="text-sm font-semibold text-blue-600">{seeker.role}</p>

            <div className="flex items-center gap-2.5 text-xs text-gray-500 mt-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                <Star className="w-3.5 h-3.5 fill-current" />
                {seeker.rating} ({seeker.reviewsCount})
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-gray-600">
                <MapPin className="w-3.5 h-3.5 text-gray-400" />
                {seeker.location}, {seeker.province}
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

          {/* Read-Only About */}
          <div className="border-t border-gray-100 pt-3">
            <h3 className="text-xs font-bold text-gray-900 mb-1">About</h3>
            <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">
              {seeker.bio}
            </p>
          </div>

          {/* Read-Only Skills */}
          {seeker.skills && seeker.skills.length > 0 && (
            <div className="border-t border-gray-100 pt-3">
              <h3 className="text-xs font-bold text-gray-900 mb-2">Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {seeker.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 bg-gray-100 text-gray-700 text-xs rounded-lg font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Hire Confirmation Banner */}
          {(justHired || seeker.hired) && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl p-3 text-xs font-medium flex items-center gap-3">
              {resolvedHirerAvatar ? (
                <img
                  src={resolvedHirerAvatar}
                  alt={seeker.hiredByName || 'Hiring user'}
                  className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-xs flex-shrink-0"
                />
              ) : (
                <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-bold text-emerald-900 truncate">
                  {seeker.hiredByName
                    ? `Hire request sent by ${seeker.hiredByName}`
                    : `Hire request sent to ${seeker.name}!`}
                </p>
                <p className="text-[11px] text-emerald-700 truncate">
                  {seeker.hiredTask
                    ? `Task: ${seeker.hiredTask}`
                    : 'Check your Alerts for updates.'}
                </p>
              </div>
            </div>
          )}

          {/* Hire Seeker Form */}
          {showHireForm && !isOwnProfile && (
            <form
              onSubmit={handleConfirmHire}
              className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3"
            >
              <h4 className="text-xs font-bold text-gray-900">
                Send Hire Offer to {seeker.name}
              </h4>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Job / Task Needed
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder={`e.g. ${seeker.role} work at my address`}
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Estimated Hours
                  </label>
                  <div className="relative flex items-center">
                    <Clock className="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" />
                    <input
                      type="number"
                      min="1"
                      max="24"
                      required
                      value={hoursNeeded}
                      onChange={(e) => setHoursNeeded(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={hireNote}
                    onChange={(e) => setHireNote(e.target.value)}
                    placeholder="Start today"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowHireForm(false)}
                  className="flex-1 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-semibold rounded-xl hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl"
                >
                  Confirm Hire
                </button>
              </div>
            </form>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center gap-2.5">
            {onFlyToLocation && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFlyToLocation(
                    seeker.coordinates[0],
                    seeker.coordinates[1],
                    `${seeker.name} (${seeker.role})`
                  );
                }}
                className="py-3 px-4 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Navigation className="w-4 h-4" />
                Map
              </button>
            )}

            {isOwnProfile ? (
              <div className="flex-1 py-3 px-4 rounded-xl text-xs font-semibold bg-gray-100 text-gray-600 flex items-center justify-center gap-2">
                <span>Your Seeker Profile (Cannot Hire Yourself)</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowHireForm((prev) => !prev)}
                className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                  seeker.hired || justHired
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#242526] hover:bg-black text-white shadow-sm'
                }`}
              >
                {seeker.hired || justHired ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Hired · Send Another Offer</span>
                  </>
                ) : (
                  <>
                    <Briefcase className="w-4 h-4" />
                    <span>Hire Seeker · {formattedRate}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
