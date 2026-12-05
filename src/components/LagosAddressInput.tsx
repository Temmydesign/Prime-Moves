import React, { useCallback, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin, Loader2 } from 'lucide-react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';

export interface SelectedLocation {
  address: string;
  lat: number;
  lng: number;
}

interface LagosAddressInputProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSelectLocation: (loc: SelectedLocation | null) => void;
  hasMapsKey: boolean;
  accentColor: 'navy' | 'orange';
}

export const LagosAddressInput: React.FC<LagosAddressInputProps> = ({
  id,
  label,
  placeholder,
  value,
  onChange,
  onSelectLocation,
  hasMapsKey,
  accentColor,
}) => {
  const placesLib = useMapsLibrary('places');
  const [isFocused, setIsFocused] = useState(false);
  const [justSelected, setJustSelected] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(value, hasMapsKey && isFocused && !justSelected);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setJustSelected(false);
    onChange(e.target.value);
    onSelectLocation(null);
  };

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const predictionText = suggestion.placePrediction.text.text;
      const place = suggestion.placePrediction.toPlace();

      try {
        await place.fetchFields({
          fields: ['formattedAddress', 'displayName', 'location'],
        });

        const formatted = place.formattedAddress || predictionText;
        onChange(formatted);
        setJustSelected(true);
        setIsFocused(false);
        resetSession();

        if (place.location) {
          onSelectLocation({
            address: formatted,
            lat: place.location.lat(),
            lng: place.location.lng(),
          });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onChange(predictionText);
        setJustSelected(true);
        setIsFocused(false);
        resetSession();
      }
    },
    [placesLib, onChange, onSelectLocation, resetSession]
  );

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-800 mb-1.5"
      >
        {label}
      </label>
      <div className="relative">
        <MapPin
          className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
            accentColor === 'orange' ? 'text-[#F95B00]' : 'text-[#0B225B]'
          }`}
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            window.setTimeout(() => setIsFocused(false), 180);
          }}
          placeholder={placeholder}
          autoComplete="off"
          required
          maxLength={250}
          className="w-full pl-10 pr-9 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B] transition-colors"
        />
        {isLoading && (
          <Loader2 className="w-4 h-4 text-slate-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {isFocused && !justSelected && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100"
        >
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void handleSelectSuggestion(suggestion);
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 transition-colors flex items-start gap-2.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700 leading-snug">
                    {pred.text.text}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {isFocused && error && (
        <div
          role="alert"
          className="mt-1.5 text-xs text-slate-600 flex items-center justify-between gap-2"
        >
          <span>Address suggestions unavailable — you can still enter your Lagos street address manually.</span>
          <button
            type="button"
            onClick={retry}
            className="text-[#0B225B] font-semibold underline shrink-0"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
};
