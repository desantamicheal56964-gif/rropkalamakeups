export interface Booking {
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

export interface Testimonial {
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

export interface Service {
  id: string;
  name: string;
  category: "makeup" | "hair" | "skin" | "nail" | "spa" | "waxing";
  price: number;
  originalPrice?: number;
  description: string;
  duration?: string;
}

export interface Offer {
  id: string;
  title: string;
  discount: string;
  code?: string;
  expiry: string;
  description: string;
}

export interface ContactQuery {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
  replied?: boolean;
}

export interface GalleryItem {
  id: string;
  category: string;
  title: string;
  url: string;
  afterUrl?: string;
}
