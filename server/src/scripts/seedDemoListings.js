import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Ensure server/.env loads whether run from repo root or server/
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const [{ connectDB, disconnectDB }, { Listing }, { User }, { validateCreateListingBody }] =
  await Promise.all([
    import('../config/db.js'),
    import('../models/Listing.js'),
    import('../models/User.js'),
    import('../utils/listingValidation.js'),
  ])

export const DEMO_MARKER_PREFIX = 'RD-DEMO-SEED'
export const DEMO_MARKER_REGEX = /\[RD-DEMO-SEED:\s*(RD-DEMO-\d{2})\]/

function withDemoMarker(description, demoCode) {
  return `${description}\n\n[${DEMO_MARKER_PREFIX}: ${demoCode}]`
}

export const DEMO_LISTINGS = [
  // --- Indore (5) ---
  {
    demoCode: 'RD-DEMO-01',
    title: 'Bright Single Room near Vijay Nagar Square',
    description:
      'Well-ventilated independent single room on the first floor with dedicated entrance, study table, wardrobe, and regular municipal water supply. Ideal for IT professionals or senior students commuting along AB Road and MR-10.',
    category: 'room',
    rent: 5500,
    deposit: 5500,
    location: {
      city: 'Indore',
      locality: 'Vijay Nagar',
      address: 'Scheme No. 54, Near Vijay Nagar Square, Indore',
    },
    facilities: ['wifi', 'furnished', 'attached bath', 'parking', 'ro water'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-02',
    title: 'Student-Friendly Twin-Sharing PG in Bhawarkua',
    description:
      'Clean twin-sharing PG residence within walking distance of coaching institutes and DAVV Takshashila campus. Includes freshly prepared homely meals twice daily, common dining hall, CCTV entry, and weekly housekeeping.',
    category: 'pg',
    rent: 4800,
    deposit: 4800,
    location: {
      city: 'Indore',
      locality: 'Bhawarkua',
      address: 'Bhanwarkuan Main Road, Behind Tower Square, Indore',
    },
    facilities: ['wifi', 'meals', 'laundry', 'cctv', 'ro water', 'study desk'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-03',
    title: 'Modern 1 BHK Flat near Old Palasia Main Road',
    description:
      'Move-in-ready 1 BHK flat with modular kitchen counter, split AC in the bedroom, sofa set, and covered two-wheeler parking. Quiet residential lane close to cafes, pharmacies, and public transit stops in central Indore.',
    category: 'flat',
    rent: 11500,
    deposit: 23000,
    location: {
      city: 'Indore',
      locality: 'Palasia',
      address: 'Gali No. 3, Old Palasia, Indore',
    },
    facilities: ['wifi', 'ac', 'kitchen', 'furnished', 'parking', 'balcony'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-04',
    title: 'Spacious 2 BHK Apartment in Mahalaxmi Nagar',
    description:
      'Sunlit corner 2 BHK apartment in a gated residential building with elevator, inverter power backup, full kitchen setup, washing machine access, and reserved parking. Suitable for small families or working roommates.',
    category: 'apartment',
    rent: 14800,
    deposit: 29600,
    location: {
      city: 'Indore',
      locality: 'Mahalaxmi Nagar',
      address: 'Sector B, Near Bombay Hospital Link Road, Indore',
    },
    facilities: [
      'wifi',
      'ac',
      'parking',
      'furnished',
      'kitchen',
      'laundry',
      'lift',
      'power backup',
    ],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-05',
    title: 'Furnished Private AC Room in Saket Nagar',
    description:
      'Comfortable air-conditioned private room featuring a queen bed, blackout curtains, geyser-equipped attached washroom, and shared washing area. Peaceful tree-lined neighborhood close to Saket Square.',
    category: 'room',
    rent: 6800,
    deposit: 10000,
    location: {
      city: 'Indore',
      locality: 'Saket Nagar',
      address: 'Near Saket Club Lane, Saket Nagar, Indore',
    },
    facilities: ['wifi', 'ac', 'furnished', 'laundry', 'geyser'],
    availabilityStatus: 'occupied',
  },

  // --- Bhopal (5) ---
  {
    demoCode: 'RD-DEMO-06',
    title: 'Working Professionals PG in MP Nagar Zone 2',
    description:
      'Well-managed PG tailored for office-goers and exam aspirants near MP Nagar commercial hub. Features high-speed fiber Wi-Fi, hygienic vegetarian meals, power backup for desks, laundry service, and 24x7 security cameras.',
    category: 'pg',
    rent: 5200,
    deposit: 5200,
    location: {
      city: 'Bhopal',
      locality: 'MP Nagar',
      address: 'Plot 14, Zone 2, Maharana Pratap Nagar, Bhopal',
    },
    facilities: ['wifi', 'meals', 'laundry', 'power backup', 'cctv', 'ro water'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-07',
    title: 'Quiet 2 BHK Apartment in E-4 Arera Colony',
    description:
      'Upper-floor 2 BHK apartment overlooking a neighborhood park in sought-after Arera Colony. Equipped with AC units, spacious kitchen with cabinets, wide balcony, inverter backup, and dedicated car and bike parking.',
    category: 'apartment',
    rent: 13500,
    deposit: 27000,
    location: {
      city: 'Bhopal',
      locality: 'Arera Colony',
      address: 'E-4/82, Near 10 Number Market, Arera Colony, Bhopal',
    },
    facilities: [
      'wifi',
      'ac',
      'parking',
      'furnished',
      'kitchen',
      'balcony',
      'power backup',
    ],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-08',
    title: 'Airy 1 BHK Independent Flat on Kolar Road',
    description:
      'Semi-independent 1 BHK portion on a clean residential street just off Kolar Road main market. Includes a full closed kitchen, cross-ventilated balcony, instant geyser, RO water point, and gated scooter parking.',
    category: 'flat',
    rent: 8500,
    deposit: 17000,
    location: {
      city: 'Bhopal',
      locality: 'Kolar Road',
      address: 'Kolar Road, Near Bima Kunj Bus Stop, Bhopal',
    },
    facilities: ['parking', 'kitchen', 'balcony', 'ro water', 'geyser'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-09',
    title: 'Budget Study Room near Indrapuri Sector B',
    description:
      'Compact, quiet single room designed for students preparing for competitive exams or studying nearby in BHEL Indrapuri. Includes study desk, chair, bookshelf, ceiling fan, attached bath, and shared RO drinking water.',
    category: 'room',
    rent: 3800,
    deposit: 3800,
    location: {
      city: 'Bhopal',
      locality: 'Indrapuri',
      address: 'Sector B, Near Jubilee Gate, Indrapuri, Bhopal',
    },
    facilities: ['wifi', 'parking', 'ro water', 'study desk', 'attached bath'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-10',
    title: 'Semi-Furnished 1 BHK Flat near Shahpura Lake',
    description:
      'Neat 1 BHK residence minutes from Shahpura Lake walking track and local grocery stores. Features AC in the bedroom, modular kitchen platform, almirah, washing machine hookup, and covered parking bay.',
    category: 'flat',
    rent: 10200,
    deposit: 20400,
    location: {
      city: 'Bhopal',
      locality: 'Shahpura',
      address: 'Sector A, Near Shahpura Lake View Road, Bhopal',
    },
    facilities: ['wifi', 'ac', 'kitchen', 'furnished', 'laundry', 'parking'],
    availabilityStatus: 'paused',
  },

  // --- Ujjain (5) ---
  {
    demoCode: 'RD-DEMO-11',
    title: 'Clean Single Room near Freeganj Clock Tower',
    description:
      'Affordable single occupancy room in the heart of Freeganj with quick access to buses, markets, and coaching centers. Includes tiled flooring, attached bathroom, reliable Wi-Fi connection, study table, and filtered water.',
    category: 'room',
    rent: 3200,
    deposit: 3200,
    location: {
      city: 'Ujjain',
      locality: 'Freeganj',
      address: 'Near Tower Chowk, Freeganj, Ujjain',
    },
    facilities: ['wifi', 'ro water', 'attached bath', 'study desk'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-12',
    title: 'Comfort Sharing PG Residence in Nanakheda',
    description:
      'Safe and well-kept PG accommodation near Nanakheda bus stand with separate wing access. Offers daily home-style meals, laundry facility, bicycle and bike parking, CCTV coverage at entry gates, and purified drinking water.',
    category: 'pg',
    rent: 4500,
    deposit: 4500,
    location: {
      city: 'Ujjain',
      locality: 'Nanakheda',
      address: 'Near Nanakheda Bus Stand Main Road, Ujjain',
    },
    facilities: ['wifi', 'meals', 'laundry', 'parking', 'cctv', 'ro water'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-13',
    title: 'Family-Ready 1 BHK Flat in Rishi Nagar',
    description:
      'Well-maintained ground-floor 1 BHK flat in a calm residential colony close to schools and clinics. Comes with a separate kitchen room, sit-out balcony, geyser, inverter connection, and gated two-wheeler parking.',
    category: 'flat',
    rent: 7800,
    deposit: 15600,
    location: {
      city: 'Ujjain',
      locality: 'Rishi Nagar',
      address: 'Extension Lane 2, Rishi Nagar, Ujjain',
    },
    facilities: ['kitchen', 'parking', 'balcony', 'geyser', 'power backup'],
    availabilityStatus: 'available',
  },
  {
    demoCode: 'RD-DEMO-14',
    title: 'Corner 2 BHK Apartment off Dewas Road',
    description:
      'Contemporary 2 BHK apartment in a mid-rise complex near Dewas Road commercial belt. Features AC bedrooms, full furnishings, modular kitchen, shared laundry terrace, passenger lift, and reserved covered parking.',
    category: 'apartment',
    rent: 12500,
    deposit: 25000,
    location: {
      city: 'Ujjain',
      locality: 'Dewas Road',
      address: 'Near Engineering College Crossing, Dewas Road, Ujjain',
    },
    facilities: [
      'wifi',
      'ac',
      'parking',
      'furnished',
      'kitchen',
      'laundry',
      'lift',
    ],
    availabilityStatus: 'occupied',
  },
  {
    demoCode: 'RD-DEMO-15',
    title: 'AC Single-Occupancy PG Suite in Sethi Nagar',
    description:
      'Private air-conditioned PG suite offering hotel-like tidiness with homely meals and laundry included. Furnished with bed, mattress, wardrobe, Wi-Fi router access, and monitored corridor CCTV near Sethi Nagar Park.',
    category: 'pg',
    rent: 6200,
    deposit: 6200,
    location: {
      city: 'Ujjain',
      locality: 'Sethi Nagar',
      address: 'Near Sethi Nagar Community Park, Ujjain',
    },
    facilities: ['wifi', 'ac', 'meals', 'furnished', 'laundry', 'cctv'],
    availabilityStatus: 'paused',
  },
]

function extractDemoCode(description) {
  if (typeof description !== 'string') return null
  const match = description.match(DEMO_MARKER_REGEX)
  return match ? match[1] : null
}

function buildValidatedPayloads() {
  return DEMO_LISTINGS.map(({ demoCode, ...raw }) => {
    const validated = validateCreateListingBody({
      ...raw,
      description: withDemoMarker(raw.description, demoCode),
    })
    return { demoCode, payload: validated }
  })
}

async function run() {
  const args = new Set(process.argv.slice(2))
  const isClean = args.has('--clean')
  const isDryRun = args.has('--dry-run')
  const isStatus = args.has('--status')

  const modeCount = [isClean, isDryRun, isStatus].filter(Boolean).length
  if (modeCount > 1) {
    console.error('[seed] Use at most one flag: --status, --dry-run, or --clean.')
    process.exitCode = 1
    return
  }

  const validatedItems = buildValidatedPayloads()

  const connected = await connectDB()
  if (!connected) {
    console.error('[seed] MONGODB_URI is required to run this script.')
    process.exitCode = 1
    return
  }

  try {
    const existingDemoDocs = await Listing.find({
      description: { $regex: DEMO_MARKER_REGEX },
    })
      .select('_id title ownerId location.city availabilityStatus description')
      .lean()

    const totalListings = await Listing.countDocuments()
    const realListingCount = totalListings - existingDemoDocs.length

    if (isStatus) {
      const activeOwners = await User.find({ role: 'owner', status: 'active' })
        .sort({ createdAt: 1 })
        .select('_id city role status')
        .lean()

      const usersByRole = await User.find({}).select('role status').lean()
      const roleSummary = usersByRole.reduce((acc, user) => {
        const key = `${user.role}:${user.status}`
        acc[key] = (acc[key] || 0) + 1
        return acc
      }, {})

      console.log(
        JSON.stringify(
          {
            activeOwnerCount: activeOwners.length,
            activeOwnerIds: activeOwners.map((o) => o._id.toString()),
            userCountsByRoleAndStatus: roleSummary,
            totalListings,
            realListingCount,
            demoListingCount: existingDemoDocs.length,
          },
          null,
          2,
        ),
      )
      return
    }

    if (isClean) {
      if (existingDemoDocs.length === 0) {
        console.log('[seed] No demo listings found. Nothing removed.')
        return
      }
      const result = await Listing.deleteMany({
        description: { $regex: DEMO_MARKER_REGEX },
      })
      console.log(
        `[seed] Removed ${result.deletedCount} demo listing(s). Real listings untouched: ${realListingCount}.`,
      )
      return
    }

    const activeOwners = await User.find({ role: 'owner', status: 'active' })
      .sort({ createdAt: 1 })
      .select('_id city')
      .lean()

    if (activeOwners.length === 0) {
      console.error(
        '[seed] No active owner accounts found in MongoDB. Create/register at least one user with role "owner" before seeding demo listings.',
      )
      process.exitCode = 1
      return
    }

    const existingCodes = new Set(
      existingDemoDocs.map((doc) => extractDemoCode(doc.description)).filter(Boolean),
    )

    const toInsert = []
    let skipped = 0

    validatedItems.forEach(({ demoCode, payload }, index) => {
      if (existingCodes.has(demoCode)) {
        skipped += 1
        return
      }
      const assignedOwner = activeOwners[index % activeOwners.length]
      toInsert.push({
        demoCode,
        doc: {
          ...payload,
          ownerId: assignedOwner._id,
          images: [],
          moderationStatus: 'active',
        },
      })
    })

    if (isDryRun) {
      console.log(
        JSON.stringify(
          {
            mode: 'dry-run',
            activeOwnerCount: activeOwners.length,
            realListingCount,
            alreadyPresentDemoCount: skipped,
            wouldInsertCount: toInsert.length,
            wouldInsertCodes: toInsert.map((item) => item.demoCode),
          },
          null,
          2,
        ),
      )
      return
    }

    if (toInsert.length === 0) {
      console.log(
        `[seed] All ${validatedItems.length} demo listings already exist. Inserted: 0, Skipped: ${skipped}, Real listings untouched: ${realListingCount}.`,
      )
      return
    }

    const inserted = await Listing.insertMany(toInsert.map((item) => item.doc))
    console.log(
      `[seed] Inserted: ${inserted.length}, Skipped (duplicates): ${skipped}, Owners used: ${activeOwners.length}, Real listings untouched: ${realListingCount}.`,
    )
  } finally {
    await disconnectDB()
  }
}

run().catch((error) => {
  console.error('[seed] Failed:', error.message)
  process.exitCode = 1
})
