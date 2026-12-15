import { ROUTES } from './routes'

/**
 * Permit rules, prices and enforcement hours follow Stanford Transportation's
 * permit FAQ and enforcement pages (rates effective Sept 1, 2026). Lot
 * capacities and the map are approximate; occupancy is simulated.
 */

export type Zone = 'A' | 'C' | 'P' | 'MC' | 'EA' | 'ES' | 'EVF' | 'SJ' | 'SO' | 'WE'
export type Permit = 'A' | 'C' | 'MC' | 'EA' | 'ES' | 'EVF' | 'SJ' | 'SO' | 'WE' | 'V'

export const RESIDENTIAL: Zone[] = ['EA', 'ES', 'EVF', 'SJ', 'SO', 'WE']
export const isResidential = (z: Zone) => RESIDENTIAL.includes(z)

export const ZONE_COLOR: Record<Zone | 'V', string> = {
  A: '#4a7bf7',
  C: '#f5a13b',
  P: '#8a6fe0',
  V: '#8a6fe0',
  MC: '#6b7280',
  EA: '#e23f9c',
  ES: '#26b5b5',
  EVF: '#1f8f8f',
  SJ: '#c0569e',
  SO: '#d9668a',
  WE: '#b84fd1',
}

export const ZONE_NAME: Record<Zone, string> = {
  A: 'A',
  C: 'C',
  P: 'Visitor',
  MC: 'Motorcycle',
  EA: 'EA',
  ES: 'ES',
  EVF: 'EVF',
  SJ: 'SJ',
  SO: 'SO',
  WE: 'WE',
}

type PermitInfo = {
  name: string
  short: string
  group: 'Commuter' | 'Resident' | 'Visitor'
  who: string
  validIn: string
  daily?: string
  monthly?: string
  note?: string
}

const resident = (area: string, short: string, validIn: string): PermitInfo => ({
  name: area,
  short,
  group: 'Resident',
  who: 'Students living on campus in this area (not first-years)',
  validIn,
  daily: '$8.25',
  monthly: '$49',
  note: 'Residential spaces are enforced 24/7.',
})

export const PERMITS: Record<Permit, PermitInfo> = {
  A: {
    name: 'Commuter A',
    short: 'A',
    group: 'Commuter',
    who: 'Faculty, staff, sponsored affiliates, commuting students',
    validIn: "'A', 'C' and shared residential spaces",
    daily: '$22.25',
    monthly: '$156',
    note: 'Closest to buildings, generally more available.',
  },
  C: {
    name: 'Commuter C',
    short: 'C',
    group: 'Commuter',
    who: 'Faculty, staff, sponsored affiliates, commuting students (hospital staff hired before 1/1/2023)',
    validIn: "'C' and shared residential spaces",
    daily: '$8.25',
    monthly: '$46',
    note: 'Cheaper, farther out, and fills by mid-morning.',
  },
  MC: {
    name: 'Motorcycle',
    short: 'Moto',
    group: 'Commuter',
    who: 'Anyone with a motorcycle, scooter or moped',
    validIn: "'MC' spaces only (A and C permits also cover 'MC')",
    daily: '$3.75',
    monthly: '$18',
  },
  EA: resident('East campus', 'East', "'EA' spaces"),
  ES: resident('Escondido Village', 'EV', "'ES' spaces"),
  EVF: resident('Escondido Village (EVF)', 'EV-F', "'EVF' and 'ES' spaces"),
  SJ: resident('SJ area', 'SJ', "'SJ' spaces"),
  SO: resident('South campus', 'South', "'SO' spaces"),
  WE: resident('West campus', 'West', "'WE' spaces"),
  V: {
    name: 'Visitor',
    short: 'Visitor',
    group: 'Visitor',
    who: 'Anyone',
    validIn: "Visitor 'P' spaces, paid by the hour in ParkMobile",
    note: 'Visitor spaces are enforced weekdays 8 AM–4 PM.',
  },
}

export type ZoneBlock = { zone: Zone; count: number; /** Commuter A/C permits also valid here. */ shared?: boolean }

export type Lot = {
  id: string
  name: string
  address: string
  zones: ZoneBlock[]
  /** Location (WGS84), from OpenStreetMap. */
  lat: number
  lng: number
  /** How busy this lot gets relative to campus-wide demand. */
  demand: number
  garage?: boolean
  /** Commuter enforcement ends at this hour (the Oval runs to 6 PM). */
  commuterEnd?: number
}

export const LOTS: Lot[] = [
  { id: 'oval', name: 'Oval', address: 'Palm Dr at the Oval', zones: [{ zone: 'A', count: 26 }], lat: 37.42975, lng: -122.16905, demand: 1.1, commuterEnd: 18 },
  { id: 'galvez', name: 'Galvez Lot', address: 'Galvez St', zones: [{ zone: 'C', count: 90 }, { zone: 'P', count: 40 }], lat: 37.43341, lng: -122.16487, demand: 0.95 },
  { id: 'roble', name: 'Roble Field Garage', address: '320 Panama St', zones: [{ zone: 'A', count: 110 }, { zone: 'C', count: 130 }, { zone: 'P', count: 80 }, { zone: 'MC', count: 12 }], lat: 37.42633, lng: -122.17596, demand: 0.98, garage: true },
  { id: 'tresidder', name: 'Tresidder Lot (L-39)', address: '459 Lagunita Dr', zones: [{ zone: 'P', count: 50 }, { zone: 'A', count: 30 }, { zone: 'C', count: 20 }], lat: 37.4231, lng: -122.17058, demand: 1.0 },
  { id: 'wilbur-garage', name: 'Wilbur Field Garage', address: '560 Wilbur Dr', zones: [{ zone: 'A', count: 130 }, { zone: 'C', count: 120 }, { zone: 'P', count: 60 }, { zone: 'MC', count: 10 }], lat: 37.42308, lng: -122.16409, demand: 0.9, garage: true },
  { id: 'wilbur', name: 'Wilbur Lot', address: '658 Escondido Rd', zones: [{ zone: 'EA', count: 44 }], lat: 37.4246, lng: -122.16262, demand: 0.95 },
  { id: 'branner', name: 'Branner Lot', address: '659 Escondido Rd', zones: [{ zone: 'EA', count: 21 }], lat: 37.42545, lng: -122.16228, demand: 1.08 },
  { id: 'cowell-61', name: 'Cowell Lot (L-61)', address: 'Vaden / Cowell, Campus Dr E', zones: [{ zone: 'EA', count: 24 }], lat: 37.42162, lng: -122.16364, demand: 0.9 },
  { id: 'cowell-65', name: 'Cowell Lot (L-65)', address: 'Cowell Ln at Bowdoin Ln', zones: [{ zone: 'EA', count: 24 }], lat: 37.42225, lng: -122.16434, demand: 0.9 },
  { id: 'evgr', name: 'EVGR-A Lot', address: '737 Escondido Rd', zones: [{ zone: 'ES', count: 34, shared: true }, { zone: 'EVF', count: 14 }], lat: 37.4242, lng: -122.15997, demand: 0.95 },
  { id: 'govco', name: "Governor's Corner Lot", address: 'Santa Teresa St', zones: [{ zone: 'WE', count: 50 }], lat: 37.42518, lng: -122.17961, demand: 0.9 },
]

export const capacity = (lot: Lot) => lot.zones.reduce((n, z) => n + z.count, 0)

/** Which zone block a space index falls in. */
export function blockOf(lot: Lot, i: number): ZoneBlock & { start: number } {
  let start = 0
  for (const b of lot.zones) {
    if (i < start + b.count) return { ...b, start }
    start += b.count
  }
  throw new Error(`space ${i} out of range for ${lot.id}`)
}

export function spaceLabel(lot: Lot, i: number) {
  const b = blockOf(lot, i)
  return `${b.zone}-${i - b.start + 1}`
}

/** Is this zone's permit rule in force right now? */
export function enforced(lot: Pick<Lot, 'commuterEnd'>, zone: Zone, hour: number, weekend: boolean) {
  if (isResidential(zone)) return true
  if (weekend) return false
  if (zone === 'P') return hour >= 8 && hour < 16
  return hour >= 6 && hour < (lot.commuterEnd ?? 16)
}

/** Can someone holding `permit` park in this block right now? */
export function canPark(permit: Permit, lot: Lot, block: ZoneBlock, hour: number, weekend: boolean) {
  const z = block.zone
  if (!enforced(lot, z, hour, weekend)) return true
  switch (permit) {
    // A and C also cover 'MC' spaces, but this app guides a car, so motorcycle spaces are left out.
    case 'A':
      return z === 'A' || z === 'C' || !!block.shared
    case 'C':
      return z === 'C' || !!block.shared
    case 'MC':
      return z === 'MC'
    case 'V':
      return z === 'P'
    case 'EVF':
      return z === 'EVF' || z === 'ES'
    default:
      return z === permit
  }
}

/** Indices of spaces `permit` may use right now. */
export function usableIndices(permit: Permit, lot: Lot, hour: number, weekend: boolean) {
  const out: number[] = []
  let start = 0
  for (const b of lot.zones) {
    if (canPark(permit, lot, b, hour, weekend)) for (let i = 0; i < b.count; i++) out.push(start + i)
    start += b.count
  }
  return out
}

/** Where "you" are: Palm Drive at the Oval, by the Main Quad. */
export const ME = { lat: 37.4291, lng: -122.1697 }

/** Straight-line distance from you, in miles. */
export function distanceMi(lot: Lot) {
  const r = Math.PI / 180
  const dLat = (lot.lat - ME.lat) * r
  const dLng = (lot.lng - ME.lng) * r
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(ME.lat * r) * Math.cos(lot.lat * r) * Math.sin(dLng / 2) ** 2
  const mi = 3958.8 * 2 * Math.asin(Math.sqrt(a))
  return Math.max(0.1, Math.round(mi * 10) / 10)
}

/** Drive time along the real route (campus one-ways make some trips long) at ~15 mph. */
export const driveMin = (lot: Lot) => Math.max(1, Math.round(((ROUTES[lot.id]?.m ?? distanceMi(lot) * 1609) / 1609) * 4))

const rise = (h: number, at: number, k = 2) => 1 / (1 + Math.exp(-(h - at) * k))
const fall = (h: number, at: number, k = 1.2) => 1 / (1 + Math.exp((h - at) * k))

/** Target occupancy (0–1) for a zone at a given time. */
export function targetOccupancy(lot: Lot, zone: Zone, hour: number, weekend: boolean) {
  let t: number
  if (isResidential(zone)) {
    // Residents' cars sit overnight; some leave during the day.
    t = weekend ? 0.72 : 0.86 - 0.28 * rise(hour, 9) * fall(hour, 17)
  } else if (weekend) {
    t = zone === 'P' ? 0.1 + 0.35 * rise(hour, 10) * fall(hour, 17) : 0.08 + 0.12 * rise(hour, 10) * fall(hour, 18)
  } else if (zone === 'C') {
    t = 0.1 + 0.89 * rise(hour, 8.2, 2.4) * fall(hour, 16.3) // full by mid-morning
  } else if (zone === 'MC') {
    t = 0.08 + 0.6 * rise(hour, 8.5) * fall(hour, 16.5)
  } else if (zone === 'P') {
    t = 0.06 + 0.8 * rise(hour, 9.5) * fall(hour, 16.8)
  } else {
    t = 0.08 + 0.8 * rise(hour, 9, 1.5) * fall(hour, 17.5, 1)
  }
  return Math.min(1, Math.max(0.02, t * lot.demand))
}

export const formatHour = (h: number) => {
  const hr = Math.floor(h)
  const min = Math.round((h - hr) * 60)
  const ampm = hr >= 12 ? 'PM' : 'AM'
  return `${((hr + 11) % 12) + 1}:${String(min).padStart(2, '0')} ${ampm}`
}
