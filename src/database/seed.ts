/**
 * ─────────────────────────────────────────────────────────────
 *  Rwanda Housing Platform — Database Seeder
 * ─────────────────────────────────────────────────────────────
 *
 *  Usage:
 *    npx ts-node -r tsconfig-paths/register src/database/seed.ts
 *
 *  What it does:
 *    1. Connects to MongoDB
 *    2. Creates an admin account (if not already exists)
 *    3. Creates sample seller + user accounts for testing
 *    4. Optionally seeds sample properties
 *
 *  All credentials are printed to the console after seeding.
 * ─────────────────────────────────────────────────────────────
 */

import 'reflect-metadata';
import mongoose from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

dotenv.config();

// ─── Inline schemas (avoid circular NestJS module deps) ────────────────────

const UserSchema = new mongoose.Schema(
  {
    fullName: String,
    email: { type: String, lowercase: true, sparse: true },
    phone: { type: String, unique: true },
    password: String,
    role: { type: String, enum: ['user', 'seller', 'admin'], default: 'user' },
    profilePicture: { type: String, default: null },
    preferredLanguage: { type: String, enum: ['en', 'rw'], default: 'en' },
    isVerifiedSeller: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const PropertySchema = new mongoose.Schema(
  {
    sellerId: mongoose.Schema.Types.ObjectId,
    title: String,
    description: String,
    type: String,
    price: Number,
    currency: { type: String, default: 'RWF' },
    images: [String],
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: [Number],
    },
    address: String,
    region: String,
    district: String,
    sector: String,
    isAvailable: { type: Boolean, default: true },
    bookingFee: { type: Number, default: 2000 },
  },
  { timestamps: true },
);
PropertySchema.index({ location: '2dsphere' });

// ─── Models ────────────────────────────────────────────────────────────────

const User = mongoose.model('User', UserSchema);
const Property = mongoose.model('Property', PropertySchema);

// ─── Helpers ───────────────────────────────────────────────────────────────

const hash = (pw: string) => bcrypt.hash(pw, 12);

function log(icon: string, label: string, value?: string) {
  const pad = label.padEnd(22);
  console.log(`  ${icon} ${pad}${value ?? ''}`);
}

// ─── Seed Data ─────────────────────────────────────────────────────────────

const ADMIN = {
  fullName: 'Platform Admin',
  email: 'admin@rwandahousing.rw',
  phone: '0700000001',
  password: 'Admin@1234!',
  role: 'admin' as const,
  preferredLanguage: 'en',
};

const SELLER = {
  fullName: 'Alice Uwimana',
  email: 'alice@example.com',
  phone: '0788100001',
  password: 'Seller@1234!',
  role: 'seller' as const,
  isVerifiedSeller: true,
  preferredLanguage: 'en',
};

const USER = {
  fullName: 'Bob Niyonzima',
  email: 'bob@example.com',
  phone: '0788200001',
  password: 'User@1234!',
  role: 'user' as const,
  preferredLanguage: 'rw',
};

// Kigali sample properties (placeholder Cloudinary-style URLs)
const PLACEHOLDER_IMAGES = Array(7).fill(
  'https://res.cloudinary.com/demo/image/upload/sample_house.jpg',
);

const SAMPLE_PROPERTIES = [
  {
    title: '3 Bedroom House for Rent in Kacyiru',
    description: 'Spacious modern house near Kigali Convention Center with garden, parking, and 24/7 security.',
    type: 'rent',
    price: 350000,
    location: { type: 'Point', coordinates: [30.0588, -1.9441] },
    address: 'KG 123 St, Kacyiru',
    region: 'Kigali',
    district: 'Gasabo',
    sector: 'Kacyiru',
    bookingFee: 2000,
  },
  {
    title: '2 Bedroom Apartment for Sale in Nyamirambo',
    description: 'Fully furnished apartment in the heart of Nyamirambo. Close to market, transport, and schools.',
    type: 'sale',
    price: 25000000,
    location: { type: 'Point', coordinates: [30.0411, -1.9830] },
    address: 'KN 45 Ave, Nyamirambo',
    region: 'Kigali',
    district: 'Nyarugenge',
    sector: 'Nyamirambo',
    bookingFee: 5000,
  },
  {
    title: 'Student Room for Rent near UR',
    description: 'Affordable single room with shared facilities near University of Rwanda, Gikondo campus.',
    type: 'rent',
    price: 60000,
    location: { type: 'Point', coordinates: [30.0715, -1.9700] },
    address: 'KG 11 Ave, Gikondo',
    region: 'Kigali',
    district: 'Kicukiro',
    sector: 'Gikondo',
    bookingFee: 1000,
  },
];

// ─── Main ──────────────────────────────────────────────────────────────────

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/rwanda-housing';

  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║      Rwanda Housing Platform — DB Seeder         ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  console.log(`📡 Connecting to MongoDB...`);
  await mongoose.connect(uri);
  console.log(`✅ Connected to: ${uri}\n`);

  // ── Admin ──────────────────────────────────────────────────────────────
  console.log('━━━ 👑 ADMIN ACCOUNT ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  let admin = await User.findOne({ phone: ADMIN.phone });
  if (admin) {
    console.log('  ⏭  Admin already exists — skipping creation.\n');
  } else {
    admin = await User.create({ ...ADMIN, password: await hash(ADMIN.password) });
    console.log('  ✅ Created admin account.');
  }
  log('📧', 'Email:', ADMIN.email);
  log('📱', 'Phone:', ADMIN.phone);
  log('🔑', 'Password:', ADMIN.password);
  log('🎭', 'Role:', 'admin');
  log('🆔', 'MongoDB ID:', admin._id.toString());
  console.log();

  // ── Seller ─────────────────────────────────────────────────────────────
  console.log('━━━ 🏪 SELLER ACCOUNT ━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  let seller = await User.findOne({ phone: SELLER.phone });
  if (seller) {
    console.log('  ⏭  Seller already exists — skipping creation.\n');
  } else {
    seller = await User.create({ ...SELLER, password: await hash(SELLER.password) });
    console.log('  ✅ Created seller account (pre-approved).');
  }
  log('📧', 'Email:', SELLER.email);
  log('📱', 'Phone:', SELLER.phone);
  log('🔑', 'Password:', SELLER.password);
  log('🎭', 'Role:', 'seller (verified)');
  log('🆔', 'MongoDB ID:', seller._id.toString());
  console.log();

  // ── Regular User ───────────────────────────────────────────────────────
  console.log('━━━ 👤 USER ACCOUNT ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  let user = await User.findOne({ phone: USER.phone });
  if (user) {
    console.log('  ⏭  User already exists — skipping creation.\n');
  } else {
    user = await User.create({ ...USER, password: await hash(USER.password) });
    console.log('  ✅ Created regular user account.');
  }
  log('📧', 'Email:', USER.email);
  log('📱', 'Phone:', USER.phone);
  log('🔑', 'Password:', USER.password);
  log('🎭', 'Role:', 'user');
  log('🆔', 'MongoDB ID:', user._id.toString());
  console.log();

  // ── Sample Properties ──────────────────────────────────────────────────
  console.log('━━━ 🏠 SAMPLE PROPERTIES ━━━━━━━━━━━━━━━━━━━━━━━━━');
  const existingCount = await Property.countDocuments({ sellerId: seller._id });
  if (existingCount >= SAMPLE_PROPERTIES.length) {
    console.log(`  ⏭  ${existingCount} properties already exist — skipping.\n`);
  } else {
    for (const p of SAMPLE_PROPERTIES) {
      const exists = await Property.findOne({ title: p.title, sellerId: seller._id });
      if (!exists) {
        const created = await Property.create({
          ...p,
          sellerId: seller._id,
          images: PLACEHOLDER_IMAGES,
        });
        log('✅', p.title.substring(0, 35) + '…', created._id.toString());
      } else {
        log('⏭ ', p.title.substring(0, 35) + '…', 'already exists');
      }
    }
    console.log();
  }

  // ── Summary ────────────────────────────────────────────────────────────
  const totalUsers = await User.countDocuments();
  const totalProperties = await Property.countDocuments();

  console.log('━━━ 📊 DATABASE SUMMARY ━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('👥', 'Total users:', String(totalUsers));
  log('🏠', 'Total properties:', String(totalProperties));
  console.log();

  console.log('━━━ 🚀 NEXT STEPS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  1. Start the server:   npm run start:dev');
  console.log('  2. Open Swagger docs:  http://localhost:3000/api/docs');
  console.log('  3. Login as admin:     POST /api/v1/auth/login');
  console.log(`       { "identifier": "${ADMIN.phone}", "password": "${ADMIN.password}" }`);
  console.log();
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║              Seeding complete! ✅                ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('\n❌ Seeder failed:', err.message);
  mongoose.disconnect();
  process.exit(1);
});
