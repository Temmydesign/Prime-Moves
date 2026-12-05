import React, { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Navigation, Clock, Route as RouteIcon } from 'lucide-react';
import type { SelectedLocation } from './LagosAddressInput';

const LAGOS_CENTER: google.maps.LatLngLiteral = {
  lat: 6.5244,
  lng: 3.3792,
};

export interface ComputedRouteSummary {
  distanceKm: number;
  durationMins: number;
}

interface RouteOverlayProps {
  pickup: SelectedLocation | null;
  dropoff: SelectedLocation | null;
  onRouteComputed: (summary: ComputedRouteSummary | null) => void;
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

const RouteOverlay: React.FC<RouteOverlayProps> = ({
  pickup,
  dropoff,
  onRouteComputed,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);
  const onRouteComputedRef = useRef(onRouteComputed);

  const [routeError, setRouteError] = useState<string | null>(null);
  const [computing, setComputing] = useState(false);

  useEffect(() => {
    onRouteComputedRef.current = onRouteComputed;
  });

  const originKey = pickup ? `${pickup.lat},${pickup.lng}` : '';
  const destinationKey = dropoff ? `${dropoff.lat},${dropoff.lng}` : '';

  useEffect(() => {
    if (!originKey || !destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      setRouteError(null);
      setComputing(false);
      onRouteComputedRef.current(null);

      // Gently pan to whichever single marker is selected
      if (map && pickup) {
        map.panTo({ lat: pickup.lat, lng: pickup.lng });
        map.setZoom(13);
      } else if (map && dropoff) {
        map.panTo({ lat: dropoff.lat, lng: dropoff.lng });
        map.setZoom(13);
      }
      return;
    }

    if (!routesLib || !map || !pickup || !dropoff) return;

    const requestKey = `${originKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      // Uses Google Maps Routes API via official Maps JS SDK wrapper
      // Docs: https://developers.google.com/maps/documentation/javascript/routes?utm_campaign=gmp_mcp_codeassist_v1_aistudio
      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: pickup.lat, lng: pickup.lng },
        destination: { lat: dropoff.lat, lng: dropoff.lng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    setComputing(true);
    setRouteError(null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        setComputing(false);

        if (!routes || routes.length === 0) {
          setRouteError('Unable to calculate a road route between these points.');
          onRouteComputedRef.current(null);
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#F95B00',
            strokeWeight: 5,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const distanceKm = Number(((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(1));
        const durationMins = Math.max(
          5,
          Math.round((primaryRoute.durationMillis ?? 0) / 60000)
        );
        onRouteComputedRef.current({ distanceKm, durationMins });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        setComputing(false);
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setRouteError('Live route preview unavailable; zone-based fare estimate is active.');
        onRouteComputedRef.current(null);
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey, pickup, dropoff]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  if (!computing && !routeError) return null;

  return (
    <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none">
      <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3.5 py-2 text-xs text-slate-700 shadow-sm inline-block">
        {computing ? 'Calculating Lagos driving route...' : routeError}
      </div>
    </div>
  );
};

interface LagosRouteMapProps {
  pickup: SelectedLocation | null;
  dropoff: SelectedLocation | null;
  routeSummary: ComputedRouteSummary | null;
  onRouteComputed: (summary: ComputedRouteSummary | null) => void;
  hasMapsKey: boolean;
}

export const LagosRouteMap: React.FC<LagosRouteMapProps> = ({
  pickup,
  dropoff,
  routeSummary,
  onRouteComputed,
  hasMapsKey,
}) => {
  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col">
      <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0B225B]">
          <Navigation className="w-4 h-4 text-[#F95B00]" />
          <span>Lagos Dispatch Route Map</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
          {routeSummary ? (
            <>
              <span className="inline-flex items-center gap-1 font-medium text-[#0B225B]">
                <RouteIcon className="w-3.5 h-3.5 text-[#F95B00]" />
                {routeSummary.distanceKm} km
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#0B225B]">
                <Clock className="w-3.5 h-3.5 text-[#0B225B]" />
                ~{routeSummary.durationMins} mins drive
              </span>
            </>
          ) : (
            <span>Select pickup &amp; drop-off suggestions for live route distance</span>
          )}
        </div>
      </div>

      {/* Explicit height required by CF2 to avoid 0x0 collapse */}
      <div className="relative w-full h-[300px] sm:h-[340px]">
        {hasMapsKey ? (
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={LAGOS_CENTER}
            defaultZoom={11}
            gestureHandling="cooperative"
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            {pickup && (
              <AdvancedMarker
                position={{ lat: pickup.lat, lng: pickup.lng }}
                title={`Pickup: ${pickup.address}`}
              >
                <Pin
                  background="#0B225B"
                  borderColor="#FFFFFF"
                  glyphColor="#FFFFFF"
                  glyphText="A"
                />
              </AdvancedMarker>
            )}
            {dropoff && (
              <AdvancedMarker
                position={{ lat: dropoff.lat, lng: dropoff.lng }}
                title={`Drop-off: ${dropoff.address}`}
              >
                <Pin
                  background="#F95B00"
                  borderColor="#FFFFFF"
                  glyphColor="#FFFFFF"
                  glyphText="B"
                />
              </AdvancedMarker>
            )}
            <RouteOverlay
              pickup={pickup}
              dropoff={dropoff}
              onRouteComputed={onRouteComputed}
            />
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100">
            <Navigation className="w-8 h-8 text-[#0B225B] mb-2" />
            <p className="text-sm font-semibold text-slate-800">
              Lagos Coverage Network
            </p>
            <p className="text-xs text-slate-600 mt-1 max-w-xs">
              Serving Ikeja, Victoria Island, Lekki, Ikoyi, Yaba, Surulere, Gbagada, Ajah, and Festac daily.
            </p>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0B225B] inline-block" />
            Pickup (A)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F95B00] inline-block" />
            Drop-off (B)
          </span>
        </div>
        <span>Lagos State, Nigeria</span>
      </div>
    </div>
  );
};
