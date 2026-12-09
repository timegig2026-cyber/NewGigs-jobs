import React, { useState, useRef } from 'react';
import { MapPin, Loader2, Navigation } from 'lucide-react';
import { SearchResult } from '../types';

interface LocationAutocompleteInputProps {
  value: string;
  onChange: (
    locationText: string,
    coords?: [number, number] | null,
    province?: string
  ) => void;
  userCoords: [number, number] | null;
  placeholder?: string;
  label?: string;
  required?: boolean;
  coords?: [number, number] | null;
}

export default function LocationAutocompleteInput({
  value,
  onChange,
  userCoords,
  placeholder = 'Search street, area, or city...',
  label = 'Area / Location',
  required = true,
  coords
}: LocationAutocompleteInputProps) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const debounceRef = useRef<number | null>(null);

  const handleInputChange = (nextVal: string) => {
    onChange(nextVal, null);

    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }

    if (nextVal.trim().length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            nextVal.trim()
          )}&limit=5&addressdetails=1`,
          { headers: { 'Accept-Language': 'en' } }
        );
        if (res.ok) {
          const data: SearchResult[] = await res.json();
          setResults(data);
        }
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 320);
  };

  const handleSelectSuggestion = (res: SearchResult) => {
    const addr = res.address;
    const primary =
      addr?.road ||
      addr?.suburb ||
      addr?.city ||
      addr?.town ||
      res.display_name.split(',')[0];
    const secondary = addr?.city || addr?.town || addr?.state || addr?.country || '';
    const displayLabel =
      secondary && primary !== secondary
        ? `${primary}, ${secondary}`
        : res.display_name.split(',').slice(0, 2).join(',').trim();
    const region = addr?.state || addr?.country || '';

    onChange(displayLabel, [parseFloat(res.lat), parseFloat(res.lon)], region);
    setResults([]);
  };

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    const resolveCoords = async (lat: number, lon: number) => {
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
          const region = addr?.state || country || '';
          onChange(
            [place, country].filter(Boolean).join(', ') ||
              `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
            [lat, lon],
            region
          );
        } else {
          onChange(`${lat.toFixed(4)}, ${lon.toFixed(4)}`, [lat, lon]);
        }
      } catch {
        onChange(`${lat.toFixed(4)}, ${lon.toFixed(4)}`, [lat, lon]);
      } finally {
        setResults([]);
        setIsLocating(false);
      }
    };

    if (userCoords) {
      await resolveCoords(userCoords[0], userCoords[1]);
      return;
    }

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolveCoords(pos.coords.latitude, pos.coords.longitude),
        () => setIsLocating(false),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
      );
    } else {
      setIsLocating(false);
    }
  };

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
          {label}
        </label>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
        >
          {isLocating ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Navigation className="w-3 h-3" />
          )}
          Use Current
        </button>
      </div>

      <div className="relative">
        <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
        {isSearching && (
          <Loader2 className="w-4 h-4 text-gray-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {coords && (
        <p className="text-[11px] text-emerald-700 font-medium mt-1">
          Location pinned ({coords[0].toFixed(4)}, {coords[1].toFixed(4)})
        </p>
      )}

      {results.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl z-30 max-h-48 overflow-y-auto divide-y divide-gray-100">
          {results.map((res) => (
            <button
              key={res.place_id}
              type="button"
              onClick={() => handleSelectSuggestion(res)}
              className="w-full text-left px-3.5 py-2.5 text-xs text-gray-700 hover:bg-blue-50/60 flex items-start gap-2 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600 mt-0.5 flex-shrink-0" />
              <span className="line-clamp-2">{res.display_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
