const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatINR(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—'
  return inrFormatter.format(amount)
}

export const CATEGORY_META = {
  room: {
    id: 'room',
    label: 'Individual Rooms',
    shortLabel: 'Room',
    description: 'Private furnished or semi-furnished rooms in shared homes and independent floors.',
  },
  pg: {
    id: 'pg',
    label: 'PG Accommodations',
    shortLabel: 'PG',
    description: 'Paying guest stays with single or sharing beds, meals, Wi-Fi, and house rules upfront.',
  },
  flat: {
    id: 'flat',
    label: 'Flats',
    shortLabel: 'Flat',
    description: 'Independent 1RK, 1BHK, and 2BHK flats ideal for students, couples, and working professionals.',
  },
  apartment: {
    id: 'apartment',
    label: 'Apartments',
    shortLabel: 'Apartment',
    description: 'Gated-society apartments with security, lift, parking, and family-friendly surroundings.',
  },
}

export const CATEGORY_OPTIONS = Object.values(CATEGORY_META)

export const AVAILABILITY_META = {
  available: {
    label: 'Available',
    tone: 'available',
    description: 'Owner marked this place open for enquiries.',
  },
  paused: {
    label: 'Paused',
    tone: 'paused',
    description: 'Temporarily paused by the owner.',
  },
  occupied: {
    label: 'Occupied',
    tone: 'occupied',
    description: 'Currently occupied — shown for reference only.',
  },
}

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest listed' },
  { value: 'price_asc', label: 'Rent: Low to high' },
  { value: 'price_desc', label: 'Rent: High to low' },
]

export const BUDGET_OPTIONS = [
  { value: '', label: 'Any budget' },
  { value: '8000', label: 'Up to ₹8,000/mo' },
  { value: '12000', label: 'Up to ₹12,000/mo' },
  { value: '18000', label: 'Up to ₹18,000/mo' },
  { value: '25000', label: 'Up to ₹25,000/mo' },
]
