import { useEffect, useRef, useState } from 'react'
import { citiesOf, STATES } from '../lib/indiaPlaces'
import { matchRank, type Place } from '../lib/pincodes'

export interface PlaceValue { location: string; pincode: string; state: string; city: string }

// India Post writes "Jammu & Kashmir"; our list says "Jammu and Kashmir".
function stateName(name: string) {
  const plain = name.replace(/\s*&\s*/g, ' and ').trim()
  return STATES.find(state => state.toLowerCase() === plain.toLowerCase()) ?? plain
}

/** "Uppal (K.V.Rangareddy)" → "Uppal": India Post adds the district to tell same-named offices apart. */
function placeName(name: string) {
  return name.replace(/\s*\([^)]*\)\s*$/, '').trim() || name
}

/** The city for a looked-up place: the listed city when the district is one, else the district. */
function cityFor(place: Place, state: string) {
  return citiesOf(state).find(city => city.toLowerCase() === place.district.toLowerCase()) ?? place.district
}

/**
 * Location and pincode that fill each other (CRM corrections, item 7): a 6-digit pincode fills the
 * state, city and location; a location of 3+ letters offers matching places with their pincodes.
 * Uses India Post's directory through the portal's service.
 */
export function LocationPincodeFields({ value, onChange, lookupPincode, searchPlaces }: {
  value: PlaceValue
  onChange: (patch: Partial<PlaceValue>) => void
  lookupPincode: (pincode: string) => Promise<Place[]>
  searchPlaces: (query: string) => Promise<Place[]>
}) {
  const [localities, setLocalities] = useState<Place[]>([])
  const [suggestions, setSuggestions] = useState<Place[]>([])
  const [note, setNote] = useState('')
  const [typed, setTyped] = useState('')
  const pincodeTicket = useRef(0)
  const searchTicket = useRef(0)

  const apply = (place: Place, keepLocation: boolean) => {
    const state = stateName(place.state)
    onChange({ pincode: place.pincode, state, city: cityFor(place, state), ...(keepLocation ? {} : { location: placeName(place.name) }) })
  }

  const changePincode = (raw: string) => {
    const pincode = raw.replace(/\D/g, '').slice(0, 6)
    onChange({ pincode })
    setLocalities([])
    setNote('')
    if (pincode.length !== 6) return
    const ticket = ++pincodeTicket.current
    setNote('Looking up the pincode…')
    lookupPincode(pincode).then(places => {
      if (ticket !== pincodeTicket.current) return
      if (!places.length) { setNote(`No post office found for ${pincode}; check the pincode.`); return }
      apply(places[0], value.location.trim() !== '')
      setLocalities(places)
      setNote('')
    }).catch(() => { if (ticket === pincodeTicket.current) setNote("Pincode look-up isn't available right now; type the details instead.") })
  }

  // Search places a moment after the location stops changing (only what the person typed).
  useEffect(() => {
    const query = typed.trim()
    if (query.length < 3) { setSuggestions([]); return undefined }
    const ticket = ++searchTicket.current
    const timer = window.setTimeout(() => {
      searchPlaces(query).then(places => {
        if (ticket !== searchTicket.current) return
        // Best name match first; among equal matches, places in the chosen state first.
        const outside = (place: Place) => (stateName(place.state) === value.state ? 0 : 1)
        const ranked = [...places].sort((a, b) => matchRank(a.name, query) - matchRank(b.name, query) || outside(a) - outside(b))
        setSuggestions(ranked.slice(0, 8))
      }).catch(() => { if (ticket === searchTicket.current) setSuggestions([]) })
    }, 450)
    return () => window.clearTimeout(timer)
  }, [typed, searchPlaces, value.state])

  return <>
    <label className="field relative">
      <span>Location <b>*</b></span>
      <input
        value={value.location}
        onChange={event => { onChange({ location: event.target.value }); setTyped(event.target.value) }}
        onBlur={() => window.setTimeout(() => setSuggestions([]), 200)}
        placeholder="Area or locality, e.g. Madhapur"
        autoComplete="off"
        aria-autocomplete="list"
      />
      {suggestions.length > 0 && <div role="listbox" aria-label="Matching places" className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
        {suggestions.map(place => <button type="button" role="option" aria-selected={false} key={`${place.name}-${place.pincode}`} onMouseDown={event => event.preventDefault()} onClick={() => { apply(place, false); setSuggestions([]); setTyped(''); setLocalities([]) }} className="block w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-slate-50"><strong className="text-slate-900">{place.name}</strong> <span className="text-slate-500">· {place.district}, {stateName(place.state)} · {place.pincode}</span></button>)}
      </div>}
    </label>
    <label className="field">
      <span>Pincode <b>*</b></span>
      <input inputMode="numeric" maxLength={6} value={value.pincode} onChange={event => changePincode(event.target.value)} placeholder="6 digits"/>
      {note && <small aria-live="polite">{note}</small>}
      {localities.length > 1 && <span className="mt-1 flex flex-wrap gap-1.5" aria-label="Localities with this pincode">{localities.map(place => <button type="button" key={`${place.name}-${place.pincode}`} onClick={() => onChange({ location: placeName(place.name) })} className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${value.location === placeName(place.name) ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{placeName(place.name)}</button>)}</span>}
    </label>
  </>
}
