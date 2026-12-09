import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Plus, Minus, Navigation, Layers } from 'lucide-react';

import SearchBar from './components/SearchBar';
import BottomNavBar from './components/BottomNavBar';
import FullScreenView from './components/FullScreenView';
import VerificationModal from './components/VerificationModal';
import MarketplaceDetailModal from './components/MarketplaceDetailModal';
import ListingFormModal from './components/ListingFormModal';
import SeekerProfileModal from './components/SeekerProfileModal';
import GigDetailModal from './components/GigDetailModal';
import {
  ScreenType,
  UserProfile,
  Seeker,
  GiG,
  NotificationItem,
  MarketplaceItem
} from './types';
import {
  CurrencyInfo,
  detectInitialCurrency,
  getCurrencyForCountry,
  formatCurrencyAmount,
  formatLocalRate
} from './utils/currency';
import { getSavedAccounts, saveUserAccount } from './utils/accounts';
import { calculateDistanceMiles } from './utils/distance';
import {
  getInitialsSvgDataUrl,
  isRealFaceSelfie,
  resolveGigPosterSelfie,
  resolveHirerSelfie,
  resolveSeekerSelfie
} from './utils/avatars';
import { isOwnGigPost, isOwnSeekerPost } from './utils/ownership';

function getMarkerScaleForZoom(zoom: number): number {
  return zoom >= 15 ? 1 : Number(Math.max(0.28, 1 - (15 - zoom) * 0.14).toFixed(2));
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Fix Leaflet default marker icon issue in bundlers
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});

L.Marker.prototype.options.icon = DefaultIcon;

export default function App() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const searchMarkerRef = useRef<L.Marker | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const mapMarkersLayerRef = useRef<L.LayerGroup | null>(null);
  const userAccuracyRef = useRef<number>(80);

  // App & User State - Real storage only
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('gigmap_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [marketplaceItems, setMarketplaceItems] = useState<MarketplaceItem[]>(() => {
    try {
      const saved = localStorage.getItem('gigmap_marketplace');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [seekers, setSeekers] = useState<Seeker[]>(() => {
    try {
      const saved = localStorage.getItem('gigmap_seekers');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [gigs, setGigs] = useState<GiG[]>(() => {
    try {
      const saved = localStorage.getItem('gigmap_gigs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('gigmap_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeScreen, setActiveScreen] = useState<ScreenType>(null);
  const [showVerificationModal, setShowVerificationModal] = useState<boolean>(false);
  const [currency, setCurrency] = useState<CurrencyInfo>(() => detectInitialCurrency());
  const [selectedMapItemId, setSelectedMapItemId] = useState<string | null>(null);
  const [editingMapItem, setEditingMapItem] = useState<MarketplaceItem | null>(null);
  const [selectedMapSeekerId, setSelectedMapSeekerId] = useState<string | null>(null);
  const [selectedMapGigId, setSelectedMapGigId] = useState<string | null>(null);
  const [isChildOverlayOpen, setIsChildOverlayOpen] = useState<boolean>(false);

  // Map state
  const [locationStatus, setLocationStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  // Default to satellite view first
  const [isSatellite, setIsSatellite] = useState<boolean>(true);

  const needsVerification = !!(user && (!user.hasFaceSelfie || !user.idDocumentName));
  const selectedMapItem = marketplaceItems.find((i) => i.id === selectedMapItemId) || null;
  const selectedMapItemDistance =
    selectedMapItem && userCoords && selectedMapItem.coordinates
      ? calculateDistanceMiles(
          userCoords[0],
          userCoords[1],
          selectedMapItem.coordinates[0],
          selectedMapItem.coordinates[1]
        )
      : null;

  const selectedMapSeeker = seekers.find((s) => s.id === selectedMapSeekerId) || null;
  const selectedMapSeekerDistance =
    selectedMapSeeker && userCoords
      ? calculateDistanceMiles(
          userCoords[0],
          userCoords[1],
          selectedMapSeeker.coordinates[0],
          selectedMapSeeker.coordinates[1]
        )
      : null;

  const selectedMapGig = gigs.find((g) => g.id === selectedMapGigId) || null;
  const selectedMapGigDistance =
    selectedMapGig && userCoords
      ? calculateDistanceMiles(
          userCoords[0],
          userCoords[1],
          selectedMapGig.coordinates[0],
          selectedMapGig.coordinates[1]
        )
      : null;

  useEffect(() => {
    if (!activeScreen) {
      setIsChildOverlayOpen(false);
    }
  }, [activeScreen]);

  // Sync active session AND preserve full user profile in registered accounts directory
  useEffect(() => {
    try {
      if (user) {
        try {
          localStorage.setItem('gigmap_user', JSON.stringify(user));
        } catch {
          const compactUser: UserProfile = { ...user, idDocumentUrl: undefined };
          localStorage.setItem('gigmap_user', JSON.stringify(compactUser));
        }
        saveUserAccount(user);
      } else {
        localStorage.removeItem('gigmap_user');
      }
    } catch {}
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem('gigmap_marketplace', JSON.stringify(marketplaceItems));
    } catch {}
  }, [marketplaceItems]);

  useEffect(() => {
    try {
      localStorage.setItem('gigmap_seekers', JSON.stringify(seekers));
    } catch {}
  }, [seekers]);

  useEffect(() => {
    try {
      localStorage.setItem('gigmap_gigs', JSON.stringify(gigs));
    } catch {}
  }, [gigs]);

  useEffect(() => {
    try {
      localStorage.setItem('gigmap_notifications', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map with controls hidden
    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false
    }).setView([43.6532, -79.3832], 13);
    mapInstanceRef.current = map;

    // Add initial Satellite imagery layer (Esri World Imagery)
    const initialSatelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19
      }
    ).addTo(map);
    tileLayerRef.current = initialSatelliteLayer;

    // Scale marketplace, seeker, gig, and private user location logos dynamically as user zooms in/out
    const handleMapZoom = () => {
      if (!mapRef.current || !mapInstanceRef.current) return;
      const scale = getMarkerScaleForZoom(mapInstanceRef.current.getZoom());
      mapRef.current
        .querySelectorAll<HTMLElement>('.map-market-scale, .map-seeker-scale, .map-user-scale, .map-gig-scale')
        .forEach((el) => {
          el.style.transform = `scale(${scale})`;
        });
    };
    map.on('zoom', handleMapZoom);
    map.on('zoomend', handleMapZoom);

    // Layer group for pins
    const markerLayer = L.layerGroup().addTo(map);
    mapMarkersLayerRef.current = markerLayer;

    // Render markers for active gigs, seekers, and marketplace
    renderMarkers(markerLayer, gigs, seekers, marketplaceItems, currency, user);

    // Request user location with high-accuracy -> low-accuracy fallback
    const applyUserPosition = (position: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = position.coords;
      userAccuracyRef.current = accuracy;
      setUserCoords([latitude, longitude]);
      setLocationStatus('success');

      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([latitude, longitude], 15);
      }
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        applyUserPosition,
        (highAccError) => {
          // If high accuracy timed out or is unavailable, fall back to standard accuracy
          if (highAccError.code === highAccError.TIMEOUT || highAccError.code === highAccError.POSITION_UNAVAILABLE) {
            navigator.geolocation.getCurrentPosition(
              applyUserPosition,
              () => {
                // Gracefully finish loading without throwing console errors when browser has no location provider
                setLocationStatus('error');
                setErrorMessage('');
              },
              { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
            );
          } else {
            setLocationStatus('error');
            setErrorMessage('');
          }
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
      );
    } else {
      setLocationStatus('error');
      setErrorMessage('');
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Backfill user's face selfie onto any existing Seeker/GiG posts lacking one
  useEffect(() => {
    if (user && isRealFaceSelfie(user.avatar)) {
      syncAvatarToUserSeekers(user);
    }
  }, []);

  // Render private exact-location profile logo ONLY for the currently signed-in user (no one else can see it)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }
    if (accuracyCircleRef.current) {
      map.removeLayer(accuracyCircleRef.current);
      accuracyCircleRef.current = null;
    }

    if (!user || !userCoords) return;

    const initialScale = getMarkerScaleForZoom(map.getZoom());
    const imgUrl = isRealFaceSelfie(user.avatar)
      ? user.avatar
      : getInitialsSvgDataUrl(user.name, '#242526');

    const faceIcon = L.divIcon({
      className: 'user-face-location-marker',
      html: `
        <div class="map-user-scale" style="position:relative;width:52px;height:52px;display:flex;align-items:center;justify-content:center;cursor:pointer;transform-origin:50% 50%;transform:scale(${initialScale});transition:transform 0.2s ease;">
          <div style="position:absolute;inset:-4px;border-radius:50%;background:#3b82f6;opacity:0.4;animation:ping 2.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
          <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(user.name)}" style="display:block;width:52px;height:52px;min-width:52px;min-height:52px;border-radius:50%;object-fit:cover;border:3px solid white;box-shadow:0 6px 18px rgba(0,0,0,0.45);background:#242526;" />
          <div style="position:absolute;bottom:0;right:0;width:15px;height:15px;background:#10b981;border-radius:50%;border:2.5px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);" title="Only visible to you"></div>
        </div>
      `,
      iconSize: [52, 52],
      iconAnchor: [26, 26],
      popupAnchor: [0, -26]
    });

    const marker = L.marker(userCoords, { icon: faceIcon, zIndexOffset: 350 }).addTo(map);
    marker.bindPopup(
      `<b>${escapeHtml(user.name)}</b><br/><span style="font-size:11px;color:#2563eb;">Your Exact Location · Only visible to you</span>`
    );
    userMarkerRef.current = marker;

    accuracyCircleRef.current = L.circle(userCoords, {
      radius: userAccuracyRef.current,
      color: '#3b82f6',
      fillColor: '#3b82f6',
      fillOpacity: 0.2,
      weight: 2
    }).addTo(map);
  }, [user?.id, user?.avatar, user?.name, userCoords]);

  // Detect user's country currency dynamically from their coordinates via Nominatim reverse geocoding
  useEffect(() => {
    if (!userCoords) return;
    let cancelled = false;
    const [lat, lon] = userCoords;

    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.address?.country_code) {
          setCurrency(getCurrencyForCountry(data.address.country_code));
        }
      })
      .catch(() => {
        // Keep timezone/locale-detected currency silently on network error
      });

    return () => {
      cancelled = true;
    };
  }, [userCoords]);

  // Render markers for gigs, seekers, and marketplace
  const renderMarkers = (
    layer: L.LayerGroup,
    gigList: GiG[],
    seekerList: Seeker[],
    marketList: MarketplaceItem[],
    activeCurrency: CurrencyInfo,
    currentUser: UserProfile | null
  ) => {
    layer.clearLayers();

    const savedAccounts = Object.values(getSavedAccounts());
    const currentZoom = mapInstanceRef.current ? mapInstanceRef.current.getZoom() : 15;
    const initialScale = getMarkerScaleForZoom(currentZoom);

    // Add GiG markers with poster face selfie + zoom scaling
    gigList.forEach((gig) => {
      const posterSelfieUrl = resolveGigPosterSelfie(gig, currentUser, savedAccounts);
      const posterFallbackUrl = getInitialsSvgDataUrl(gig.posterName || 'GiG', '#f59e0b');
      const formattedPay = escapeHtml(formatLocalRate(gig.pay, activeCurrency));
      const borderColor = gig.urgent ? '#ef4444' : '#f59e0b';

      const gigFaceIcon = L.divIcon({
        className: 'custom-gig-pin',
        html: `
          <div class="map-gig-scale" style="display:flex;flex-direction:column;align-items:center;width:128px;cursor:pointer;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.45));transform-origin:50% 50%;transform:scale(${initialScale});transition:transform 0.2s ease;">
            <div style="position:relative;width:46px;height:46px;flex-shrink:0;">
              <img src="${escapeHtml(posterSelfieUrl)}" onerror="this.onerror=null;this.src='${escapeHtml(posterFallbackUrl)}'" alt="${escapeHtml(gig.posterName)}" style="display:block;width:46px;height:46px;min-width:46px;min-height:46px;border-radius:50%;object-fit:cover;border:3px solid ${borderColor};background:#242526;" />
              <span style="position:absolute;bottom:-2px;right:-2px;width:18px;height:18px;border-radius:50%;background:${borderColor};color:#ffffff;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-size:10px;line-height:1;">${gig.urgent ? '🔥' : '💼'}</span>
            </div>
            <div style="margin-top:3px;padding:2px 7px;background:#ffffff;border-radius:9999px;border:1px solid rgba(245,158,11,0.35);font-family:system-ui,sans-serif;font-size:10px;font-weight:800;color:#111827;white-space:nowrap;max-width:128px;overflow:hidden;text-overflow:ellipsis;">
              ${gig.urgent ? '🔥 ' : ''}${formattedPay}
            </div>
          </div>
        `,
        iconSize: [128, 70],
        iconAnchor: [64, 35],
        popupAnchor: [0, -Math.round(35 * initialScale)]
      });

      const marker = L.marker(gig.coordinates, { icon: gigFaceIcon, zIndexOffset: 200 });
      const ownGig = isOwnGigPost(gig, currentUser);
      marker.bindTooltip(
        `<strong>${escapeHtml(gig.title)}</strong> · ${formattedPay}<br/><span style="font-size:11px;color:#4b5563;">${
          ownGig ? 'Your GiG post · Tap to view full screen' : 'Tap to view GiG full screen'
        }</span>`,
        { direction: 'top', offset: [0, -Math.round(35 * initialScale)] }
      );
      marker.on('click', () => {
        setSelectedMapGigId(gig.id);
      });
      layer.addLayer(marker);
    });

    // Add Seeker face-selfie markers — visible to ALL users and scales down when zooming out
    seekerList.forEach((seeker) => {
      const selfieUrl = resolveSeekerSelfie(seeker, currentUser, savedAccounts);
      const seekerFallbackUrl = getInitialsSvgDataUrl(seeker.name || 'Seeker', '#242526');
      const formattedRate = escapeHtml(formatLocalRate(seeker.hourlyRate, activeCurrency));
      const statusDotColor = seeker.hired
        ? '#2563eb'
        : seeker.availableNow
        ? '#10b981'
        : '#9ca3af';

      const hirerSelfieUrl = resolveHirerSelfie(seeker, currentUser, savedAccounts);
      const hirerFallbackUrl = getInitialsSvgDataUrl(seeker.hiredByName || 'Hirer', '#2563eb');

      const cornerBadgeHtml =
        seeker.hired && hirerSelfieUrl
          ? `<img src="${escapeHtml(hirerSelfieUrl)}" onerror="this.onerror=null;this.src='${escapeHtml(hirerFallbackUrl)}'" alt="${escapeHtml(
              seeker.hiredByName || 'Hiring user'
            )}" style="display:block;position:absolute;bottom:-4px;right:-6px;width:26px;height:26px;min-width:26px;min-height:26px;border-radius:50%;object-fit:cover;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.45);background:#2563eb;" />`
          : `<span style="position:absolute;bottom:0;right:0;width:14px;height:14px;border-radius:50%;background:${statusDotColor};border:2px solid #ffffff;"></span>`;

      const seekerFaceIcon = L.divIcon({
        className: 'custom-seeker-pin',
        html: `
          <div class="map-seeker-scale" style="display:flex;flex-direction:column;align-items:center;width:136px;cursor:pointer;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.45));transform-origin:50% 50%;transform:scale(${initialScale});transition:transform 0.2s ease;">
            <div style="position:relative;width:48px;height:48px;flex-shrink:0;">
              <img src="${escapeHtml(selfieUrl)}" onerror="this.onerror=null;this.src='${escapeHtml(seekerFallbackUrl)}'" alt="${escapeHtml(seeker.name)}" style="display:block;width:48px;height:48px;min-width:48px;min-height:48px;border-radius:50%;object-fit:cover;border:3px solid ${
                seeker.hired ? '#2563eb' : '#ffffff'
              };background:#242526;" />
              ${cornerBadgeHtml}
            </div>
            <div style="margin-top:3px;padding:2px 7px;background:#ffffff;border-radius:9999px;border:1px solid rgba(0,0,0,0.1);font-family:system-ui,sans-serif;font-size:10px;font-weight:800;color:#111827;white-space:nowrap;max-width:136px;overflow:hidden;text-overflow:ellipsis;">
              ${escapeHtml(seeker.name.split(' ')[0])} · ${
                seeker.hired ? 'Hired' : formattedRate
              }
            </div>
          </div>
        `,
        iconSize: [136, 72],
        iconAnchor: [68, 36]
      });

      const marker = L.marker(seeker.coordinates, { icon: seekerFaceIcon, zIndexOffset: 250 });
      const ownSeeker = isOwnSeekerPost(seeker, currentUser);
      marker.bindTooltip(
        `<strong>${escapeHtml(seeker.name)}</strong> · ${escapeHtml(seeker.role)}${
          seeker.hired && seeker.hiredByName
            ? `<br/><span style="font-size:11px;color:#2563eb;">Hired by ${escapeHtml(
                seeker.hiredByName
              )}</span>`
            : `<br/><span style="font-size:11px;color:#4b5563;">${
                ownSeeker ? 'Your Seeker post · Tap to view profile' : 'Tap to view profile &amp; hire'
              }</span>`
        }`,
        { direction: 'top', offset: [0, -Math.round(36 * initialScale)] }
      );
      marker.on('click', () => {
        setSelectedMapSeekerId(seeker.id);
      });
      layer.addLayer(marker);
    });

    // Add Interactive Marketplace slideshow markers at chosen coordinates
    marketList.forEach((item) => {
      if (item.coordinates) {
        const priceLabel =
          item.price === 0
            ? 'FREE'
            : formatCurrencyAmount(item.price, item.currencyCode || activeCurrency.code);
        const badgeBg =
          item.status === 'sold'
            ? '#dc2626'
            : item.status === 'viewing_arranged'
            ? '#d97706'
            : '#10b981';

        const slides = (
          item.images && item.images.length > 0
            ? item.images
            : item.image
            ? [item.image]
            : []
        ).filter(Boolean);

        const slidesHtml =
          slides.length > 0
            ? slides
                .map(
                  (src, idx) =>
                    `<img class="map-slide-img" src="${escapeHtml(
                      src
                    )}" alt="${escapeHtml(
                      item.title
                    )}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity 0.45s ease;opacity:${
                      idx === 0 ? 1 : 0
                    };" />`
                )
                .join('')
            : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#334155,#0f172a);color:white;font-size:22px;">🏷️</div>`;

        const dotsHtml =
          slides.length > 1
            ? `<div style="position:absolute;bottom:4px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:4px;z-index:2;">${slides
                .map(
                  (_, idx) =>
                    `<span class="map-slide-dot" style="width:5px;height:5px;border-radius:9999px;background:${
                      idx === 0 ? '#ffffff' : 'rgba(255,255,255,0.45)'
                    };transform:${
                      idx === 0 ? 'scale(1.25)' : 'scale(1)'
                    };transition:all 0.25s ease;"></span>`
                )
                .join('')}</div>`
            : '';

        const counterHtml =
          slides.length > 1
            ? `<span class="map-slide-counter" style="position:absolute;top:4px;right:4px;z-index:2;background:rgba(0,0,0,0.65);color:#ffffff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:6px;line-height:1.3;">1/${slides.length}</span>`
            : '';

        const statusBadgeHtml =
          item.status === 'sold'
            ? `<span style="position:absolute;top:4px;left:4px;z-index:2;background:#dc2626;color:#ffffff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:6px;">SOLD</span>`
            : item.status === 'viewing_arranged'
            ? `<span style="position:absolute;top:4px;left:4px;z-index:2;background:#d97706;color:#ffffff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:6px;">VIEWING</span>`
            : '';

        const marketZoom = mapInstanceRef.current ? mapInstanceRef.current.getZoom() : 15;
        const marketInitialScale = getMarkerScaleForZoom(marketZoom);

        const marketSlideshowIcon = L.divIcon({
          className: 'custom-market-pin',
          html: `
            <div class="map-market-scale" style="display:flex;flex-direction:column;align-items:center;cursor:pointer;filter:drop-shadow(0 6px 14px rgba(0,0,0,0.45));transform-origin:50% 100%;transform:scale(${marketInitialScale});transition:transform 0.2s ease;">
              <div class="map-listing-slideshow" data-slide-count="${slides.length}" data-slide-idx="0" style="width:96px;border-radius:12px;overflow:hidden;border:2.5px solid #ffffff;background:#ffffff;">
                <div style="position:relative;width:100%;height:68px;background:#1e293b;overflow:hidden;">
                  ${slidesHtml}
                  ${
                    slides.length > 1
                      ? '<div style="position:absolute;inset:0;background:linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 45%);pointer-events:none;z-index:1;"></div>'
                      : ''
                  }
                  ${statusBadgeHtml}
                  ${counterHtml}
                  ${dotsHtml}
                </div>
                <div style="padding:4px 6px;display:flex;align-items:center;justify-content:center;gap:4px;background:#ffffff;">
                  <span style="width:6px;height:6px;border-radius:9999px;background:${badgeBg};flex-shrink:0;"></span>
                  <span style="font-size:11px;font-weight:800;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                    priceLabel
                  )}</span>
                </div>
              </div>
              <div style="width:10px;height:10px;background:#ffffff;transform:rotate(45deg);margin-top:-6px;border-right:1px solid rgba(0,0,0,0.08);border-bottom:1px solid rgba(0,0,0,0.08);"></div>
            </div>
          `,
          iconSize: [96, 102],
          iconAnchor: [48, 100]
        });

        const marker = L.marker(item.coordinates, { icon: marketSlideshowIcon });
        marker.bindTooltip(
          `<strong>${escapeHtml(item.title)}</strong> · ${escapeHtml(
            priceLabel
          )}<br/><span style="font-size:11px;color:#4b5563;">Tap to view photos, arrange viewing, or buy</span>`,
          { direction: 'top', offset: [0, -Math.round(104 * marketInitialScale)] }
        );
        marker.on('click', () => {
          setSelectedMapItemId(item.id);
        });
        layer.addLayer(marker);
      }
    });
  };

  // Re-render markers if gigs, seekers, marketplace items, currency, or user selfie update
  useEffect(() => {
    if (mapMarkersLayerRef.current) {
      renderMarkers(mapMarkersLayerRef.current, gigs, seekers, marketplaceItems, currency, user);
    }
  }, [gigs, seekers, marketplaceItems, currency, user]);

  // Auto-advance slideshow for Marketplace listing pins on the map
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!mapRef.current) return;
      const slideshows = mapRef.current.querySelectorAll<HTMLElement>('.map-listing-slideshow');
      slideshows.forEach((el) => {
        if (el.matches(':hover') || el.closest('.custom-market-pin')?.matches(':hover')) return;
        const count = Number(el.dataset.slideCount || '0');
        if (count <= 1) return;

        const curr = Number(el.dataset.slideIdx || '0');
        const next = (curr + 1) % count;
        el.dataset.slideIdx = String(next);

        const imgs = el.querySelectorAll<HTMLElement>('.map-slide-img');
        imgs.forEach((img, idx) => {
          img.style.opacity = idx === next ? '1' : '0';
        });

        const dots = el.querySelectorAll<HTMLElement>('.map-slide-dot');
        dots.forEach((dot, idx) => {
          dot.style.background = idx === next ? '#ffffff' : 'rgba(255,255,255,0.45)';
          dot.style.transform = idx === next ? 'scale(1.25)' : 'scale(1)';
        });

        const counter = el.querySelector<HTMLElement>('.map-slide-counter');
        if (counter) {
          counter.textContent = `${next + 1}/${count}`;
        }
      });
    }, 2200);

    return () => window.clearInterval(timer);
  }, []);

  // Toggle between Satellite and OpenStreetMap
  const toggleSatellite = () => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    if (isSatellite) {
      const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      }).addTo(map);
      tileLayerRef.current = osmLayer;
      setIsSatellite(false);
    } else {
      const satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19
        }
      ).addTo(map);
      tileLayerRef.current = satelliteLayer;
      setIsSatellite(true);
    }
  };

  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  const handleRecenter = () => {
    if (userCoords && mapInstanceRef.current) {
      mapInstanceRef.current.setView(userCoords, 16);
      if (userMarkerRef.current) {
        userMarkerRef.current.openPopup();
      }
      return;
    }

    if ('geolocation' in navigator) {
      setLocationStatus('loading');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          userAccuracyRef.current = accuracy;
          setUserCoords([latitude, longitude]);
          setLocationStatus('success');
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([latitude, longitude], 16);
          }
        },
        () => {
          setLocationStatus('error');
          setErrorMessage('');
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
      );
    }
  };

  // Geocoding Search handler (takes user to area, street address, city, or province)
  const handleSelectSearchedLocation = (lat: number, lon: number, name: string) => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    map.flyTo([lat, lon], 15, { duration: 1.5 });

    if (searchMarkerRef.current) {
      map.removeLayer(searchMarkerRef.current);
    }

    const pin = L.marker([lat, lon]).addTo(map);
    pin.bindPopup(`<b>Searched Location</b><br/><span style="font-size:12px;">${name}</span>`).openPopup();
    searchMarkerRef.current = pin;
  };

  // Flying from screen cards directly to map location (without covering existing face/item pins)
  const handleFlyToLocation = (lat: number, lon: number, _title: string) => {
    setActiveScreen(null); // Close full screen view
    setTimeout(() => {
      if (mapInstanceRef.current) {
        if (searchMarkerRef.current) {
          mapInstanceRef.current.removeLayer(searchMarkerRef.current);
          searchMarkerRef.current = null;
        }
        mapInstanceRef.current.flyTo([lat, lon], 16, { duration: 1.2 });
      }
    }, 200);
  };

  // Post GiG handler
  const handlePostGig = (newGig: GiG) => {
    const posterName = user?.name || newGig.posterName || 'You';
    const gigSelfie =
      (isRealFaceSelfie(newGig.posterAvatar) ? newGig.posterAvatar : undefined) ||
      (isRealFaceSelfie(user?.avatar) ? user?.avatar : undefined) ||
      getInitialsSvgDataUrl(posterName, '#f59e0b');
    const gigWithPoster: GiG = {
      ...newGig,
      posterId: newGig.posterId || user?.id,
      posterName,
      posterAvatar: gigSelfie
    };
    setGigs((prev) => [gigWithPoster, ...prev]);

    // Add alert notification
    const newNotification: NotificationItem = {
      id: 'nt_' + Date.now(),
      title: 'GiG Published Successfully',
      message: `"${newGig.title}" is now live and pinned on the map.`,
      time: 'Just now',
      unread: true,
      type: 'gig'
    };
    setNotifications((prev) => [newNotification, ...prev]);
  };

  // Add Seeker handler
  const handleAddSeeker = (newSeeker: Seeker) => {
    const chosenSelfie =
      (isRealFaceSelfie(newSeeker.avatar) ? newSeeker.avatar : undefined) ||
      (isRealFaceSelfie(user?.avatar) ? user?.avatar : undefined) ||
      getInitialsSvgDataUrl(newSeeker.name || 'Seeker', '#242526');

    const seekerWithSelfie: Seeker = {
      ...newSeeker,
      userId: newSeeker.userId || user?.id,
      avatar: chosenSelfie
    };
    setSeekers((prev) => [seekerWithSelfie, ...prev]);

    // If the signed-in user captured their face selfie on Seeker creation without one on their profile, save it
    if (user && !isRealFaceSelfie(user.avatar) && isRealFaceSelfie(chosenSelfie)) {
      const updatedUser: UserProfile = {
        ...user,
        avatar: chosenSelfie,
        hasFaceSelfie: true
      };
      setUser(updatedUser);
      saveUserAccount(updatedUser);
    }

    const newNotification: NotificationItem = {
      id: 'nt_' + Date.now(),
      title: 'Seeker Profile Created',
      message: `Profile for ${seekerWithSelfie.name} (${seekerWithSelfie.role}) is now active on the map.`,
      time: 'Just now',
      unread: true,
      type: 'seeker'
    };
    setNotifications((prev) => [newNotification, ...prev]);
  };

  // Hire Seeker handler (from Map Seeker post or Seekers list)
  const handleHireSeeker = (
    seekerId: string,
    details: { task: string; hours: string; note: string }
  ) => {
    const targetSeeker = seekers.find((s) => s.id === seekerId);
    if (targetSeeker && isOwnSeekerPost(targetSeeker, user)) {
      return;
    }
    const hirerAvatar = isRealFaceSelfie(user?.avatar)
      ? user!.avatar
      : getInitialsSvgDataUrl(user?.name || 'Local Employer', '#2563eb');

    setSeekers((prev) =>
      prev.map((s) =>
        s.id === seekerId
          ? {
              ...s,
              hired: true,
              hiredById: user?.id,
              hiredByName: user?.name || 'Local Employer',
              hiredByAvatar: hirerAvatar,
              hiredTask: details.task
            }
          : s
      )
    );

    if (targetSeeker) {
      const newNotification: NotificationItem = {
        id: 'nt_' + Date.now(),
        title: 'Hire Offer Sent',
        message: `Offer sent to ${targetSeeker.name} (${targetSeeker.role}) for "${details.task}" (${details.hours}h)${
          details.note ? ` — ${details.note}` : ''
        }.`,
        time: 'Just now',
        unread: true,
        type: 'seeker'
      };
      setNotifications((prev) => [newNotification, ...prev]);
    }
  };

  // Add Marketplace item handler — places listing on the map at the chosen location
  const handleAddMarketplaceItem = (item: MarketplaceItem) => {
    setMarketplaceItems((prev) => [item, ...prev]);

    const formattedPrice =
      item.price === 0
        ? 'FREE'
        : formatCurrencyAmount(item.price, item.currencyCode || currency.code);

    const newNotification: NotificationItem = {
      id: 'nt_' + Date.now(),
      title: 'Marketplace Listing Live on Map',
      message: `"${item.title}" (${formattedPrice}) is now pinned at ${item.location} for users to view, arrange viewing, or buy.`,
      time: 'Just now',
      unread: true,
      type: 'gig'
    };
    setNotifications((prev) => [newNotification, ...prev]);

    if (item.coordinates) {
      setActiveScreen(null);
      setTimeout(() => {
        mapInstanceRef.current?.flyTo(item.coordinates!, 15, { duration: 1.2 });
      }, 200);
    }
  };

  // Toggle Save Marketplace item
  const handleToggleSaveMarketplaceItem = (id: string) => {
    setMarketplaceItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, saved: !item.saved } : item))
    );
  };

  // Update Marketplace item handler (works from both Map and Marketplace app)
  const handleUpdateMarketplaceItem = (updatedItem: MarketplaceItem) => {
    setMarketplaceItems((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );

    const newNotification: NotificationItem = {
      id: 'nt_' + Date.now(),
      title: 'Listing Updated',
      message: `"${updatedItem.title}" has been updated on the map and Marketplace.`,
      time: 'Just now',
      unread: true,
      type: 'system'
    };
    setNotifications((prev) => [newNotification, ...prev]);

    if (updatedItem.coordinates && !activeScreen) {
      mapInstanceRef.current?.flyTo(updatedItem.coordinates, 15, { duration: 1.0 });
    }
  };

  // Delete Marketplace item handler (removes from both Map and Marketplace app)
  const handleDeleteMarketplaceItem = (itemId: string) => {
    const targetItem = marketplaceItems.find((i) => i.id === itemId);
    setMarketplaceItems((prev) => prev.filter((item) => item.id !== itemId));
    if (selectedMapItemId === itemId) {
      setSelectedMapItemId(null);
    }

    if (targetItem) {
      const newNotification: NotificationItem = {
        id: 'nt_' + Date.now(),
        title: 'Listing Deleted',
        message: `"${targetItem.title}" was removed from Marketplace and the map.`,
        time: 'Just now',
        unread: true,
        type: 'system'
      };
      setNotifications((prev) => [newNotification, ...prev]);
    }
  };

  // Arrange Viewing handler for Marketplace items
  const handleArrangeViewing = (
    itemId: string,
    details: { date: string; time: string; note: string }
  ) => {
    const targetItem = marketplaceItems.find((i) => i.id === itemId);
    setMarketplaceItems((prev) =>
      prev.map((item) =>
        item.id === itemId && item.status !== 'sold'
          ? { ...item, status: 'viewing_arranged' }
          : item
      )
    );

    if (targetItem) {
      const newNotification: NotificationItem = {
        id: 'nt_' + Date.now(),
        title: 'Viewing Arranged',
        message: `Viewing scheduled for "${targetItem.title}" on ${details.date} at ${details.time}${
          details.note ? ` (${details.note})` : ''
        }.`,
        time: 'Just now',
        unread: true,
        type: 'message'
      };
      setNotifications((prev) => [newNotification, ...prev]);
    }
  };

  // Buy Now handler for Marketplace items
  const handleBuyMarketplaceItem = (itemId: string) => {
    const targetItem = marketplaceItems.find((i) => i.id === itemId);
    setMarketplaceItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, status: 'sold' } : item))
    );

    if (targetItem) {
      const formattedPrice =
        targetItem.price === 0
          ? 'FREE'
          : formatCurrencyAmount(
              targetItem.price,
              targetItem.currencyCode || currency.code
            );
      const newNotification: NotificationItem = {
        id: 'nt_' + Date.now(),
        title: 'Marketplace Purchase Confirmed',
        message: `You bought "${targetItem.title}" for ${formattedPrice} at ${targetItem.location}.`,
        time: 'Just now',
        unread: true,
        type: 'system'
      };
      setNotifications((prev) => [newNotification, ...prev]);
    }
  };

  // Apply to GiG handler
  const handleApplyGig = (gigId: string) => {
    const targetGig = gigs.find((g) => g.id === gigId);
    if (targetGig && isOwnGigPost(targetGig, user)) {
      return;
    }

    setGigs((prev) =>
      prev.map((g) => (g.id === gigId ? { ...g, applied: true } : g))
    );

    if (targetGig) {
      const newNotification: NotificationItem = {
        id: 'nt_' + Date.now(),
        title: 'Application Sent',
        message: `You applied for "${targetGig.title}". The poster will contact you shortly.`,
        time: 'Just now',
        unread: true,
        type: 'system'
      };
      setNotifications((prev) => [newNotification, ...prev]);
    }
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
  };

  const syncAvatarToUserSeekers = (updatedUser: UserProfile) => {
    if (!isRealFaceSelfie(updatedUser.avatar)) return;
    const normalizedName = updatedUser.name.trim().toLowerCase();
    setSeekers((prev) =>
      prev.map((s) => {
        let next = s;
        if (
          (s.userId && s.userId === updatedUser.id) ||
          (!s.userId &&
            (s.name.trim().toLowerCase() === normalizedName || !isRealFaceSelfie(s.avatar)))
        ) {
          next = { ...next, userId: updatedUser.id, avatar: updatedUser.avatar! };
        }
        if (
          s.hired &&
          ((s.hiredById && s.hiredById === updatedUser.id) ||
            (!s.hiredById &&
              (s.hiredByName?.trim().toLowerCase() === normalizedName ||
                !isRealFaceSelfie(s.hiredByAvatar))))
        ) {
          next = {
            ...next,
            hiredById: updatedUser.id,
            hiredByAvatar: updatedUser.avatar!
          };
        }
        return next;
      })
    );
    setGigs((prev) =>
      prev.map((g) =>
        (g.posterId && g.posterId === updatedUser.id) ||
        (!g.posterId &&
          (g.posterName.trim().toLowerCase() === normalizedName ||
            !isRealFaceSelfie(g.posterAvatar)))
          ? { ...g, posterId: updatedUser.id, posterAvatar: updatedUser.avatar! }
          : g
      )
    );
  };

  const handleLogin = (newUser: UserProfile) => {
    setUser(newUser);
    saveUserAccount(newUser);
    syncAvatarToUserSeekers(newUser);
    if (!newUser.hasFaceSelfie || !newUser.idDocumentName) {
      // Direct user to complete verification process
      setShowVerificationModal(true);
    } else {
      setActiveScreen('marketplace');
    }
  };

  const handleUpdateProfile = (updatedUser: UserProfile) => {
    setUser(updatedUser);
    saveUserAccount(updatedUser);
    syncAvatarToUserSeekers(updatedUser);
  };

  const handleLogout = () => {
    setUser(null);
    setActiveScreen(null);
    setShowVerificationModal(false);
  };

  const unreadNotificationsCount = notifications.filter((n) => n.unread).length;
  const hideBottomNav =
    isChildOverlayOpen ||
    Boolean(
      selectedMapItem ||
        editingMapItem ||
        selectedMapSeeker ||
        selectedMapGig ||
        showVerificationModal
    );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-900 select-none">
      {/* Search Bar at Top of Map */}
      <SearchBar onSelectLocation={handleSelectSearchedLocation} />

      {/* Verification Incomplete Notice Banner directing user to complete verification */}
      {needsVerification && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[1000] w-[92%] max-w-lg bg-red-600 text-white px-3.5 py-2.5 rounded-2xl shadow-xl flex items-center justify-between gap-2.5 animate-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-2.5 w-2.5 rounded-full bg-white animate-pulse" />
            <p className="text-xs font-semibold truncate">
              Verification required: Face selfie or ID missing
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowVerificationModal(true)}
            className="px-3 py-1 bg-white text-red-600 hover:bg-red-50 text-[11px] font-bold rounded-xl whitespace-nowrap shadow-xs active:scale-95 transition-all"
          >
            Complete Now
          </button>
        </div>
      )}

      {/* Live Map Canvas */}
      <div ref={mapRef} className="w-full h-full z-0" />

      {/* Location Status Badge */}
      {locationStatus === 'loading' && !needsVerification && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[1000] bg-white/90 backdrop-blur px-4 py-2 rounded-full shadow-md text-xs font-semibold text-gray-700 flex items-center gap-2">
          <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          Locating your position...
        </div>
      )}

      {locationStatus === 'error' && errorMessage && !needsVerification && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[1000] bg-red-50/90 backdrop-blur px-4 py-2 rounded-full shadow-md text-xs font-medium text-red-600">
          Location: {errorMessage}
        </div>
      )}

      {/* Floating Circular Bubble Controls (Positioned above smaller bottom menu bar) */}
      <div className="absolute bottom-18 right-4.5 z-[1000] flex flex-col gap-2.5 items-center">
        {/* Satellite Toggle Bubble */}
        <button
          onClick={toggleSatellite}
          title={isSatellite ? 'Switch to Street Map View' : 'Switch to Satellite View'}
          aria-label={isSatellite ? 'Switch to Street Map View' : 'Switch to Satellite View'}
          className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-all active:scale-95 ${
            isSatellite
              ? 'bg-blue-600 text-white hover:bg-blue-700 ring-2 ring-white/50'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          <Layers className="w-5 h-5" />
        </button>

        {/* My Location Bubble */}
        <button
          onClick={handleRecenter}
          title="Recenter on My Location"
          aria-label="Recenter on My Location"
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-700 hover:bg-gray-100 transition-all active:scale-95"
        >
          <Navigation className="w-5 h-5 text-blue-600" />
        </button>

        {/* Separate Zoom In Bubble */}
        <button
          onClick={handleZoomIn}
          title="Zoom In"
          aria-label="Zoom In"
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-700 hover:bg-gray-100 transition-all active:scale-95"
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* Separate Zoom Out Bubble */}
        <button
          onClick={handleZoomOut}
          title="Zoom Out"
          aria-label="Zoom Out"
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-700 hover:bg-gray-100 transition-all active:scale-95"
        >
          <Minus className="w-5 h-5" />
        </button>
      </div>

      {/* Full-Screen Views when icons clicked */}
      {activeScreen && (
        <FullScreenView
          screen={activeScreen}
          onClose={() => setActiveScreen(null)}
          user={user}
          currency={currency}
          userCoords={userCoords}
          onLogin={handleLogin}
          onLogout={handleLogout}
          seekers={seekers}
          gigs={gigs}
          notifications={notifications}
          marketplaceItems={marketplaceItems}
          onFlyToLocation={handleFlyToLocation}
          onRequestLocation={handleRecenter}
          onPostGig={handlePostGig}
          onApplyGig={handleApplyGig}
          onMarkAllRead={handleMarkAllRead}
          onClearAllNotifications={handleClearAllNotifications}
          onOpenAuth={() => setActiveScreen('auth')}
          onAddSeeker={handleAddSeeker}
          onHireSeeker={handleHireSeeker}
          onAddMarketplaceItem={handleAddMarketplaceItem}
          onUpdateMarketplaceItem={handleUpdateMarketplaceItem}
          onDeleteMarketplaceItem={handleDeleteMarketplaceItem}
          onToggleSaveMarketplaceItem={handleToggleSaveMarketplaceItem}
          onArrangeViewing={handleArrangeViewing}
          onBuyMarketplaceItem={handleBuyMarketplaceItem}
          onOpenVerification={() => setShowVerificationModal(true)}
          onUpdateProfile={handleUpdateProfile}
          onFullScreenOverlayChange={setIsChildOverlayOpen}
        />
      )}

      {/* Map Listing Detail Modal when clicking any Marketplace pin directly on the map */}
      {selectedMapItem && (
        <MarketplaceDetailModal
          item={selectedMapItem}
          currency={currency}
          user={user}
          distanceMiles={selectedMapItemDistance}
          onClose={() => setSelectedMapItemId(null)}
          onToggleSave={handleToggleSaveMarketplaceItem}
          onFlyToLocation={handleFlyToLocation}
          onArrangeViewing={handleArrangeViewing}
          onBuyItem={handleBuyMarketplaceItem}
          onEditItem={(itemToEdit) => {
            setSelectedMapItemId(null);
            setEditingMapItem(itemToEdit);
          }}
          onDeleteItem={handleDeleteMarketplaceItem}
        />
      )}

      {/* Full-Screen Edit Modal triggered directly from a map listing pin */}
      {editingMapItem && (
        <ListingFormModal
          currency={currency}
          userCoords={userCoords}
          user={user}
          initialItem={editingMapItem}
          onSave={(updated) => {
            handleUpdateMarketplaceItem(updated);
            setEditingMapItem(null);
          }}
          onClose={() => setEditingMapItem(null)}
        />
      )}

      {/* Read-Only Seeker Profile Modal + Hire Flow triggered from Seeker pin on map */}
      {selectedMapSeeker && (
        <SeekerProfileModal
          seeker={selectedMapSeeker}
          user={user}
          currency={currency}
          distanceMiles={selectedMapSeekerDistance}
          onClose={() => setSelectedMapSeekerId(null)}
          onHireSeeker={handleHireSeeker}
          onFlyToLocation={handleFlyToLocation}
        />
      )}

      {/* Full-Screen GiG Detail View triggered from GiG pin on map */}
      {selectedMapGig && (
        <GigDetailModal
          gig={selectedMapGig}
          user={user}
          currency={currency}
          distanceMiles={selectedMapGigDistance}
          onClose={() => setSelectedMapGigId(null)}
          onApplyGig={handleApplyGig}
          onFlyToLocation={handleFlyToLocation}
        />
      )}

      {/* Verification Modal if missing face selfie or ID */}
      {showVerificationModal && user && (
        <VerificationModal
          user={user}
          onUpdateUser={(updated) => {
            setUser(updated);
            saveUserAccount(updated);
            syncAvatarToUserSeekers(updated);
          }}
          onClose={() => setShowVerificationModal(false)}
        />
      )}

      {/* Bottom Menu Bar (Hidden during full-screen image/item/profile modals) */}
      {!hideBottomNav && (
        <BottomNavBar
          activeScreen={activeScreen}
          onSelectScreen={setActiveScreen}
          unreadCount={unreadNotificationsCount}
          isLoggedIn={!!user}
        />
      )}
    </div>
  );
}
