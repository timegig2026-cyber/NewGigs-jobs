import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X, Loader2, Navigation2 } from 'lucide-react';
import { SearchResult } from '../types';

interface SearchBarProps {
  onSelectLocation: (lat: number, lon: number, name: string) => void;
}

export default function SearchBar({ onSelectLocation }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchSearchResults = async (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchTerm
        )}&limit=6&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );
      if (response.ok) {
        const data = await response.json();
        setResults(data);
        setIsOpen(true);
      }
    } catch (err) {
      console.error('Geocoding search error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (val.trim().length >= 2) {
      debounceTimerRef.current = setTimeout(() => {
        fetchSearchResults(val);
      }, 400);
    } else {
      setResults([]);
      setIsOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    fetchSearchResults(query);
  };

  const handleSelect = (item: SearchResult) => {
    const lat = parseFloat(item.lat);
    const lon = parseFloat(item.lon);
    onSelectLocation(lat, lon, item.display_name);
    setQuery(item.display_name.split(',')[0]);
    setIsOpen(false);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] w-[92%] max-w-lg">
      <form
        onSubmit={handleSubmit}
        className="relative flex items-center bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200/80 transition-all focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent"
      >
        <div className="pl-4 text-gray-400">
          <Search className="w-5 h-5" />
        </div>

        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          placeholder="Search area, street address, city, or province..."
          className="w-full py-3.5 pl-3 pr-20 text-sm text-gray-800 placeholder-gray-400 bg-transparent focus:outline-none"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {isLoading && <Loader2 className="w-4 h-4 text-blue-500 animate-spin mr-1" />}

          {query && !isLoading && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition-colors active:scale-95 flex items-center justify-center"
            title="Search"
          >
            <Navigation2 className="w-4 h-4 rotate-45" />
          </button>
        </div>
      </form>

      {/* Dropdown Suggestions */}
      {isOpen && (
        <div className="mt-2 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/90 overflow-hidden max-h-80 overflow-y-auto divide-y divide-gray-100">
          {results.length > 0 ? (
            results.map((item) => {
              const parts = item.display_name.split(',');
              const mainTitle = parts[0]?.trim() || item.display_name;
              const subtitle = parts.slice(1, 4).join(',').trim();

              return (
                <button
                  key={item.place_id}
                  onClick={() => handleSelect(item)}
                  type="button"
                  className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-blue-50/70 transition-colors group"
                >
                  <div className="mt-0.5 p-1.5 bg-gray-100 text-gray-500 rounded-lg group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate group-hover:text-blue-700">
                      {mainTitle}
                    </p>
                    {subtitle && (
                      <p className="text-xs text-gray-500 truncate mt-0.5">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </button>
              );
            })
          ) : hasSearched && !isLoading ? (
            <div className="px-4 py-6 text-center text-sm text-gray-500">
              No matching locations or addresses found.
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
