import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDoc 
} from "firebase/firestore";

dotenv.config();

const app = express();
app.use(express.json());

// Normalize Vercel serverless incoming paths to enforce the /api prefix inside Express
app.use((req, res, next) => {
  if (process.env.VERCEL && !req.url.startsWith("/api")) {
    req.url = "/api" + req.url;
  }
  next();
});

const PORT = 3000;
const DB_FILE = process.env.VERCEL
  ? path.join("/tmp", "db-store.json")
  : path.join(process.cwd(), "db-store.json");

// Firebase Live Cloud Database initialization
const firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
let firestoreDb: any = null;

if (process.env.FIREBASE_CONFIG) {
  try {
    const firebaseConfig = JSON.parse(process.env.FIREBASE_CONFIG);
    const firebaseApp = initializeApp(firebaseConfig);
    firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
    console.log(`🔥 Connected to Live Firebase Firestore via environment variable (VERCEL safe): ${firebaseConfig.projectId}`);
  } catch (err) {
    console.error("Failed to initialize Firestore Client SDK on server from env config:", err);
  }
} else if (fs.existsSync(firebaseConfigPath)) {
  try {
    const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf8"));
    const firebaseApp = initializeApp(firebaseConfig);
    firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
    console.log(`🔥 Connected to Live Firebase Firestore: ${firebaseConfig.projectId} / ${firebaseConfig.firestoreDatabaseId}`);
  } catch (err) {
    console.error("Failed to initialize Firestore Client SDK on server:", err);
  }
} else {
  console.log("ℹ️ No firebase-applet-config.json discovered. Operating in Local persistent JSON file mode.");
}

// Define basic interface for DB
interface Booking {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  notes?: string;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  createdAt: string;
}

interface Testimonial {
  id: string;
  name: string;
  rating: number;
  review: string;
  service: string;
  photoUrl?: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  date: string;
  moderated: boolean;
  isCustomerSubmitted?: boolean;
}

interface Service {
  id: string;
  name: string;
  category: "makeup" | "hair" | "skin" | "nail" | "spa" | "waxing";
  price: number;
  originalPrice?: number;
  description: string;
  duration?: string;
}

interface Offer {
  id: string;
  title: string;
  discount: string;
  code?: string;
  expiry: string;
  description: string;
}

interface ContactQuery {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
  replied?: boolean;
}

interface DB {
  services: Service[];
  testimonials: Testimonial[];
  bookings: Booking[];
  offers: Offer[];
  contacts: ContactQuery[];
  gallery: { id: string; category: string; title: string; url: string; afterUrl?: string }[];
}

const DEFAULT_DB: DB = {
  services: [
    // Makeup
    { id: "s1", name: "Bridal HD Makeup Package", category: "makeup", price: 8500, originalPrice: 12000, description: "Bridal makeover including pre-makeup facial prep, hair styling, bridal draping, and eyelash extensions.", duration: "180 mins" },
    { id: "s2", name: "Elegant Party Makeup", category: "makeup", price: 2500, originalPrice: 3500, description: "Stunning HD look tailored for cocktails, high teas, and family festivals. Lash placement included.", duration: "90 mins" },
    { id: "s3", name: "Engagement & Sagri Makeover", category: "makeup", price: 5000, originalPrice: 7000, description: "Beautiful custom dewy and radiant look with luxury products perfect for camera work.", duration: "120 mins" },
    { id: "s4", name: "Premium Airbrush Makeup", category: "makeup", price: 11500, originalPrice: 15000, description: "Silicon/water-based machine airbrush for a completely poreless and 24-hour heatproof bridal output.", duration: "180 mins" },
    
    // Hair
    { id: "s5", name: "Advanced Hair Sculpting & Cut", category: "hair", price: 599, originalPrice: 1000, description: "Custom haircut by specialists paired with blowdry, nourishing serum, and thermal root setting.", duration: "45 mins" },
    { id: "s6", name: "Express Nourishing Hair Spa", category: "hair", price: 1199, originalPrice: 1800, description: "Steam-heated repair therapy using L'Oreal Professional ampoules to control frizzy shafts.", duration: "60 mins" },
    { id: "s7", name: "Bridal Keratin Ultra Restoration", category: "hair", price: 3499, originalPrice: 5000, description: "Organic botanical hair repair therapy that infuses amino-complexes into damaged colored tresses.", duration: "120 mins" },
    { id: "s8", name: "Organic Hair Spa & Color Touch-up", category: "hair", price: 1999, originalPrice: 2800, description: "Gentle ammonia-free root coverage blended with vitamin-infused massage mask.", duration: "90 mins" },
    
    // Skin Care
    { id: "s9", name: "Luxury Golden Glow Facial", category: "skin", price: 1799, originalPrice: 2500, description: "Authentic multi-step 24K gold foil massage, charcoal impurity extraction, and oxygenation peel.", duration: "75 mins" },
    { id: "s10", name: "Anti-Aging Collagen Boost Mask", category: "skin", price: 2499, originalPrice: 3500, description: "Firms skin, restores fine hydration levels, and utilizes ultrasound serums for tightening contours.", duration: "90 mins" },
    { id: "s11", name: "Detan & Melanin Balance Therapy", category: "skin", price: 999, originalPrice: 1500, description: "Cranberry and active Kojic acid pack to remove skin burning and uneven solar pigmentation safely.", duration: "45 mins" },
    
    // Nail
    { id: "s12", name: "French Gel Extensions & Extensions", category: "nail", price: 1499, originalPrice: 2200, description: "Premium, durable fiber gel tip installations featuring classic French borders or iridescent dust overlay.", duration: "90 mins" },
    { id: "s13", name: "Luxury Pedicure & Manicure Duo", category: "nail", price: 1199, originalPrice: 1800, description: "Warm mineral salt bubble soak, organic scrub, cuticle filing, massage, and high-shine polish.", duration: "80 mins" },
    { id: "s14", name: "Studio Custom Nail Art (10 fingers)", category: "nail", price: 799, originalPrice: 1200, description: "Handpainted graphics, gemstones, marble finishes, or gold-foil modern lines by master nail technicians.", duration: "60 mins" },

    // Spa
    { id: "s15", name: "Aromatherapy Full Body Healing Spa", category: "spa", price: 2199, originalPrice: 3200, description: "Indulgent full body therapeutic massage with coldpress lavender, rose oils to calm nervous fatigue.", duration: "90 mins" },
    { id: "s16", name: "Stress Relief Hot Oil Head Massage", category: "spa", price: 499, originalPrice: 800, description: "Warm sesame and pure tea-tree oil deep massage targets cranial pressure and nourishes follicles.", duration: "30 mins" },

    // Waxing & Threading
    { id: "s17", name: "Rica Liposome Waxing - Full Arms/Legs", category: "skin", price: 899, originalPrice: 1400, description: "Gentle liposoluble waxing utilizing Italian Rica formulas that leave zero post-wax redness or bumps.", duration: "50 mins" },
    { id: "s18", name: "Gold Threading Precision Combo (Face/Brows)", category: "waxing", price: 199, originalPrice: 300, description: "Organic antibacterial cotton threading for perfect eyebrow arching and full-chin hair extraction safely.", duration: "25 mins" }
  ],
  testimonials: [
    {
      id: "t1",
      name: "Riddhima Sharma",
      rating: 5,
      review: "Absolutely loved my bridal look! It was perfectly custom and held up fantastic through the entire night without a single crease. Roopkala Makeover really made my dream bridal come true on a budget!",
      service: "Bridal HD Makeup Package",
      photoUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200",
      date: "2026-04-12",
      moderated: true
    },
    {
      id: "t2",
      name: "Tanya Kapoor",
      rating: 5,
      review: "The hair Smoothening and Keratin treat is unparalleled here. Standard products from luxury brands used right in front of your eyes. My hair feels silk-wrapped, glossy and amazing!",
      service: "Bridal Keratin Ultra Restoration",
      photoUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200",
      date: "2026-05-08",
      moderated: true
    },
    {
      id: "t3",
      name: "Pooja Malhotra",
      rating: 4,
      review: "Cleanest, high-fidelity experience ever. Every tool is carefully sterilized. Facials are incredibly relaxing, worth every penny and highly affordable compared to bloated luxury salons.",
      service: "Luxury Golden Glow Facial",
      photoUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200",
      beforePhotoUrl: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&q=80&w=400",
      afterPhotoUrl: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=400",
      date: "2026-05-15",
      moderated: true
    }
  ],
  bookings: [
    { id: "b1", name: "Ananya Sen", email: "ananya@gmail.com", phone: "+91 98765 43210", service: "Bridal HD Makeup Package", date: "2026-05-28", time: "11:00", notes: "Wedding booking. Please allocate seniors.", status: "confirmed", createdAt: "2026-05-20T10:00:00Z" },
    { id: "b2", name: "Kriti Jha", email: "kriti@yahoo.com", phone: "+91 76543 21098", service: "Luxury Golden Glow Facial", date: "2026-05-24", time: "16:00", notes: "First facial. Skin is sensitive.", status: "pending", createdAt: "2026-05-21T08:15:00Z" }
  ],
  offers: [
    { id: "o1", title: "Luxury Bridal Bliss Package", discount: "25% OFF", code: "BRIDAL25", expiry: "2026-08-31", description: "Inclusions: Airbrush Bridal Makeup + Pre-bridal gold glow facial + Luxury hair spa + Full Rica waxing." },
    { id: "o2", title: "Happy Hour Weekdays Discount", discount: "20% OFF", code: "HAPPYWEEK", expiry: "2026-06-30", description: "Get special 20% flat discount on all skin treatments and wellness spas between 11 AM to 4 PM (Mon-Thurs)." },
    { id: "o3", title: "Pampering Membership Club", discount: "₹999 / year", code: "EXCLUSIVE", expiry: "Permanent", description: "Enroll in Roopkala Circle! Guaranteed 15% discount on all custom hair cuts, styles, and luxury pedicures for a whole year." }
  ],
  contacts: [
    { id: "c1", name: "Nikita Verma", email: "nikita.v@gmail.com", phone: "+91 88877 66554", subject: "Inquiry on Corporate Event Styling", message: "Hi Roopkala! We want to book bulk hairstyles and simple evening party touchups for 12 employees for a beauty awards night next month. Please share prices.", createdAt: "2026-05-21T09:00:00Z", replied: false }
  ],
  gallery: [
    { id: "g1", category: "bridal", title: "Elegant Royal Bengali Bride", url: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=600" },
    { id: "g2", category: "bridal", title: "Pastel Dewy Christian Bridal Makeover", url: "https://images.unsplash.com/photo-1620566374030-943fcf30070e?auto=format&fit=crop&q=80&w=600" },
    { id: "g3", category: "hair", title: "Caramel Highlights & Soft Waves", url: "https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&q=80&w=600" },
    { id: "g4", category: "nail", title: "Pink Iridescent Glitter Art", url: "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&q=80&w=600" },
    { id: "g5", category: "skincare", title: "Premium Hydro-Facial Session", url: "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&q=80&w=600" },
    { id: "g6", category: "transformation", title: "Glow Transformation Before/After", url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=600", afterUrl: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&q=80&w=600" }
  ]
};

// Read database from file layer
function readDB(): DB {
  try {
    if (!fs.existsSync(DB_FILE)) {
      // For Vercel, copy seed database from root directory if available
      const rootDbPath = path.join(process.cwd(), "db-store.json");
      if (process.env.VERCEL && fs.existsSync(rootDbPath)) {
        try {
          const rootDataRaw = fs.readFileSync(rootDbPath, "utf8");
          fs.writeFileSync(DB_FILE, rootDataRaw, "utf8");
          console.log("📂 Seeded Vercel transient storage /tmp from local db-store.json");
          return JSON.parse(rootDataRaw);
        } catch (copyErr) {
          console.error("Failed to copy master db-store.json from process.cwd() on Vercel:", copyErr);
        }
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
      return DEFAULT_DB;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading database file:", err);
    return DEFAULT_DB;
  }
}

// Write to file database
function writeDB(data: DB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing to database file:", err);
  }
}

// -------------------------------------------------------------
// FIRESTORE LIVE REPOSITORY ABSTRACTIONS & AUTO-SEED LOGIC
// -------------------------------------------------------------

// Bulletproof helper to prevent any backend hanging on database collections connection
function withTimeout<T>(promise: Promise<T>, timeoutMs: number = 5000): Promise<T> {
  // Pad the timeout to a safe minimum of 5000ms for stable cloud storage cold-starts
  const effectiveTimeout = Math.max(timeoutMs, 5000);
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Database connection timed out"));
    }, effectiveTimeout);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

// -- Services --
async function getServices(): Promise<Service[]> {
  if (firestoreDb) {
    try {
      const snap = await withTimeout(getDocs(collection(firestoreDb, "services")), 1800);
      if (!snap.empty) {
        return snap.docs.map(docSnap => docSnap.data() as Service);
      }
    } catch (err) {
      console.error("Error getting services from Firestore:", err);
    }
  }
  return readDB().services;
}

async function saveService(service: Service): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(setDoc(doc(firestoreDb, "services", service.id), service), 1800);
      return;
    } catch (err) {
      console.error("Error saving service to Firestore:", err);
    }
  }
  const db = readDB();
  const idx = db.services.findIndex(s => s.id === service.id);
  if (idx === -1) {
    db.services.push(service);
  } else {
    db.services[idx] = service;
  }
  writeDB(db);
}

async function removeService(id: string): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(deleteDoc(doc(firestoreDb, "services", id)), 1800);
      return;
    } catch (err) {
      console.error("Error removing service from Firestore:", err);
    }
  }
  const db = readDB();
  db.services = db.services.filter(s => s.id !== id);
  writeDB(db);
}

// -- Testimonials --
async function getTestimonials(): Promise<Testimonial[]> {
  if (firestoreDb) {
    try {
      const snap = await withTimeout(getDocs(collection(firestoreDb, "testimonials")), 1800);
      if (!snap.empty) {
        // Testimonials usually show newest first
        const items = snap.docs.map(docSnap => docSnap.data() as Testimonial);
        return items.sort((a, b) => b.date.localeCompare(a.date));
      }
    } catch (err) {
      console.error("Error getting testimonials from Firestore:", err);
    }
  }
  return readDB().testimonials;
}

async function saveTestimonial(t: Testimonial): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(setDoc(doc(firestoreDb, "testimonials", t.id), t), 1800);
      return;
    } catch (err) {
      console.error("Error saving testimonial to Firestore:", err);
    }
  }
  const db = readDB();
  const idx = db.testimonials.findIndex(item => item.id === t.id);
  if (idx === -1) {
    db.testimonials.unshift(t);
  } else {
    db.testimonials[idx] = t;
  }
  writeDB(db);
}

async function removeTestimonial(id: string): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(deleteDoc(doc(firestoreDb, "testimonials", id)), 1800);
      return;
    } catch (err) {
      console.error("Error removing testimonial from Firestore:", err);
    }
  }
  const db = readDB();
  db.testimonials = db.testimonials.filter(t => t.id !== id);
  writeDB(db);
}

// -- Bookings --
async function getBookings(): Promise<Booking[]> {
  if (firestoreDb) {
    try {
      const snap = await withTimeout(getDocs(collection(firestoreDb, "bookings")), 1800);
      if (!snap.empty) {
        return snap.docs.map(docSnap => docSnap.data() as Booking);
      }
    } catch (err) {
      console.error("Error getting bookings from Firestore:", err);
    }
  }
  return readDB().bookings;
}

async function saveBooking(b: Booking): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(setDoc(doc(firestoreDb, "bookings", b.id), b), 1800);
      return;
    } catch (err) {
      console.error("Error saving booking to Firestore:", err);
    }
  }
  const db = readDB();
  const idx = db.bookings.findIndex(item => item.id === b.id);
  if (idx === -1) {
    db.bookings.push(b);
  } else {
    db.bookings[idx] = b;
  }
  writeDB(db);
}

async function removeBooking(id: string): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(deleteDoc(doc(firestoreDb, "bookings", id)), 1800);
      return;
    } catch (err) {
      console.error("Error removing booking from Firestore:", err);
    }
  }
  const db = readDB();
  db.bookings = db.bookings.filter(b => b.id !== id);
  writeDB(db);
}

// -- Offers --
async function getOffers(): Promise<Offer[]> {
  if (firestoreDb) {
    try {
      const snap = await withTimeout(getDocs(collection(firestoreDb, "offers")), 1800);
      if (!snap.empty) {
        return snap.docs.map(docSnap => docSnap.data() as Offer);
      }
    } catch (err) {
      console.error("Error getting offers from Firestore:", err);
    }
  }
  return readDB().offers;
}

async function saveOffer(o: Offer): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(setDoc(doc(firestoreDb, "offers", o.id), o), 1800);
      return;
    } catch (err) {
      console.error("Error saving offer to Firestore:", err);
    }
  }
  const db = readDB();
  const idx = db.offers.findIndex(item => item.id === o.id);
  if (idx === -1) {
    db.offers.push(o);
  } else {
    db.offers[idx] = o;
  }
  writeDB(db);
}

async function removeOffer(id: string): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(deleteDoc(doc(firestoreDb, "offers", id)), 1800);
      return;
    } catch (err) {
      console.error("Error removing offer from Firestore:", err);
    }
  }
  const db = readDB();
  db.offers = db.offers.filter(o => o.id !== id);
  writeDB(db);
}

// -- Contacts --
async function getContacts(): Promise<ContactQuery[]> {
  if (firestoreDb) {
    try {
      const snap = await withTimeout(getDocs(collection(firestoreDb, "contacts")), 1800);
      if (!snap.empty) {
        return snap.docs.map(docSnap => docSnap.data() as ContactQuery);
      }
    } catch (err) {
      console.error("Error getting contacts from Firestore:", err);
    }
  }
  return readDB().contacts;
}

async function saveContact(c: ContactQuery): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(setDoc(doc(firestoreDb, "contacts", c.id), c), 1800);
      return;
    } catch (err) {
      console.error("Error saving contact to Firestore:", err);
    }
  }
  const db = readDB();
  const idx = db.contacts.findIndex(item => item.id === c.id);
  if (idx === -1) {
    db.contacts.push(c);
  } else {
    db.contacts[idx] = c;
  }
  writeDB(db);
}

async function removeContact(id: string): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(deleteDoc(doc(firestoreDb, "contacts", id)), 1800);
      return;
    } catch (err) {
      console.error("Error removing contact from Firestore:", err);
    }
  }
  const db = readDB();
  db.contacts = db.contacts.filter(c => c.id !== id);
  writeDB(db);
}

// -- Gallery Showcase --
async function getGallery(): Promise<any[]> {
  if (firestoreDb) {
    try {
      const snap = await withTimeout(getDocs(collection(firestoreDb, "gallery")), 1800);
      if (!snap.empty) {
        return snap.docs.map(docSnap => docSnap.data());
      }
    } catch (err) {
      console.error("Error getting gallery from Firestore:", err);
    }
  }
  return readDB().gallery;
}

async function saveGalleryItem(item: any): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(setDoc(doc(firestoreDb, "gallery", item.id), item), 1800);
      return;
    } catch (err) {
      console.error("Error saving gallery item to Firestore:", err);
    }
  }
  const db = readDB();
  const idx = db.gallery.findIndex(g => g.id === item.id);
  if (idx === -1) {
    db.gallery.push(item);
  } else {
    db.gallery[idx] = item;
  }
  writeDB(db);
}

async function removeGalleryItem(id: string): Promise<void> {
  if (firestoreDb) {
    try {
      await withTimeout(deleteDoc(doc(firestoreDb, "gallery", id)), 1800);
      return;
    } catch (err) {
      console.error("Error removing gallery item from Firestore:", err);
    }
  }
  const db = readDB();
  db.gallery = db.gallery.filter(g => g.id !== id);
  writeDB(db);
}

async function syncAndSeedFirestore() {
  if (!firestoreDb) return;
  try {
    console.log("🌐 Initiating Auto-Seed checks on Live Firebase Firestore...");

    // 1. Services
    const snapServices = await withTimeout(getDocs(collection(firestoreDb, "services")), 1000);
    if (snapServices.empty) {
      console.log("🌱 Firestore collection 'services' is empty. Seeding defaults...");
      const localDB = readDB();
      for (const s of localDB.services) {
        await withTimeout(setDoc(doc(firestoreDb, "services", s.id), s), 1000);
      }
    }

    // 2. Testimonials
    const snapTestimonials = await withTimeout(getDocs(collection(firestoreDb, "testimonials")), 1000);
    if (snapTestimonials.empty) {
      console.log("🌱 Firestore collection 'testimonials' is empty. Seeding defaults...");
      const localDB = readDB();
      for (const t of localDB.testimonials) {
        await withTimeout(setDoc(doc(firestoreDb, "testimonials", t.id), t), 1000);
      }
    }

    // 3. Bookings
    const snapBookings = await withTimeout(getDocs(collection(firestoreDb, "bookings")), 1000);
    if (snapBookings.empty) {
      console.log("🌱 Firestore collection 'bookings' is empty. Seeding defaults...");
      const localDB = readDB();
      for (const b of localDB.bookings) {
        await withTimeout(setDoc(doc(firestoreDb, "bookings", b.id), b), 1000);
      }
    }

    // 4. Offers
    const snapOffers = await withTimeout(getDocs(collection(firestoreDb, "offers")), 1000);
    if (snapOffers.empty) {
      console.log("🌱 Firestore collection 'offers' is empty. Seeding defaults...");
      const localDB = readDB();
      for (const o of localDB.offers) {
        await withTimeout(setDoc(doc(firestoreDb, "offers", o.id), o), 1000);
      }
    }

    // 5. Contacts
    const snapContacts = await withTimeout(getDocs(collection(firestoreDb, "contacts")), 1000);
    if (snapContacts.empty) {
      console.log("🌱 Firestore collection 'contacts' is empty. Seeding defaults...");
      const localDB = readDB();
      for (const c of localDB.contacts) {
        await withTimeout(setDoc(doc(firestoreDb, "contacts", c.id), c), 1000);
      }
    }

    // 6. Gallery
    const snapGallery = await withTimeout(getDocs(collection(firestoreDb, "gallery")), 1000);
    if (snapGallery.empty) {
      console.log("🌱 Firestore collection 'gallery' is empty. Seeding defaults...");
      const localDB = readDB();
      for (const g of localDB.gallery) {
        await withTimeout(setDoc(doc(firestoreDb, "gallery", g.id), g), 1000);
      }
    }

    console.log("🌸 Firebase Firestore auto-seed check complete; everything is in sync!");
  } catch (err) {
    console.error("Could not run automated Firestore seeding:", err);
  }
}

// -------------------------------------------------------------
// Gemini API client integration with server-side protection
// -------------------------------------------------------------
let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("⚡ Gemini AI initialized successfully on the back-end.");
  } catch (err) {
    console.error("Failed to initialize GoogleGenAI:", err);
  }
} else {
  console.log("ℹ️ No active GEMINI_API_KEY configured. Running AI Assistant in elegant simulator companion-mode.");
}

// API Routes
// ----------------------------------------------------------------------------------------------------------

// 1. SERVICES MANAGEMENT
app.get("/api/services", async (req, res) => {
  try {
    const services = await getServices();
    res.json(services || []);
  } catch (error: any) {
    console.error("GET /api/services error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to retrieve services." });
  }
});

app.post("/api/services", async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name) {
      return res.status(400).json({ success: false, error: "Service name is required." });
    }
    const newService: Service = {
      id: "s_" + Date.now(),
      name: body.name,
      category: body.category || "makeup",
      price: Number(body.price || 0),
      originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
      description: body.description || "",
      duration: body.duration || "45 mins"
    };
    await saveService(newService);
    res.status(201).json({ success: true, service: newService });
  } catch (error: any) {
    console.error("POST /api/services error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to create service entry." });
  }
});

app.put("/api/services/:id", async (req, res) => {
  try {
    const services = await getServices();
    const existingService = services.find(s => s.id === req.params.id);
    if (!existingService) {
      return res.status(404).json({ error: "Service not found" });
    }
    const body = req.body || {};
    const updatedService: Service = {
      ...existingService,
      name: body.name ?? existingService.name,
      category: body.category ?? existingService.category,
      price: body.price !== undefined ? Number(body.price) : existingService.price,
      originalPrice: body.originalPrice !== undefined ? (body.originalPrice ? Number(body.originalPrice) : undefined) : existingService.originalPrice,
      description: body.description ?? existingService.description,
      duration: body.duration ?? existingService.duration
    };
    await saveService(updatedService);
    res.json({ success: true, service: updatedService });
  } catch (error: any) {
    console.error(`PUT /api/services/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to update service entry." });
  }
});

app.delete("/api/services/:id", async (req, res) => {
  try {
    await removeService(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error(`DELETE /api/services/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to delete service." });
  }
});

// 2. TESTIMONIALS MANAGEMENT
app.get("/api/testimonials", async (req, res) => {
  try {
    const testimonials = await getTestimonials();
    res.json(testimonials || []);
  } catch (error: any) {
    console.error("GET /api/testimonials error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to retrieve testimonials." });
  }
});

app.post("/api/testimonials", async (req, res) => {
  try {
    const body = req.body || {};
    const newTestimonial: Testimonial = {
      id: "t_" + Date.now(),
      name: body.name || "Happy Queen",
      rating: Number(body.rating || 5),
      review: body.review || "",
      service: body.service || "General Spa & Glow",
      photoUrl: body.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
      beforePhotoUrl: body.beforePhotoUrl || undefined,
      afterPhotoUrl: body.afterPhotoUrl || undefined,
      date: new Date().toISOString().split("T")[0],
      moderated: true,
      isCustomerSubmitted: true
    };
    await saveTestimonial(newTestimonial);
    res.status(201).json({ success: true, testimonial: newTestimonial });
  } catch (error: any) {
    console.error("POST /api/testimonials error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to post testimonial." });
  }
});

app.put("/api/testimonials/:id", async (req, res) => {
  try {
    const testimonials = await getTestimonials();
    const index = testimonials.findIndex(t => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: "Testimonial not found" });
    }
    const body = req.body || {};
    const updatedTestimonial: Testimonial = {
      ...testimonials[index],
      name: body.name ?? testimonials[index].name,
      rating: body.rating !== undefined ? Number(body.rating) : testimonials[index].rating,
      review: body.review ?? testimonials[index].review,
      service: body.service ?? testimonials[index].service,
      photoUrl: body.photoUrl ?? testimonials[index].photoUrl,
      beforePhotoUrl: body.beforePhotoUrl !== undefined ? body.beforePhotoUrl : testimonials[index].beforePhotoUrl,
      afterPhotoUrl: body.afterPhotoUrl !== undefined ? body.afterPhotoUrl : testimonials[index].afterPhotoUrl,
      moderated: body.moderated !== undefined ? Boolean(body.moderated) : testimonials[index].moderated
    };
    await saveTestimonial(updatedTestimonial);
    res.json({ success: true, testimonial: updatedTestimonial });
  } catch (error: any) {
    console.error(`PUT /api/testimonials/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to update testimonial." });
  }
});

app.delete("/api/testimonials/:id", async (req, res) => {
  try {
    await removeTestimonial(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error(`DELETE /api/testimonials/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to delete testimonial." });
  }
});

// 3. APPOINTMENTS OPERATIONS
app.get("/api/bookings", async (req, res) => {
  try {
    const bookings = await getBookings();
    res.json(bookings || []);
  } catch (error: any) {
    console.error("GET /api/bookings error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to retrieve bookings." });
  }
});

app.post("/api/bookings", async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.phone) {
      return res.status(400).json({ success: false, error: "Missing required fields: name and phone are mandatory." });
    }
    const newBooking: Booking = {
      id: "b_" + Date.now(),
      name: body.name,
      email: body.email || "",
      phone: body.phone,
      service: body.service || "General Inquiry Session",
      date: body.date || new Date().toISOString().split("T")[0],
      time: body.time || "12:00 PM",
      notes: body.notes || "",
      status: "pending",
      createdAt: new Date().toISOString()
    };
    await saveBooking(newBooking);
    res.status(201).json({ success: true, booking: newBooking });
  } catch (error: any) {
    console.error("POST /api/bookings error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to create booking." });
  }
});

app.put("/api/bookings/:id", async (req, res) => {
  try {
    const bookings = await getBookings();
    const index = bookings.findIndex(b => b.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: "Booking not found" });
    }
    const body = req.body || {};
    const updatedBooking: Booking = {
      ...bookings[index],
      status: body.status || bookings[index].status
    };
    await saveBooking(updatedBooking);
    res.json({ success: true, booking: updatedBooking });
  } catch (error: any) {
    console.error(`PUT /api/bookings/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to update booking." });
  }
});

app.delete("/api/bookings/:id", async (req, res) => {
  try {
    await removeBooking(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error(`DELETE /api/bookings/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to delete booking." });
  }
});

// 4. OFFERS & MEMBERSHIP
app.get("/api/offers", async (req, res) => {
  try {
    const offers = await getOffers();
    res.json(offers || []);
  } catch (error: any) {
    console.error("GET /api/offers error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to retrieve offers." });
  }
});

app.post("/api/offers", async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.title) {
      return res.status(400).json({ success: false, error: "Offer title is requested." });
    }
    const newOffer: Offer = {
      id: "o_" + Date.now(),
      title: body.title,
      discount: body.discount || "10% OFF",
      code: body.code || "WELCOME10",
      expiry: body.expiry || "Flexible",
      description: body.description || ""
    };
    await saveOffer(newOffer);
    res.status(201).json({ success: true, offer: newOffer });
  } catch (error: any) {
    console.error("POST /api/offers error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to create offer." });
  }
});

app.delete("/api/offers/:id", async (req, res) => {
  try {
    await removeOffer(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error(`DELETE /api/offers/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to delete offer entry." });
  }
});

// 5. CONTACT CONVERSATIONS
app.get("/api/contacts", async (req, res) => {
  try {
    const contacts = await getContacts();
    res.json(contacts || []);
  } catch (error: any) {
    console.error("GET /api/contacts error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to retrieve contacts." });
  }
});

app.post("/api/contacts", async (req, res) => {
  try {
    const body = req.body || {};
    const newQuery: ContactQuery = {
      id: "c_" + Date.now(),
      name: body.name || "Anonymous",
      email: body.email || "",
      phone: body.phone || "",
      subject: body.subject || "General inquiry",
      message: body.message || "",
      createdAt: new Date().toISOString(),
      replied: false
    };
    await saveContact(newQuery);
    res.status(201).json({ success: true, query: newQuery });
  } catch (error: any) {
    console.error("POST /api/contacts error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to post contact query." });
  }
});

app.put("/api/contacts/:id", async (req, res) => {
  try {
    const contacts = await getContacts();
    const idx = contacts.findIndex(c => c.id === req.params.id);
    if (idx !== -1) {
      const body = req.body || {};
      const updatedContact: ContactQuery = {
        ...contacts[idx],
        replied: body.replied !== undefined ? Boolean(body.replied) : true
      };
      await saveContact(updatedContact);
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error(`PUT /api/contacts/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to edit contact status." });
  }
});

app.delete("/api/contacts/:id", async (req, res) => {
  try {
    await removeContact(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error(`DELETE /api/contacts/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to delete contact query." });
  }
});

// 6. GALLERY MANAGEMENT
app.get("/api/gallery", async (req, res) => {
  try {
    const gallery = await getGallery();
    res.json(gallery || []);
  } catch (error: any) {
    console.error("GET /api/gallery error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to retrieve gallery." });
  }
});

app.post("/api/gallery", async (req, res) => {
  try {
    const body = req.body || {};
    const newImg = {
      id: "g_" + Date.now(),
      category: body.category || "bridal",
      title: body.title || "Luxury style result",
      url: body.url || "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=600",
      afterUrl: body.afterUrl || undefined
    };
    await saveGalleryItem(newImg);
    res.status(201).json({ success: true, item: newImg });
  } catch (error: any) {
    console.error("POST /api/gallery error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to save gallery item." });
  }
});

app.delete("/api/gallery/:id", async (req, res) => {
  try {
    await removeGalleryItem(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error(`DELETE /api/gallery/${req.params.id} error:`, error);
    res.status(500).json({ success: false, error: error.message || "Failed to delete gallery item." });
  }
});

// Admin login verification route (Simulated secure token setup)
app.post("/api/admin/login", (req, res) => {
  try {
    const body = req.body || {};
    const { username, password } = body;
    if (username === "sarlasuryawanshi56964" && password === "oxford54321") {
      res.json({ success: true, token: "jwt_roopkala_makeover_secret_token", role: "admin" });
    } else {
      // Return 200 OK with success: false to prevent enterprise firewalls, gateways, and reverse-proxies from intercepting the 401 status to show custom HTML error views.
      res.json({ success: false, error: "Incorrect credentials. Unauthorized access forbidden." });
    }
  } catch (error: any) {
    console.error("Admin login validation error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to authenticate." });
  }
});

// 7. GEMINI AI BEAUTY CHATBOT ASSISTANT
app.post("/api/chat", async (req, res) => {
  try {
    const body = req.body || {};
    const { message, history } = body;

    if (!message) {
      return res.status(400).json({ error: "Missing prompt query" });
    }

    // System instruction detailing beauty personality, services, and policies
    const systemInstruction = `You are "Roopkala Beauty Consultant", the digital beauty, makeup, and skin specialist representing "ROOPKALA MAKEOVER" beauty parlour. 
Your goal is to give styling tips, answer beauty inquiries, suggest suitable Roopkala parlour services inside category makeup, hair, skin care, nails, spa, and waxing, and convince the client to style or book with us.

Brand details to keep in mind:
- Brand Name: ROOPKALA MAKEOVER.
- Ethos: Luxurious products, custom premium beauty, and extremely budget-friendly prices.
- Services we offer: HD Bridal Makeup, Airbrush Makeup, Glow Facials, L'Oreal Hair Spas, Keratin restore, Gel extensions, and body aroma spas.
- Booking: Recommend booking appointments online through the website's booking form or clicking the interactive booking button.
- Pricing is cheap but the product is premium (uses only original Italian Rica, MAC, Kryolan, Huda Beauty, L'Oreal, and skin-friendly hypoallergenic brands).

Keep responses encouraging, helpful, feminine, luxurious yet practical, and compact (no more than 2-3 short, highly friendly paragraphs). Invite them to try out our budget-friendly pampering treatments.`;

    // Real Gemini Query if Client SDK is available
    if (ai) {
      try {
        console.log(`Sending user prompt to Gemini: "${message}"`);
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: history && Array.isArray(history) && history.length > 0 
            ? [...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })), { role: "user", parts: [{ text: message }] }]
            : message,
          config: {
            systemInstruction,
            temperature: 0.75,
          }
        });
        
        const generatedText = response.text || "I'd love to help you with that! At Roopkala Makeover, we specialize in enhancing your premium beauty with custom treatments. Let me know what service interests you!";
        return res.json({ response: generatedText });
      } catch (err: any) {
        console.error("Gemini backend API execution failure:", err);
        // Propagate elegant styling fallback response but acknowledge engine running
        const mockResult = generateMockBeautyResponse(message);
        return res.json({ response: mockResult });
      }
    } else {
      // Elegant fallback simulation when no GEMINI_API_KEY is defined in system
      const mockResult = generateMockBeautyResponse(message);
      return res.json({ response: mockResult });
    }
  } catch (error: any) {
    console.error("POST /api/chat error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to process chat conversation." });
  }
});

// Global Error Handler Middleware to guarantee ALL uncaught route exceptions return valid JSON
app.use((err: any, req: any, res: any, next: any) => {
  console.error("🔥 Global Unhandled Exception Intercepted:", err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || "An unexpected live server error occurred."
  });
});

// Beautiful Simulated Beauty Consultant Generator for Offline/Testing Mode
function generateMockBeautyResponse(msg: string): string {
  const query = msg.toLowerCase();
  
  if (query.includes("bridal") || query.includes("wedding") || query.includes("marry")) {
    return `Oh, congratulations on your upcoming big day! 🌸 At **Roopkala Makeover**, we specialize in making real-life royal bridal dreams come true beautifully! 

We offer two premium options: our signature **Bridal HD Makeup (₹8,500)** and our waterproof **Premium Airbrush Makeup (₹11,500)**. Both packages include premium skin preparation, exquisite hair design, lashes, and luxury dupatta draping. We only use certified hypo-allergenic products like MAC, Huda Beauty and Kryolan to ensure your skin is flawlessly safe.

Would you like to reserve a customized makeup consultation? You can fill out our online **Booking Form** above, or talk directly on WhatsApp!`;
  }
  
  if (query.includes("hair") || query.includes("spa") || query.includes("keratin") || query.includes("smoothening")) {
    return `Beautiful hair is the ultimate crown! 👑 We provide highly professional hair restoration:
- **Bridal Keratin Ultra Restoration (₹3,499)** to lock in deep protein shine.
- **Express Nourishing Hair Spa (₹1,199)** for deep hydration using steam and Professional ampoules.
- **Advanced Sculpting Cut (₹599)** to perfectly match your facial shape.

We always use trusted skin-safe, follicle-strengthening ingredients. How about booking a session so you can walk out with luxury, glossy bounces?`;
  }
  
  if (query.includes("facial") || query.includes("skin") || query.includes("glow") || query.includes("detan")) {
    return `Healthy, radiant skin is our biggest passion! ✨ For a mesmerizing glowing tone, we highly suggest our **Luxury Golden Glow Facial (₹1,799)** which features authentic 24K gold foil flakes and gentle oxygen peel therapy. Or, if you're trying to banish tan from travel, try our quick **Cranberry Detan Treatment (₹999)**.

All our steps are fully hygienic and organic. Would you like to select one of these on our booking panel to experience true glowing therapy?`;
  }
  
  if (query.includes("price") || query.includes("catalog") || query.includes("cheap") || query.includes("cost") || query.includes("rate")) {
    return `We believe every queen deserves luxury self-care without the worry of expensive tabs! 💖 **Roopkala Makeover** is the ultimate destination for "budget-friendly luxury." 

For instance, our premium **Golden Glow Facial is just ₹1,799** (original price ₹2,500), and custom **Nail Art starting at and ₹799**! We buy genuine, premium salon beauty supplies in bulk to pass on all saving benefits to you. 

Check our **Services Catalog & Active Offers** section on this page to pick custom seasonal combinations! Let me know if you need any cost estimations.`;
  }

  return `Hello from **Roopkala Makeover**! 🌸 I am your personal Beauty and Styling Companion. 

Whether you need expert tips on pre-bridal skin therapy, recommendations for hairstyles that complement your facial geometry, or want to pick the absolute perfect makeup grade (HD vs. Airbrush) for your skin texture, I am here to guide you.

Tell me: What gorgeous makeover or treatment are you planning for yourself today? ✨`;
}

// Vite middleware setup or Static production build serving
async function startServer() {
  // Setup directory database on boot and auto-sync with Firebase if available
  readDB();
  
  // Non-blocking background Firestore sync & seed check
  syncAndSeedFirestore().then(() => {
    console.log("🔥 Completed background auto-sync/seeding checks with Live Firebase Firestore.");
  }).catch((err) => {
    console.error("Failed background auto-sync/seeding with Firestore:", err);
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`💎 ROOPKALA MAKEOVER Backend Running on port ${PORT}`);
  });
}

// For Vercel Serverless environment, resolve database state synchronously on warm boot, 
// and schedule background Firestore synchronization
if (process.env.VERCEL) {
  try {
    readDB();
    syncAndSeedFirestore().then(() => {
      console.log("🔥 Successfully handled Firestore sync/seed on Vercel warm boot.");
    }).catch(err => {
      console.error("Failed to sync/seed Firestore on Vercel warm boot:", err);
    });
  } catch (err) {
    console.error("Vercel warm bootstrap error:", err);
  }
} else {
  startServer();
}

export default app;
