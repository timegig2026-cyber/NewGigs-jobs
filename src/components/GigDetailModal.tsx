import React from 'react';
import {
  X,
  ArrowLeft,
  MapPin,
  Clock,
  Flame,
  Tag,
  Check,
  Briefcase,
  Navigation,
  CheckCircle
} from 'lucide-react';
import { GiG, UserProfile } from '../types';
import { CurrencyInfo, formatLocalRate } from '../utils/currency';
import { formatDistanceMiles } from '../utils/distance';
import { resolveGigPosterSelfie } from '../utils/avatars';
import { isOwnGigPost } from '../utils/ownership';

interface GigDetailModalProps {
  gig: GiG;
  user?: UserProfile | null;
  currency: CurrencyInfo;
  distanceMiles?: number | null;
  onClose: () => void;
  onApplyGig: (gigId: string) => void;
  onFlyToLocation?: (lat: number, lon: number, title: string) => void;
}

export default function GigDetailModal({
  gig,
  user = null,
  currency,
  distanceMiles,
  onClose,
  onApplyGig,
  onFlyToLocation
}: GigDetailModalProps) {
  const formattedPay = formatLocalRate(gig.pay, currency);
  const posterAvatar = resolveGigPosterSelfie(gig, user);
  const isOwnGig = isOwnGigPost(gig, user);

  return (
    <div className="fixed inset-0 z-[3500] bg-gray-50 flex flex-col overflow-hidden animate-in fade-in duration-150">
      {/* Top Bar */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-2 min-w-0">
          {gig.urgent ? (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              Urgent GiG
            </span>
          ) : (
            <span className="text-sm font-bold text-gray-900">GiG Details</span>
          )}
        </div>

        <div className="w-16"></div>
      </div>

      {/* Scrollable Full-Screen Content */}
      <div className="flex-1 overflow-y-auto px-4 py-5 max-w-2xl mx-auto w-full space-y-5 pb-28">
        {/* Poster Header & Compensation Card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-200/80 shadow-sm">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={posterAvatar}
                alt={gig.posterName}
                className="w-16 h-16 rounded-full object-cover border-2 border-amber-400 shadow-sm bg-[#242526] shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {gig.posterName}
                  </p>
                  <CheckCircle className="w-4 h-4 text-blue-500 shrink-0" />
                </div>
                <p className="text-xs text-gray-500">GiG Poster</p>
                <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 mt-0.5">
                  <Clock className="w-3 h-3" />
                  Posted {gig.postedTime}
                </span>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200/80 rounded-2xl px-4 py-2.5 text-right shrink-0">
              <div className="text-2xl font-black text-gray-900 tabular-nums leading-tight">
                {formattedPay}
              </div>
              <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                {gig.payType} Pay
              </div>
            </div>
          </div>
        </div>

        {/* Title, Category & Location */}
        <div className="bg-white rounded-3xl p-5 border border-gray-200/80 shadow-sm space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              {gig.category}
            </span>
            {typeof distanceMiles === 'number' && (
              <span className="px-3 py-1 rounded-full bg-gray-100 text-blue-700 text-xs font-bold tabular-nums">
                {formatDistanceMiles(distanceMiles)}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-extrabold text-gray-900 leading-snug">
            {gig.title}
          </h1>

          <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
            <div className="flex items-center gap-1.5 text-sm text-gray-600">
              <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
              <span>
                {gig.location}
                {gig.province ? `, ${gig.province}` : ''}
              </span>
            </div>

            {onFlyToLocation && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFlyToLocation(
                    gig.coordinates[0],
                    gig.coordinates[1],
                    `GiG: ${gig.title} (${formattedPay})`
                  );
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-colors"
              >
                <Navigation className="w-3.5 h-3.5" />
                Focus on Map
              </button>
            )}
          </div>
        </div>

        {/* Task Details */}
        <div className="bg-white rounded-3xl p-5 border border-gray-200/80 shadow-sm space-y-2">
          <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            Task Description
          </h2>
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
            {gig.description}
          </p>
        </div>

        {/* Requirements */}
        {gig.requirements && gig.requirements.length > 0 && (
          <div className="bg-white rounded-3xl p-5 border border-gray-200/80 shadow-sm space-y-2.5">
            <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
              Requirements
            </h2>
            <div className="flex flex-wrap gap-2">
              {gig.requirements.map((req, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-800 text-xs font-semibold rounded-xl"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  {req}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Fixed Bottom Action Footer */}
      {!isOwnGig && (
        <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur-md border-t border-gray-200 px-4 py-3">
          <div className="max-w-2xl mx-auto flex items-center">
            <button
              type="button"
              onClick={() => onApplyGig(gig.id)}
              className={`w-full py-3.5 px-5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 ${
                gig.applied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#242526] hover:bg-black text-white'
              }`}
            >
              {gig.applied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Applied · Application Sent</span>
                </>
              ) : (
                <>
                  <Briefcase className="w-4 h-4" />
                  <span>Apply Now · {formattedPay}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
