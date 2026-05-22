import React, { useState, useEffect } from "react";
import { 
  Sparkles, Calendar, Heart, Clock, CheckCircle, MessageSquare, Phone, MapPin, 
  Trash2, Plus, Edit3, Eye, ShieldCheck, Sun, Moon, ArrowRight, Star, 
  Send, User, Scissors, Sparkle, Tag, Info, AlertCircle, RefreshCw, X, Lock, Check, Database
} from "lucide-react";
import BeautyChatbot from "./components/BeautyChatbot";
import AdminBookingsChart from "./components/AdminBookingsChart";
import { Service, Testimonial, Booking, Offer, ContactQuery, GalleryItem } from "./types";

export default function App() {
  // Theme and UI States
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem("roopkala_admin_token"));
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Core Data States
  const [services, setServices] = useState<Service[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [contacts, setContacts] = useState<ContactQuery[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  
  // Interactive UI Filters & Sliders
  const [serviceCategory, setServiceCategory] = useState<string>("all");
  const [galleryCategory, setGalleryCategory] = useState<string>("all");
  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState<number>(0);
  const [beforeAfterSliderPos, setBeforeAfterSliderPos] = useState<number>(50);
  const [lightboxImg, setLightboxImg] = useState<GalleryItem | null>(null);

  // Forms Booking State
  const [bookName, setBookName] = useState("");
  const [bookPhone, setBookPhone] = useState("");
  const [bookEmail, setBookEmail] = useState("");
  const [bookService, setBookService] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [bookNotes, setBookNotes] = useState("");
  const [bookingResponse, setBookingResponse] = useState<Booking | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);

  // Customer Portal States
  const [customerUser, setCustomerUser] = useState<{ email: string; name: string } | null>(() => {
    const saved = localStorage.getItem("roopkala_customer_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAuthError, setCustomerAuthError] = useState("");

  // Auto pre-fill booking details from logged-in customer profile
  useEffect(() => {
    if (customerUser) {
      setBookName(customerUser.name || "");
      setBookEmail(customerUser.email || "");
    } else {
      setBookName("");
      setBookEmail("");
    }
  }, [customerUser]);

  // New Testimonial submission state (Interactive guest review)
  const [newReviewName, setNewReviewName] = useState("");
  const [newReviewRating, setNewReviewRating] = useState<number>(5);
  const [newReviewText, setNewReviewText] = useState("");
  const [newReviewService, setNewReviewService] = useState("");
  const [newReviewPhoto, setNewReviewPhoto] = useState("");
  const [submitFeedbackMsg, setSubmitFeedbackMsg] = useState("");

  // Contact Inquiry state
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactSubject, setContactSubject] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSuccess, setContactSuccess] = useState(false);

  // Admin Crud management forms states
  const [newServName, setNewServName] = useState("");
  const [newServCategory, setNewServCategory] = useState<"makeup" | "hair" | "skin" | "nail" | "spa" | "waxing">("makeup");
  const [newServPrice, setNewServPrice] = useState<number>(0);
  const [newServOrig, setNewServOrig] = useState<number>(0);
  const [newServDesc, setNewServDesc] = useState("");
  const [newServDuration, setNewServDuration] = useState("60 mins");

  // Fetch initial system data
  useEffect(() => {
    fetchServices();
    fetchTestimonials();
    fetchOffers();
    fetchGallery();
    if (adminToken) {
      fetchBookings();
      fetchContacts();
    }
  }, [adminToken]);

  const fetchServices = async () => {
    try {
      const r = await fetch("/api/services");
      const data = await r.json();
      setServices(data);
    } catch (e) { console.error("Error services", e); }
  };

  const fetchTestimonials = async () => {
    try {
      const r = await fetch("/api/testimonials");
      const data = await r.json();
      setTestimonials(data);
    } catch (e) { console.error("Error testimonials", e); }
  };

  const fetchOffers = async () => {
    try {
      const r = await fetch("/api/offers");
      const data = await r.json();
      setOffers(data);
    } catch (e) { console.error("Error offers", e); }
  };

  const fetchGallery = async () => {
    try {
      const r = await fetch("/api/gallery");
      const data = await r.json();
      setGallery(data);
    } catch (e) { console.error("Error gallery", e); }
  };

  const fetchBookings = async () => {
    try {
      const r = await fetch("/api/bookings");
      const data = await r.json();
      setBookings(data);
    } catch (e) { console.error("Error bookings", e); }
  };

  const fetchContacts = async () => {
    try {
      const r = await fetch("/api/contacts");
      const data = await r.json();
      setContacts(data);
    } catch (e) { console.error("Error contacts", e); }
  };

  // Login admin Handler
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    try {
      const r = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      
      const responseText = await r.text();
      let data: any;
      
      try {
        data = JSON.parse(responseText);
      } catch (jsonErr) {
        console.error("Received an invalid response format from the server. Status code:", r.status);
        console.error("Response content preview:", responseText.slice(0, 500));
        
        // Check for specific common server/deployment error conditions
        if (responseText.includes("<!DOCTYPE html>") || responseText.includes("<html>")) {
          setLoginError(`Invalid server response format. The server returned an HTML error page (HTTP ${r.status}). This often happens if the API route was not found or the deployment configuration is routing requests back to the frontend bundle.`);
        } else {
          setLoginError(`Invalid server response format (JSON expected, but received unresolved text). Status Code: ${r.status}`);
        }
        return;
      }

      if (data && data.success) {
        localStorage.setItem("roopkala_admin_token", data.token);
        setAdminToken(data.token);
        setShowLoginModal(false);
        setIsAdminMode(true);
        setLoginUsername("");
        setLoginPassword("");
        fetchBookings();
        fetchContacts();
      } else {
        setLoginError(data?.error || "Login failed. Incorrect credentials.");
      }
    } catch (err: any) {
      console.error("Network or fetch communication failure details:", err);
      setLoginError(`Network request failed: ${err.message || "Unable to establish connection with the server."}`);
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("roopkala_admin_token");
    setAdminToken(null);
    setIsAdminMode(false);
  };

  // Customer Auth Handlers
  const handleCustomerEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerAuthError("");
    if (!customerEmail) {
      setCustomerAuthError("Please provide a valid email address.");
      return;
    }
    if (!customerEmail.includes("@") || !customerEmail.includes(".")) {
      setCustomerAuthError("Please enter a valid email address.");
      return;
    }
    try {
      // Save mail list locally so shop staff have access
      const mailsStr = localStorage.getItem("roopkala_collected_emails") || "[]";
      const mails = JSON.parse(mailsStr) as string[];
      if (!mails.includes(customerEmail.toLowerCase())) {
        mails.push(customerEmail.toLowerCase());
        localStorage.setItem("roopkala_collected_emails", JSON.stringify(mails));
      }

      const generatedProfile = {
        name: customerEmail.split("@")[0],
        email: customerEmail.toLowerCase()
      };
      localStorage.setItem("roopkala_customer_user", JSON.stringify(generatedProfile));
      setCustomerUser(generatedProfile);

      setCustomerEmail("");
    } catch (err) {
      setCustomerAuthError("Error persisting your verification email.");
    }
  };

  const handleCustomerLogout = () => {
    localStorage.removeItem("roopkala_customer_user");
    setCustomerUser(null);
  };

  // Appointment creation
  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookName || !bookPhone || !bookService || !bookDate || !bookTime) {
      alert("Please populate all necessary fields to book.");
      return;
    }
    setBookingLoading(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bookName,
          phone: bookPhone,
          email: bookEmail,
          service: bookService,
          date: bookDate,
          time: bookTime,
          notes: bookNotes
        })
      });
      
      const responseText = await response.text();
      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch (jsonErr) {
        console.error("Non-JSON Server response on booking creation:", responseText);
        alert(`Server returned an invalid response format (HTTP ${response.status}). If the service is newly deployed or busy, please wait 5-10 seconds and try clicking 'Secure My Appointment' again!`);
        return;
      }

      if (data && data.success) {
        setBookingResponse(data.booking);
        // Reset inputs
        setBookName("");
        setBookPhone("");
        setBookEmail("");
        setBookService("");
        setBookDate("");
        setBookTime("");
        setBookNotes("");
        if (adminToken) fetchBookings();
      } else {
        alert(data?.error || "We could not secure your booking reservation slot. Please try another hour.");
      }
    } catch (err: any) {
      console.error(err);
      alert(`Network connection error: ${err.message || "Failed to contact the backend server."}`);
    } finally {
      setBookingLoading(false);
    }
  };

  // Customer experience review submission
  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewName || !newReviewText || !newReviewService) {
      setSubmitFeedbackMsg("🌟 Kindly specify your Name, Service, and Review text.");
      return;
    }
    try {
      const r = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newReviewName,
          rating: newReviewRating,
          review: newReviewText,
          service: newReviewService,
          photoUrl: newReviewPhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200"
        })
      });
      
      const responseText = await r.text();
      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch (jsonErr) {
        console.error("Non-JSON response on testimonial:", responseText);
        setSubmitFeedbackMsg("⚠️ Invalid response from server. Try again in 10-15 seconds.");
        return;
      }

      if (data && data.success) {
        setSubmitFeedbackMsg("💘 Thank you! Your beautiful makeover experience is live.");
        setNewReviewName("");
        setNewReviewText("");
        setNewReviewService("");
        setNewReviewPhoto("");
        fetchTestimonials();
      } else {
        setSubmitFeedbackMsg(data?.error || "Unable to post your testimonial. Please retry.");
      }
    } catch (err) {
      setSubmitFeedbackMsg("Failed to sync review, try again later.");
    }
  };

  // Inquiry message
  const handleSendContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactPhone || !contactMessage) {
      alert("Please fill name, phone and message.");
      return;
    }
    try {
      const r = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          subject: contactSubject || "General luxury styling session info request",
          message: contactMessage
        })
      });
      
      const responseText = await r.text();
      let d: any;
      try {
        d = JSON.parse(responseText);
      } catch (jsonErr) {
        console.error("Non-JSON response on contact submission:", responseText);
        alert(`Server returned an invalid response format (HTTP ${r.status}). Please wait a moment and try sending your request again!`);
        return;
      }

      if (d && d.success) {
        setContactSuccess(true);
        setContactName("");
        setContactEmail("");
        setContactPhone("");
        setContactSubject("");
        setContactMessage("");
        setTimeout(() => setContactSuccess(false), 8000);
        if (adminToken) fetchContacts();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ADMIN CRUDS OPERATIONS
  const handleAddServiceAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServName || !newServPrice) {
      alert("Provide service title and luxury pricing.");
      return;
    }
    try {
      const r = await fetch("/api/services", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          name: newServName,
          category: newServCategory,
          price: newServPrice,
          originalPrice: newServOrig || undefined,
          description: newServDesc,
          duration: newServDuration
        })
      });
      const d = await r.json();
      if (d.success) {
        setNewServName("");
        setNewServPrice(0);
        setNewServOrig(0);
        setNewServDesc("");
        setNewServDuration("60 mins");
        fetchServices();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteService = async (id: string) => {
    if (!confirm("Are you sure you want to remove this signature beauty service?")) return;
    try {
      await fetch(`/api/services/${id}`, { method: "DELETE" });
      fetchServices();
    } catch (err) { console.error(err); }
  };

  const handleUpdateBookingStatus = async (id: string, newStatus: string) => {
    try {
      const r = await fetch(`/api/bookings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (r.ok) fetchBookings();
    } catch (err) { console.error(err); }
  };

  const handleDeleteBooking = async (id: string) => {
    if (!confirm("Delete appointment record permanently?")) return;
    try {
      await fetch(`/api/bookings/${id}`, { method: "DELETE" });
      fetchBookings();
    } catch (err) { console.error(err); }
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!confirm("Delete customer experience review?")) return;
    try {
      await fetch(`/api/testimonials/${id}`, { method: "DELETE" });
      fetchTestimonials();
    } catch (err) { console.error(err); }
  };

  const handleToggleModerationTestimonial = async (id: string, currentStatus: boolean) => {
    try {
      await fetch(`/api/testimonials/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moderated: !currentStatus })
      });
      fetchTestimonials();
    } catch (err) { console.error(err); }
  };

  const handleAddLiveOffer = async (title: string, discount: string, code: string, desc: string) => {
    try {
      await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, discount, code, description: desc, expiry: "2026-10-31" })
      });
      fetchOffers();
    } catch (err) { console.error(err); }
  };

  const handleDeleteOffer = async (id: string) => {
    try {
      await fetch(`/api/offers/${id}`, { method: "DELETE" });
      fetchOffers();
    } catch (err) { console.error(err); }
  };

  // Helper quick booking copy
  const handleQuickBookTrigger = (serviceName: string) => {
    setBookService(serviceName);
    const element = document.getElementById("booking-system");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Filter systems
  const filteredServices = serviceCategory === "all" 
    ? services 
    : services.filter(s => s.category === serviceCategory);

  const filteredGallery = galleryCategory === "all"
    ? gallery
    : gallery.filter(g => g.category === galleryCategory);

  // Stats Counters data
  const statsCounters = [
    { label: "Happy Clients Served", value: "14,800+", id: "c-happy" },
    { label: "Expert Star Stylists", value: "12+", id: "c-stylist" },
    { label: "Bridal Makeovers Completed", value: "1,250+", id: "c-bridal" },
    { label: "Premium Brands Utilized", value: "100%", id: "c-brands" }
  ];

  return (
    <div className={`min-h-screen font-sans transition-colors duration-500 selection:bg-luxe-blush selection:text-neutral-900 ${
      darkMode ? "bg-luxe-dark-gradient text-stone-100" : "bg-luxe-gradient text-stone-800"
    }`}>
      
      {/* Decorative sparkle float elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[15%] left-[5%] animate-float-slow opacity-15">
          <div className="w-[120px] h-[30px] bg-luxe-rose rounded-full filter blur-[15px] transform rotate-12" />
        </div>
        <div className="absolute top-[40%] right-[8%] animate-float-medium opacity-20">
          <div className="w-[180px] h-[40px] bg-luxe-blush rounded-full filter blur-[20px] transform -rotate-12" />
        </div>
        <div className="absolute top-[75%] left-[10%] animate-float-slow opacity-10">
          <div className="w-[150px] h-[40px] bg-yellow-200/50 rounded-full filter blur-[22px] transform rotate-45" />
        </div>
        {/* Floating luxury sparkles */}
        <div className="absolute top-24 right-1/4 animate-sparkle">
          <Sparkle className="w-5 h-5 text-luxe-rose/80 stroke-1" />
        </div>
        <div className="absolute top-[600px] left-12 animate-sparkle" style={{ animationDelay: "1s" }}>
          <Sparkle className="w-6 h-6 text-luxe-gold/70 stroke-[1.5]" />
        </div>
        <div className="absolute top-[1500px] right-20 animate-sparkle" style={{ animationDelay: "0.5s" }}>
          <Sparkle className="w-4 h-4 text-luxe-rose stroke-2" />
        </div>
      </div>

      {/* Top Header Luxury Alert Banner */}
      <div className="w-full bg-neutral-900 text-stone-200 px-4 py-2.5 text-xs tracking-[0.18em] text-center uppercase flex justify-center items-center gap-2 font-mono" id="premium-banner-scroller">
        <Sparkles className="w-3.5 h-3.5 text-luxe-gold animate-pulse text-yellow-400" />
        <span>Luxurious Bridal Bookings Open For Season 2026 • Grab 25% Off Vouchers</span>
        <Sparkles className="w-3.5 h-3.5 text-luxe-gold animate-pulse text-yellow-400" />
      </div>

      {/* Main Luxury Navigation Bar */}
      <header className={`sticky top-0 z-40 transition-all duration-300 border-b ${
        darkMode ? "bg-neutral-950/90 border-stone-800" : "bg-white/85 border-[#E5DCD3]"
      } backdrop-blur-md`} id="main-navigation-bar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex justify-between items-center">
          
          {/* Logo & Branding */}
          <a href="#" className="flex items-center gap-3 group">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform group-hover:rotate-12 ${
              darkMode ? "bg-neutral-800 border border-luxe-gold" : "bg-neutral-900"
            }`}>
              <Sparkle className="w-5 h-5 text-luxe-blush text-pink-200 animate-spin-slow" />
            </div>
            <div>
              <span className="font-display font-medium text-lg tracking-[0.25em] uppercase block">
                ROOPKALA
              </span>
              <span className="text-[9px] font-mono tracking-[0.4em] uppercase opacity-75 text-luxe-rose block -mt-1">
                MAKEOVER
              </span>
            </div>
          </a>

          {/* Navigation Links */}
          <nav className="hidden md:flex gap-8 text-[11px] uppercase tracking-[0.2em] font-semibold text-black dark:text-black mt-1">
            <a href="#about" className="hover:text-luxe-rose transition-colors py-1 relative group">
              About
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-luxe-rose transition-all group-hover:w-full"></span>
            </a>
            <a href="#services" className="hover:text-luxe-rose transition-colors py-1 relative group">
              Services
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-luxe-rose transition-all group-hover:w-full"></span>
            </a>
            <a href="#quality" className="hover:text-luxe-rose transition-colors py-1 relative group">
              Our Products
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-luxe-rose transition-all group-hover:w-full"></span>
            </a>
            <a href="#gallery" className="hover:text-luxe-rose transition-colors py-1 relative group">
              Portfolio
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-luxe-rose transition-all group-hover:w-full"></span>
            </a>
            <a href="#testimonials" className="hover:text-luxe-rose transition-colors py-1 relative group">
              Reviews
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-luxe-rose transition-all group-hover:w-full"></span>
            </a>
            <a href="#offers" className="hover:text-luxe-rose transition-colors py-1 relative group">
              Offers
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-luxe-rose transition-all group-hover:w-full"></span>
            </a>
            <a href="#booking-system" className="hover:text-[#B76E79] text-[#B76E79] transition-colors py-1 relative group font-bold">
              ✦ Appointments
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#B76E79] transition-all group-hover:w-full"></span>
            </a>
          </nav>

          {/* Action buttons + Controls */}
          <div className="flex items-center gap-3">
            {/* Customer greeting / authentication sign-in button in top header */}
            {customerUser ? (
              <div className="flex items-center gap-2 border-r border-[#E5DCD3] pr-2">
                <span className="text-[10px] font-bold text-[#B76E79] font-mono whitespace-nowrap bg-[#B76E79]/10 px-2.5 py-1 rounded-full">
                  👤 {customerUser.name || customerUser.email.split("@")[0]}
                </span>
                <button
                  onClick={handleCustomerLogout}
                  className="bg-neutral-100 dark:bg-stone-850 hover:bg-neutral-200 text-[8px] uppercase tracking-widest font-bold px-2 py-1.5 rounded transition-all text-neutral-800 dark:text-stone-200 cursor-pointer"
                  title="Sign out of Customer Area"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <a
                href="#booking-system"
                className="hidden sm:inline-flex bg-sky-100 hover:bg-sky-200 dark:bg-stone-900 border border-sky-300/30 text-sky-800 dark:text-sky-200 px-3.5 py-2 rounded-full text-[9px] tracking-widest uppercase font-bold transition-all"
              >
                Connect Email
              </a>
            )}

            {/* Dark & Light Theme buttons */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                darkMode ? "hover:bg-stone-800 text-stone-200" : "hover:bg-stone-100 text-stone-800"
              }`}
              title="Toggle Royal Aesthetic"
              id="theme-toggle-btn"
            >
              {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            {/* Quick booking anchor */}
            <a 
              href="#booking-system" 
              className="hidden lg:inline-flex bg-[#B76E79] text-white hover:bg-rose-700 hover:border-luxe-rose px-5 py-2.5 rounded-full text-[10px] tracking-widest uppercase font-bold transition-all duration-300"
            >
              Book Appointment
            </a>

            {/* Admin toggle visual Indicator */}
            {adminToken ? (
              <div className="flex items-center gap-1.5 pl-2 border-l border-neutral-300 dark:border-stone-800">
                <button
                  onClick={() => setIsAdminMode(!isAdminMode)}
                  className={`text-[9px] uppercase tracking-widest font-mono font-bold px-2.5 py-1.5 rounded-md flex items-center gap-1 transition-all ${
                    isAdminMode ? "bg-[#B76E79] text-white" : "bg-neutral-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                  }`}
                  title="Switch to Admin workspace"
                  id="admin-workspace-toggle"
                >
                  <Lock className="w-3 h-3" />
                  {isAdminMode ? "ADMIN ON" : "DASHBOARD"}
                </button>
                <button 
                  onClick={handleAdminLogout} 
                  className="text-stone-400 hover:text-red-500 p-0.5 font-mono text-[9px]" 
                  title="Logout"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="text-[9px] uppercase hover:text-luxe-rose font-mono tracking-widest font-bold opacity-75 pl-2 py-1"
                id="admin-login-trigger"
              >
                🔐 Staff Access
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Admin Panel Quick Warning banner */}
      {isAdminMode && adminToken && (
        <div className="bg-red-50 dark:bg-amber-950/20 text-red-900 dark:text-amber-100 border-b border-red-100 dark:border-stone-800 px-4 py-2.5 text-xs text-center flex items-center justify-center gap-3">
          <ShieldCheck className="w-4 h-4 text-red-700 dark:text-amber-400" />
          <span>You are viewed in **Admin Management View**. Add signature items, moderate live reviews, and inspect booked clients instantly.</span>
          <button 
            onClick={() => setIsAdminMode(false)}
            className="underline font-bold text-[10px] uppercase tracking-widest ml-4 hover:text-black"
          >
            Switch back to Client Website
          </button>
        </div>
      )}

      {/* ----------------- ADMIN DASHBOARD WORKSPACE ----------------- */}
      {isAdminMode && adminToken && (
        <section className="max-w-7xl mx-auto px-4 py-10 animate-fade-in" id="roopkala-admin-panel">
          <div className="mb-10 text-center border-b border-[#E5DCD3] pb-8">
            <h1 className="font-display text-4xl italic text-rose-800 mb-2">Management Center</h1>
            <p className="text-xs uppercase tracking-widest font-mono text-stone-400 mb-4">Live Roopkala Makeover Salon Controller</p>
            
            <div className="max-w-xl mx-auto bg-stone-50 dark:bg-stone-900 border border-[#E5DCD3] dark:border-stone-800 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-left shadow-sm">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-100 dark:bg-emerald-950/30 rounded-lg text-emerald-600 mt-0.5 shadow-sm">
                  <Database className="w-4 h-4 animate-pulse text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                    Firebase Cloud Live
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  </h4>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 leading-relaxed">
                    All customer entries, bookings, and services are fully secured and synchronized in real-time.
                  </p>
                </div>
              </div>
              <a 
                href="https://console.firebase.google.com/project/gen-lang-client-0118079849/firestore/databases/ai-studio-47cb498e-b097-4afe-be7d-80b6776b001f/data"
                target="_blank" 
                rel="noreferrer"
                className="w-full sm:w-auto bg-stone-900 hover:bg-stone-800 text-stone-100 px-4 py-2 rounded-xl text-[10px] font-mono font-bold uppercase tracking-widest transition-all text-center flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm hover:shadow"
              >
                <span>OPEN FIREBASE DATABASE</span>
                <span className="text-[9px] opacity-70">↗</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {/* Quick Stat Indicators */}
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800">
              <span className="text-[10px] font-mono tracking-wider uppercase opacity-50 block">Registered Bookings</span>
              <span className="text-3xl font-display text-rose-700 block mt-1">{bookings.length} clients</span>
              <div className="text-[10px] text-stone-400 mt-2">Active appointment log database</div>
            </div>
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800">
              <span className="text-[10px] font-mono tracking-wider uppercase opacity-50 block">Pending Approvals</span>
              <span className="text-3xl font-display text-amber-600 block mt-1">
                {bookings.filter(b => b.status === "pending").length} bookings
              </span>
              <div className="text-[10px] text-stone-400 mt-2">Require immediate confirmations</div>
            </div>
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800">
              <span className="text-[10px] font-mono tracking-wider uppercase opacity-50 block">Estimated Revenue</span>
              <span className="text-3xl font-display text-emerald-600 block mt-1">
                ₹{bookings.filter(b => b.status === "confirmed" || b.status === "completed").reduce((sum, current) => {
                  const sPrice = services.find(s => s.name === current.service)?.price || 1500;
                  return sum + sPrice;
                }, 0).toLocaleString()}
              </span>
              <div className="text-[10px] text-stone-400 mt-2">From confirmed/completed treatments</div>
            </div>
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800">
              <span className="text-[10px] font-mono tracking-wider uppercase opacity-50 block">Customer Inquiries</span>
              <span className="text-3xl font-display text-[#B76E79] block mt-1">{contacts.length} mails</span>
              <div className="text-[10px] text-stone-400 mt-2">Mails received from contact panel</div>
            </div>
          </div>

          {/* New Interactive Recharts Booking Trends Visualization */}
          <div className="mb-8" id="admin-analytics-chart-container">
            <AdminBookingsChart bookings={bookings} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Bookings Table Controller (8 Cols) */}
            <div className="lg:col-span-8 space-y-6">
              <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-stone-100 dark:border-stone-800">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-display text-xl text-[#B76E79]">Active Appointment Schedules</h3>
                  <span className="bg-pink-100 dark:bg-pink-950/40 text-pink-700 px-3 py-1 rounded-full text-[9px] font-mono">LIVE DATABASE</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-stone-100 dark:border-stone-800 text-[10px] uppercase font-semibold text-stone-400">
                        <th className="py-3 px-2">Customer Details</th>
                        <th className="py-3 px-2">Assigned Service</th>
                        <th className="py-3 px-2">Schedule Time</th>
                        <th className="py-3 px-2">Status</th>
                        <th className="py-3 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
                      {bookings.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-stone-400">No appointments booked yet.</td>
                        </tr>
                      ) : (
                        bookings.map((b) => (
                          <tr key={b.id} className="hover:bg-neutral-50 dark:hover:bg-stone-850/40">
                            <td className="py-4 px-2">
                              <span className="font-bold text-stone-900 dark:text-stone-100 block">{b.name}</span>
                              <span className="text-[11px] text-stone-500 block">{b.phone}</span>
                              <span className="text-[10px] text-stone-400 block break-all">{b.email}</span>
                            </td>
                            <td className="py-4 px-2 font-medium">
                              {b.service}
                              {b.notes && (
                                <span className="block text-[10px] italic text-rose-600 font-normal">“{b.notes}”</span>
                              )}
                            </td>
                            <td className="py-4 px-2">
                              <span className="font-semibold text-stone-700 dark:text-stone-300 block">{b.date}</span>
                              <span className="text-stone-400">{b.time} hrs</span>
                            </td>
                            <td className="py-4 px-2">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase inline-block ${
                                b.status === "confirmed" ? "bg-green-100 text-green-800" :
                                b.status === "cancelled" ? "bg-red-100 text-red-800" :
                                b.status === "completed" ? "bg-blue-100 text-blue-800" : "bg-yellow-100 text-yellow-800 text-amber-700"
                              }`}>
                                {b.status}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-right">
                              <div className="flex gap-1 justify-end">
                                <button
                                  onClick={() => handleUpdateBookingStatus(b.id, "confirmed")}
                                  className="p-1 text-green-600 hover:bg-green-50 rounded"
                                  title="Confirm Appointment"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleUpdateBookingStatus(b.id, "completed")}
                                  className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                  title="Mark Completed"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleUpdateBookingStatus(b.id, "cancelled")}
                                  className="p-1 text-amber-600 hover:bg-amber-50 rounded"
                                  title="Cancel Appointment"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteBooking(b.id)}
                                  className="p-1 text-red-500 hover:bg-red-50 rounded"
                                  title="Delete Record"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Contacts messages log block */}
              <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-stone-100 dark:border-stone-800">
                <h3 className="font-display text-xl text-[#B76E79] mb-4">Mails & General Inquiries</h3>
                <div className="space-y-3">
                  {contacts.length === 0 ? (
                    <p className="text-xs text-stone-400 italic">No customer inquiries recorded in inbox.</p>
                  ) : (
                    contacts.map((c) => (
                      <div key={c.id} className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800 border dark:border-stone-700 text-xs">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-neutral-800 dark:text-stone-100">{c.name}</span>
                            <span className="text-stone-400 block font-mono text-[10px]">{c.email} | {c.phone}</span>
                          </div>
                          <span className="text-stone-400 text-[10px]">Date: {new Date(c.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="font-bold mt-2 text-stone-700 dark:text-stone-200">Subject: {c.subject}</p>
                        <p className="mt-1 text-stone-600 dark:text-stone-300 italic">“{c.message}”</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Quick Admin tools sidebar (4 Cols) */}
            <div className="lg:col-span-4 space-y-6">
              {/* Add Salon service tool */}
              <div className="p-5 bg-white dark:bg-stone-900 rounded-3xl border border-stone-150 dark:border-stone-800">
                <h3 className="font-sans font-semibold text-sm uppercase tracking-wider text-stone-550 mb-3 text-rose-800">
                  ⚡ Add New Custom Treatment
                </h3>
                <form onSubmit={handleAddServiceAdmin} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Service Title</label>
                    <input
                      type="text"
                      value={newServName}
                      onChange={(e) => setNewServName(e.target.value)}
                      placeholder="e.g. Bridal HD Airbrush Glam"
                      className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Category</label>
                      <select
                        value={newServCategory}
                        onChange={(e: any) => setNewServCategory(e.target.value)}
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800"
                      >
                        <option value="makeup">Makeup</option>
                        <option value="hair">Hair Styling</option>
                        <option value="skin">Skin Care</option>
                        <option value="nail">Nails Art</option>
                        <option value="spa">Spa wellness</option>
                        <option value="waxing">Threading/Wax</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Duration</label>
                      <input
                        type="text"
                        value={newServDuration}
                        onChange={(e) => setNewServDuration(e.target.value)}
                        placeholder="e.g. 90 mins"
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Special price (₹)</label>
                      <input
                        type="number"
                        value={newServPrice || ""}
                        onChange={(e) => setNewServPrice(Number(e.target.value))}
                        placeholder="₹"
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Original price (₹)</label>
                      <input
                        type="number"
                        value={newServOrig || ""}
                        onChange={(e) => setNewServOrig(Number(e.target.value))}
                        placeholder="₹ Optional"
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Outline Description</label>
                    <textarea
                      value={newServDesc}
                      onChange={(e) => setNewServDesc(e.target.value)}
                      placeholder="Ingredients or treatment notes..."
                      rows={2}
                      className="w-full p-2 rounded-lg border dark:border-stone-850 dark:bg-stone-800"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-[#B76E79] hover:bg-rose-700 text-white font-bold py-2 rounded-lg text-xs uppercase tracking-widest transition-all"
                  >
                    Add Service to Live Catalog
                  </button>
                </form>
              </div>

              {/* Reviews Moderation block */}
              <div className="p-5 bg-white dark:bg-stone-900 rounded-3xl border border-stone-150 dark:border-stone-800">
                <h3 className="font-sans font-semibold text-sm uppercase tracking-wider text-stone-550 mb-3 text-rose-800">
                  📢 Moderate Guest Reviews ({testimonials.length})
                </h3>
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  {testimonials.map((t) => (
                    <div key={t.id} className="p-3 bg-neutral-50 dark:bg-stone-850 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-stone-800 dark:text-stone-200">{t.name}</span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleToggleModerationTestimonial(t.id, t.moderated)}
                            className={`p-1 rounded text-[9px] ${t.moderated ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-600"}`}
                            title="Approval toggle"
                          >
                            {t.moderated ? "Approved" : "Moderate"}
                          </button>
                          <button
                            onClick={() => handleDeleteTestimonial(t.id)}
                            className="p-1 text-red-500 hover:bg-neutral-100 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-stone-500 italic">“{t.review}”</p>
                      <span className="text-[10px] text-stone-400 font-bold font-mono">{t.service} • {t.rating} ★</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ----------------- SECT 1: GORGEOUS EDITORIAL HERO MAIN BANNER ----------------- */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:py-24" id="home-hero">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Main Title Left Block (7 Cols) */}
          <div className="lg:col-span-7 space-y-6 lg:pr-6 z-10 animate-fade-in">
            <span className="inline-block bg-neutral-900 text-[#FAF7F2] dark:bg-stone-100 dark:text-neutral-900 border px-3 py-1.5 rounded-full text-[10px] tracking-widest uppercase font-mono font-bold">
              ✨ The Art of Radiance & Affordable Luxury
            </span>

            <h1 className="font-sans text-4xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-tight font-extrabold text-[#0A192F] dark:text-[#0A192F]">
              Enhance Your <br />
              <span className="font-display italic text-[#B76E79] relative inline-block">
                Natural Beauty
                <span className="absolute bottom-1 left-0 w-full h-[5px] bg-[#B76E79]/20 rounded-full" />
              </span> <br />
              With Professional Care.
            </h1>

            <p className="max-w-xl text-[#0A192F] dark:text-[#0A192F] text-sm sm:text-base leading-relaxed">
              Experience a premium makeover perfectly matched to your skin geometry. We combine authentic imported treatments (MAC, Kryolan, Huda, L'Oreal) with budget-friendly prices so you walk out feeling like royalty.
            </p>

            {/* Price badge call to action */}
            <div className="p-4 bg-white/40 dark:bg-amber-900/10 rounded-2xl backdrop-blur-md border border-luxe-rose/30 max-w-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block">Treatments Starting From</span>
                <span className="text-2xl font-display font-semibold text-[#B76E79] block mt-0.5">₹199 - ₹8,500</span>
              </div>
              <div className="h-px sm:h-10 w-full sm:w-px bg-stone-300/60 dark:bg-stone-700" />
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-emerald-400 block font-bold flex items-center gap-1">
                  ● ACTIVE WEEKDAY SPECIAL
                </span>
                <span className="text-xs text-stone-500 block">Flat 20% Discount active today</span>
              </div>
            </div>

            {/* Call to Actions buttons */}
            <div className="flex flex-wrap gap-4 pt-4">
              <a 
                href="#booking-system" 
                className="bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-[#FAF7F2] dark:text-neutral-900 px-8 py-4 rounded-full text-xs font-bold uppercase tracking-widest transition-all shadow-lg hover:scale-[1.02] flex items-center gap-2"
              >
                <Calendar className="w-4 h-4 text-[#B76E79]" />
                Book Your Spot Online
              </a>
              <a 
                href="#services" 
                className="border border-neutral-900 dark:border-stone-700 hover:bg-neutral-900 hover:text-white px-8 py-4 rounded-full text-xs font-bold uppercase tracking-widest transition-all hover:scale-[1.02] flex items-center gap-2"
              >
                Explore Services Menu
                <ArrowRight className="w-4.5 h-4.5" />
              </a>
            </div>
          </div>

          {/* Right Showcase Block: Visual Collage with Promo box (5 Cols) */}
          <div className="lg:col-span-5 relative z-10">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Back ambient card decoration backdrop */}
              <div className="absolute inset-0 bg-gradient-to-r from-pink-300 to-yellow-250 rounded-[40px] transform rotate-3 scale-103 opacity-30 blur-lg filter" />

              {/* Main Premium Salon Image card */}
              <div className="relative rounded-[32px] overflow-hidden shadow-2xl border border-[#E5DCD3]/60 aspect-[4/5] bg-cover bg-center"
                   style={{ backgroundImage: "url('https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=600')" }}>
                
                {/* Visual Image Screen Overlay gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10 flex flex-col justify-end p-6 text-white" />
              </div>

              {/* Overlapping Floating interactive spot card */}
              <div className="absolute -bottom-6 -left-6 bg-white/95 dark:bg-stone-900/95 border border-[#E5DCD3] dark:border-stone-800 p-5 rounded-2xl shadow-xl max-w-[260px] animate-float-medium backdrop-blur-md">
                <div className="flex items-center gap-2 text-[10px] text-amber-600 font-bold tracking-widest uppercase">
                  <Clock className="w-3.5 h-3.5 animate-spin-slow text-yellow-500" />
                  <span>NEXT AVAILABLE SPOT TODAY</span>
                </div>
                <h4 className="font-display font-semibold italic text-lg text-neutral-900 dark:text-white mt-1">4:30 PM Session</h4>
                <p className="text-[11px] text-stone-500 mt-1">Avoid high weekend queues. Instant digital spot booking reserved.</p>
                <button 
                  onClick={() => handleQuickBookTrigger("Luxury Golden Glow Facial")}
                  className="w-full bg-[#B76E79] hover:bg-rose-700 text-white py-1.5 rounded-lg text-[9px] uppercase tracking-widest font-bold mt-2"
                >
                  Claim This Treatment Spot
                </button>
              </div>

              {/* Floating review badge */}
              <div className="absolute -top-4 -right-4 bg-[#B76E79] text-white p-3.5 rounded-full shadow-lg text-center w-24 h-24 flex flex-col justify-center items-center transform rotate-12">
                <span className="font-display text-2xl font-bold block leading-none">4.9★</span>
                <span className="text-[8px] uppercase tracking-widest block mt-1 font-semibold">Tanya & 1.2k+</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- COOPERATIVE STATS BAR PANEL ----------------- */}
      <section className={`py-8 border-y ${darkMode ? "bg-neutral-900/40 border-stone-800" : "bg-white/80 border-[#E5DCD3]"} z-10 relative`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {statsCounters.map((s) => (
              <div key={s.id} className="p-3">
                <span className="font-display text-3xl sm:text-4xl font-bold text-[#B76E79] block">
                  {s.value}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-stone-400 dark:text-stone-300 block mt-1">
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------- SECT 2: ABOUT US ----------------- */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="about">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Block Illustrated collage */}
          <div className="lg:col-span-5 relative">
            <div className="relative grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="rounded-2xl overflow-hidden aspect-[3/4] border border-[#E5DCD3] shadow-md">
                  <img 
                    src="https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&q=80&w=300" 
                    alt="Facial Skincare Treatment" 
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" 
                  />
                </div>
                <div className="bg-luxe-pink/70 dark:bg-stone-800 p-5 rounded-2xl border border-rose-200/50 text-center">
                  <Scissors className="w-6 h-6 text-[#B76E79] mx-auto mb-2 animate-bounce" />
                  <span className="font-display italic text-lg block text-neutral-900 dark:text-stone-100">Hygienic Tools</span>
                  <span className="text-[10px] text-stone-400 block uppercase">100% UV Sterilized</span>
                </div>
              </div>
              <div className="space-y-4 pt-10">
                <div className="bg-amber-50 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-200/40 text-center">
                  <ShieldCheck className="w-6 h-6 text-yellow-600 mx-auto mb-2" />
                  <span className="font-display italic text-lg block text-neutral-900 dark:text-stone-100">Skin Friendly</span>
                  <span className="text-[10px] text-stone-400 block uppercase">Non-Toxic Formula</span>
                </div>
                <div className="rounded-2xl overflow-hidden aspect-[3/4] border border-[#E5DCD3] shadow-md">
                  <img 
                    src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=300" 
                    alt="Nail styling art makeover salon" 
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Block detailed information */}
          <div className="lg:col-span-7 space-y-6">
            <span className="text-xs font-mono uppercase tracking-[0.3em] text-[#B76E79] font-bold block">
              ✦ WHO WE ARE
            </span>
            <h2 className="font-display text-3xl sm:text-5xl leading-tight text-stone-900 dark:text-stone-100" style={{ borderColor: "#ede4e3", color: "#000000" }}>
              Your Trusted, Budget-Friendly <br />
              <span className="font-display italic text-rose-800">Luxurious Beauty Destination</span>
            </h2>

            <div className="space-y-4 text-[#0A192F] dark:text-[#0A192F] text-sm leading-relaxed">
              <p>
                Founded on the belief that premium beauty should never have an intimidating markup tab, **Roopkala Makeover** has grown into an iconic salon. We use only original Italian Rica, MAC cosmetics, Kryolan professional palettes, and L'Oreal premium serums directly in front of your eyes.
              </p>
              <p>
                Our signature stylists hold certifications from national styling academies, ensuring proper custom alignment for bridal events, evening socials, and corrective skincare therapies.
              </p>
            </div>

            {/* Why customer trust us blocks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-luxe-pink dark:bg-stone-800 flex items-center justify-center shrink-0 border border-rose-100">
                  <Check className="w-5 h-5 text-[#B76E79]" />
                </div>
                <div>
                  <h4 className="font-semibold text-black dark:text-black">Experienced Professionals</h4>
                  <p className="text-xs text-stone-500">Expert beauty specialists for specific hair types and skin geometries.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-luxe-pink dark:bg-stone-800 flex items-center justify-center shrink-0 border border-rose-100">
                  <Check className="w-5 h-5 text-[#B76E79]" />
                </div>
                <div>
                  <h4 className="font-semibold text-black dark:text-black">Affordable Luxury Theme</h4>
                  <p className="text-xs text-stone-500">Pristine output at incredibly budget friendly package rates.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-luxe-pink dark:bg-stone-800 flex items-center justify-center shrink-0 border border-rose-100">
                  <Check className="w-5 h-5 text-[#B76E79]" />
                </div>
                <div>
                  <h4 className="font-semibold text-black dark:text-black">Hygienic Clean Space</h4>
                  <p className="text-xs text-stone-500">Sterilized tools, single-use fabrics, and dust-free makeup salons.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-luxe-pink dark:bg-stone-800 flex items-center justify-center shrink-0 border border-rose-100">
                  <Check className="w-5 h-5 text-[#B76E79]" />
                </div>
                <div>
                  <h4 className="font-semibold text-black dark:text-black">Skin Safe Guarantee</h4>
                  <p className="text-xs text-stone-500">Zero skin burning or irritation with certified botanical complexes.</p>
                </div>
              </div>
            </div>

            <div className="pt-4 flex items-center gap-4">
              <div className="h-0.5 w-12 bg-[#B76E79]" />
              <span className="font-display italic text-stone-550 mr-4">“Redefining elegance, one soul at a time.”</span>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- SECT 3: SERVICES MENU BLOCK ----------------- */}
      <section className={`py-16 border-t ${darkMode ? "bg-neutral-900/10 border-stone-800" : "bg-neutral-50/60 border-[#E5DCD3]"}`} id="services">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Menu section Header */}
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="text-xs font-mono uppercase tracking-[0.250em] text-[#B76E79] font-bold block">
              ✦ ROOPKALA SIGNATURE TREATMENTS
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-[#0A192F] dark:text-[#0A192F] font-normal">
              Luxury Parlour Services
            </h2>
            <p className="text-xs sm:text-sm text-stone-550 mt-2">
              Select hair, skin, or makeup targets to see standard prices. Click any quick book link to load them in our booking calendar slot picker below!
            </p>
          </div>

          {/* Service tabs selection filters */}
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {[
              { id: "all", label: "✨ All Services" },
              { id: "makeup", label: "👑 Makup & Bridal" },
              { id: "hair", label: "💇‍♀️ Hair Styling" },
              { id: "skin", label: "🧴 Skin Care" },
              { id: "nail", label: "💅 Nail Parlour" },
              { id: "spa", label: "🌸 Body Spa & Relax" },
              { id: "waxing", label: "🐝 Threading & Waxing" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setServiceCategory(tab.id)}
                className={`px-5 py-2.5 rounded-full text-xs font-bold tracking-widest uppercase transition-all duration-350 cursor-pointer ${
                  serviceCategory === tab.id 
                    ? "bg-[#B76E79] text-white shadow-md scale-102" 
                    : (darkMode 
                        ? "bg-stone-800/80 hover:bg-stone-700 text-stone-300" 
                        : "bg-white hover:bg-stone-100 text-stone-700 border border-neutral-200")
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Services Cards List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="services-cards-grid">
            {filteredServices.map((val) => {
              const hasDiscount = val.originalPrice && val.originalPrice > val.price;
              const discountPercentage = hasDiscount 
                ? Math.round(((val.originalPrice! - val.price) / val.originalPrice!) * 100)
                : 0;
              return (
                <div 
                  key={val.id} 
                  className={`rounded-3xl p-6 transition-all duration-300 hover:shadow-xl group relative border ${
                    darkMode 
                      ? "bg-stone-900/80 border-stone-800 text-stone-100 hover:border-luxe-rose/40" 
                      : "bg-white border-rose-100 text-stone-800 hover:border-[#B76E79]/40"
                  }`}
                >
                  {/* Category label badge */}
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#B76E79] block">
                      {val.category} • {val.duration || "45 mins"}
                    </span>
                    
                    {hasDiscount && (
                      <span className="bg-red-50 dark:bg-pink-950/40 text-red-700 dark:text-pink-300 font-extrabold text-[9px] uppercase tracking-widest px-2.5 py-1 rounded-full border border-red-200">
                        ⚡ SAVE {discountPercentage}%
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-normal text-lg sm:text-xl text-[#0A192F] dark:text-[#0A192F] group-hover:text-[#B76E79] transition-colors">
                    {val.name}
                  </h3>

                  <p className="text-xs text-stone-500 mt-2 line-clamp-3 min-h-[48px]">
                    {val.description || "Indulgent premium therapy carried out with hypo-allergenic luxury imports by top experts."}
                  </p>

                  {/* Pricing footer block inside card */}
                  <div className="mt-5 pt-4 border-t border-dashed border-[#E5DCD3] flex justify-between items-center">
                    <div>
                      <span className="text-[10px] uppercase font-mono tracking-wider text-stone-400 block line-through">
                        {hasDiscount ? `₹${val.originalPrice}` : ""}
                      </span>
                      <span className="text-xl font-display font-medium text-[#B76E79]">
                        ₹{val.price}
                      </span>
                      <span className="text-[9px] uppercase tracking-widest font-mono text-emerald-600 block font-bold">
                        Affordable Luxury
                      </span>
                    </div>

                    <div className="flex gap-2">
                      {isAdminMode && adminToken && (
                        <button
                          onClick={() => handleDeleteService(val.id)}
                          className="p-2 text-stone-400 hover:text-red-500 rounded-full border border-stone-200 dark:border-stone-800 hover:bg-red-50"
                          title="Delete service category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleQuickBookTrigger(val.name)}
                        className="bg-neutral-900 hover:bg-neutral-800 text-[#FAF7F2] dark:bg-stone-850 dark:text-stone-100 group-hover:bg-[#B76E79] px-4 py-2 rounded-full text-[9px] font-bold uppercase tracking-widest transition-all"
                      >
                        Quick Book
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-10 p-5 rounded-2xl bg-luxe-rose/25 dark:bg-stone-850/40 text-center border font-mono border-rose-154/40 text-[11px] max-w-xl mx-auto flex items-center justify-center gap-2">
            <Info className="w-4 h-4 text-[#B76E79] animate-bounce shrink-0" />
            <span>Products used: 100% genuine Huda Beauty, Kryolan, MAC, Skeyndor, and original Italian Rica.</span>
          </div>

        </div>
      </section>

      {/* ----------------- SECT 4: PRODUCT QUALITY PROMISE & BRANDS ----------------- */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="quality">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Information Block */}
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs font-mono uppercase tracking-[0.3em] text-[#B76E79] font-bold block">
              ✦ CLINICAL HYGIENE & SKIN SECURITY
            </span>
            <h2 className="font-display text-4xl leading-tight text-black dark:text-black">
              Skin-Friendly, Bio-Certified, <br />
              <span className="font-display italic text-rose-800">100% Hygienic Cosmetics</span>
            </h2>

            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              We never cut corners with diluted supplies or generic beauty items. In front of your session, you'll see your therapist open sealed packages, use clean sanitized gloves, and prepare sterilized tool structures.
            </p>

            <div className="space-y-4">
              <div className="flex gap-4 p-4 rounded-2xl bg-white/40 dark:bg-stone-900 border border-[#E5DCD3] shadow-sm">
                <ShieldCheck className="w-6 h-6 text-yellow-600 shrink-0" />
                <div>
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-neutral-900 dark:text-white">Eco-friendly Ingredients</h4>
                  <p className="text-xs text-stone-500 mt-1">We rely heavily on organic botanicals, mineral bases, and zero active heavy chemicals.</p>
                </div>
              </div>
              <div className="flex gap-4 p-4 rounded-2xl bg-white/40 dark:bg-stone-900 border border-[#E5DCD3] shadow-sm">
                <Sparkles className="w-6 h-6 text-rose-500 shrink-0 animate-pulse" />
                <div>
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-neutral-900 dark:text-white">Sealed Makeup Packages</h4>
                  <p className="text-xs text-stone-500 mt-1">Single-use sheets, certified non-comedogenic bases for completely smooth breathing pores.</p>
                </div>
              </div>
            </div>

            {/* Brand logos showcase */}
            <div>
              <span className="text-[10px] uppercase font-semibold font-mono tracking-widest text-[#B76E79] block mb-3">AUTHORIZED PREMIUM PARTNERS UTILIZED:</span>
              <div className="flex flex-wrap gap-3">
                {["MAC Professionals", "L'Oreal Professional", "Huda Beauty Pro", "Rica Wax, Italy", "Kryolan Cinema Makeup"].map((brand, i) => (
                  <span key={i} className={`px-3 py-1.5 rounded-md text-[10px] uppercase tracking-wider font-bold border ${darkMode ? "bg-stone-800/60 border-stone-700 text-stone-300" : "bg-white border-[#E5DCD3] text-stone-705"}`}>
                    {brand}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Graphical Product cards Showcase */}
          <div className="lg:col-span-6 relative">
            <div className="glass-luxe p-8 rounded-3xl relative overflow-hidden dark:bg-stone-900/90 border-l border-rose-[#B76E79]/20 shadow-xl">
              
              <h3 className="font-display text-2xl italic text-[#B76E79] mb-4">Inside Our Makeup Box:</h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/80 dark:bg-stone-850 border dark:border-stone-800">
                  <span className="font-bold">Bridal Foundation Bases</span>
                  <span className="font-mono text-stone-400">MAC Studio Fix / Kryolan HD TV Paint</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/80 dark:bg-stone-850 border dark:border-stone-800">
                  <span className="font-bold">Eyelash Premium Lashes</span>
                  <span className="font-mono text-stone-400">Ardell 3D Mink Strips</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/80 dark:bg-stone-850 border dark:border-stone-800">
                  <span className="font-bold">Hair Spa Restore Serums</span>
                  <span className="font-mono text-stone-400">L'Oreal Professional Absolut Repair</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/80 dark:bg-stone-850 border dark:border-stone-800">
                  <span className="font-bold">Gold Glow Facial Polishes</span>
                  <span className="font-mono text-stone-400">Skeyndor Spain Golden Serum</span>
                </div>
              </div>

              {/* Graphical beautiful brush illustration */}
              <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-pink-100 to-amber-100 dark:from-stone-800 dark:to-stone-900 border border-amber-300/20 text-neutral-800 dark:text-stone-300 flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-lg shadow-sm font-bold text-neutral-900">💄</div>
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-tight text-white dark:text-white">No Post-Treatment Irritation</h4>
                  <p className="text-[11px] text-stone-500 mt-0.5">We maintain zero-allergy chemical thresholds on all reactive skin zones.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- SECT 5: SPECIAL OFFERS, DISCOUNTS & MEMBERSHIP VOUCHERS ----------------- */}
      <section className="py-16 bg-neutral-900 text-stone-200" id="offers">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-luxe-blush font-bold block">
                ✦ SPECIAL PACKAGES & DISCOUNT BAR
              </span>
              <h2 className="font-display text-3xl sm:text-5xl text-white mt-1">
                Seasonal Offers & Memberships
              </h2>
            </div>
            
            <div className="text-xs text-stone-400 max-w-sm">
              Show these online coupons directly at the counter during checkout to claim your customized special discount!
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="offers-grid">
            {offers.map((coupon) => (
              <div 
                key={coupon.id} 
                className="bg-neutral-950 border border-stone-800 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between hover:border-[#B76E79] transition-colors"
              >
                {/* Visual coupon cutout lines on edges */}
                <div className="absolute top-1/2 -left-3 w-6 h-6 rounded-full bg-neutral-900 border border-stone-800" />
                <div className="absolute top-1/2 -right-3 w-6 h-6 rounded-full bg-neutral-900 border border-stone-800" />

                <div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[10px] uppercase font-mono bg-[#B76E79]/20 text-[#FFD2D7] px-2.5 py-1 rounded-full border border-[#B76E79]/35">
                      {coupon.code ? coupon.code : "EXCLUSIVEVOUCHER"}
                    </span>
                    <span className="text-xl font-display font-medium text-[#FFD2D7]">{coupon.discount}</span>
                  </div>

                  <h3 className="font-display font-semibold text-lg text-white mb-2">{coupon.title}</h3>
                  <p className="text-xs text-stone-400 leading-relaxed mb-6">{coupon.description}</p>
                </div>

                <div className="pt-4 border-t border-dashed border-stone-800 flex justify-between items-center">
                  <span className="text-[10px] font-mono text-stone-500 uppercase tracking-widest">Valid Till: {coupon.expiry}</span>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(coupon.code || coupon.title);
                        alert(`Coupon code "${coupon.code}" successfully copied to clipboard! Present this during checkout.`);
                      }}
                      className="text-[9px] uppercase tracking-widest font-bold text-[#FFD2D7] hover:underline"
                    >
                      Copy Voucher Code
                    </button>
                    {isAdminMode && adminToken && (
                      <button
                        onClick={() => handleDeleteOffer(coupon.id)}
                        className="p-1 text-red-500 hover:bg-neutral-900 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Quick interactive test voucher generator for previewer */}
          {isAdminMode && adminToken && (
            <div className="mt-8 p-5 bg-neutral-950 border border-dashed border-stone-800 rounded-2xl">
              <span className="text-[10px] font-mono text-[#D4AF37] block uppercase font-bold tracking-widest">ADMIN SHORTCUT KEYBOARD:</span>
              <p className="text-xs text-stone-400 mt-1">Want to append some fast pre-crafted offers to test client flow?</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button 
                  onClick={() => handleAddLiveOffer("Monsoon Glow Special", "30% OFF", "MONSOON30", "Special moisture equilibrium facial and hair organic steam.")}
                  className="bg-stone-800 hover:bg-stone-700 text-stone-200 text-[10px] px-3 py-1.5 rounded"
                >
                  + Add Monsoon 30% Offer
                </button>
                <button 
                  onClick={() => handleAddLiveOffer("Premium Nail Art Extravaganza", "Buy 1 Get 1 Free", "NAILBOGO", "Book complete 10 finger handpainted lines, get complimentary classic single-tint pedicures.")}
                  className="bg-stone-800 hover:bg-stone-700 text-stone-200 text-[10px] px-3 py-1.5 rounded"
                >
                  + Add Nail BOGO Offer
                </button>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* ----------------- SECT 6: GUEST BOOKING APPOINTMENTS CALENDAR ----------------- */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="booking-system">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Information Block (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs font-mono uppercase tracking-[0.3em] text-[#B76E79] font-bold block">
              ✦ ROOPKALA ONLINE SCHEDULING
            </span>
            <h2 className="font-display text-4xl leading-tight text-[#0A192F] dark:text-[#0A192F]">
              Schedule Your Beauty Session
            </h2>

            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              Skip traditional long queues! Fill out our interactive spot picker. Receive immediate status confirmations, custom estimated treatments timelines, and convenient optional WhatsApp redirection tags.
            </p>

            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                  <Check className="w-5.5 h-5.5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="font-bold text-xs">Offline Guarantee</h4>
                  <p className="text-xs text-stone-500">Wait times guaranteed below 10 mins upon arrival with online booking slips.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-pink-100 dark:bg-pink-950 flex items-center justify-center shrink-0">
                  <Check className="w-5.5 h-5.5 text-[#B76E79]" />
                </div>
                <div>
                  <h4 className="font-bold text-xs">Easy Adjustments</h4>
                  <p className="text-xs text-stone-500">Call/WhatsApp us to postpone or advance slots seamlessly with zero fees.</p>
                </div>
              </div>
            </div>

            {/* Quick Contact hotline badge */}
            <div className="p-5 rounded-2xl bg-luxe-pink/40 dark:bg-stone-900 border border-[#E5DCD3]">
              <span className="text-[10px] font-mono uppercase text-stone-400 block tracking-widest">WhatsApp Direct Hotline</span>
              <a 
                href="https://wa.me/919876543210?text=Hi%220Roopkala%20Makeover!%20I%20want%20to%20know%20about%20special%20bridal%2520event%20pricing%20packages."
                target="_blank" 
                rel="noreferrer"
                className="font-display text-xl sm:text-2xl font-bold text-[#B76E79] hover:underline flex items-center gap-2 mt-1"
              >
                <Phone className="w-6 h-6 text-emerald-500 shrink-0" />
                +91 98765 43210
              </a>
              <span className="block text-[10px] text-stone-400 uppercase mt-2">✨ Open 10:00 AM - 08:30 PM (Daily)</span>
            </div>
                      <div className="glass-luxe p-6 sm:p-8 rounded-3xl dark:bg-stone-900/90 border-l border-rose-[#B76E79]/20 shadow-2xl relative">
              
              {/* Header inside form */}
              <div className="mb-6 flex gap-3 items-center border-b border-rose-100 pb-4">
                <Calendar className="w-6 h-6 text-[#B76E79] shrink-0" />
                <div>
                  <h3 className="font-semibold text-lg">Online Booking Slot Desk</h3>
                  <p className="text-[11px] text-stone-550">100% skin safe cosmetics and personal single-use kits prioritized.</p>
                </div>
              </div>

              {!customerUser ? (
                /* Simplified Email collection process before booking */
                <div className="space-y-5 animate-fade-in">
                  <div className="text-center p-4 bg-rose-50/40 dark:bg-stone-850 rounded-2xl border border-dashed border-rose-200/50">
                    <span className="text-[10px] font-mono text-[#B76E79] font-bold uppercase tracking-widest block">🔒 EMAIL VERIFICATION REQUIRED</span>
                    <h3 className="font-semibold text-base mt-1 text-neutral-900 dark:text-stone-100">
                      Connect Email Before Booking
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-1">
                      Enter your email below so we can securely register your profile, send appointment alerts, and forward live treatment notifications.
                    </p>
                  </div>

                  {customerAuthError && (
                    <div className="p-3 rounded-lg bg-red-50 text-red-800 text-xs flex gap-2 items-center font-mono border border-red-200">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{customerAuthError}</span>
                    </div>
                  )}

                  <form onSubmit={handleCustomerEmailSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Your Email Address *</label>
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="e.g. customer@example.com"
                        className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none text-blue-600 dark:text-blue-400 font-semibold"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-[#B76E79] hover:bg-rose-700 text-white font-bold py-3.5 rounded-xl uppercase tracking-widest text-xs transition-transform duration-200 active:scale-98 cursor-pointer shadow-lg"
                    >
                      Submit Email & Unlock Booking Desk ➔
                    </button>
                  </form>

                  <div className="text-center text-[10px] text-stone-500 pt-2 border-t border-[#E5DCD3]/40 leading-snug">
                    🛡️ By submitting, you agree to receive reservation statuses, digital vouchers, and beauty recommendations via email. Zero spam promise.
                  </div>
                </div>
              ) : (
                /* Authenticated User booking form */
                <div className="space-y-4">
                  {/* Account feedback banner */}
                  <div className="p-3 bg-emerald-50 dark:bg-stone-850 text-emerald-800 dark:text-emerald-200 text-xs rounded-xl flex items-center justify-between border border-emerald-200/50 shadow-sm">
                    <span className="flex items-center gap-1.5 font-medium">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      Slot access unlocked for <strong>{customerUser.name}</strong> ({customerUser.email})
                    </span>
                    <button
                      onClick={handleCustomerLogout}
                      className="text-[10px] uppercase font-bold text-rose-700 hover:underline cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>

                  {bookingResponse ? (
                    /* Glowing Booking Success overlay block response */
                    <div className="p-6 rounded-2xl bg-emerald-50/90 dark:bg-neutral-900 border border-emerald-300 text-center space-y-4 animate-fade-in text-neutral-800 dark:text-stone-200">
                      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-700">
                        <CheckCircle className="w-10 h-10 animate-bounce" />
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-medium text-emerald-900 dark:text-stone-100">Appointment Slot Approved!</h3>
                        <p className="text-xs text-stone-500 mt-1">Hello {bookingResponse.name}, your beauty spot has been registered successfully!</p>
                      </div>

                      <div className="p-4 rounded-xl bg-white dark:bg-stone-850 text-left text-xs divide-y space-y-2 dark:divide-stone-800">
                        <div className="flex justify-between py-1.5">
                          <span className="text-stone-400">Treatment Selected:</span>
                          <span className="font-bold">{bookingResponse.service}</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-stone-400">Selected Date & Time:</span>
                          <span className="font-bold">{bookingResponse.date} at {bookingResponse.time}</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-stone-400">Phone Verification:</span>
                          <span className="font-bold">{bookingResponse.phone}</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-stone-400">Appointment Code:</span>
                          <span className="font-mono font-bold text-rose-700">ROOPKALA-{bookingResponse.id.slice(-6)}</span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2 pt-2">
                        <a
                          href={`https://wa.me/919876543210?text=Hi%20Roopkala!%20I%20have%20successfully%20booked%20my%20appointment%20using%20the%20website%20portal.%20My%20name%20is%20${encodeURIComponent(bookingResponse.name)}%20for%20the%20service%20${encodeURIComponent(bookingResponse.service)}%20on%20${bookingResponse.date}%20at%20${bookingResponse.time}.%20Please%20verify.`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                        >
                          <MessageSquare className="w-4.5 h-4.5" />
                          Verify via WhatsApp Code
                        </a>
                        <button
                          onClick={() => setBookingResponse(null)}
                          className="px-5 py-2.5 bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold uppercase rounded-lg"
                        >
                          Book Another Slot
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Interactive Form fields view */
                    <form onSubmit={handleCreateBooking} className="space-y-4 text-xs sm:text-sm">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Your Full Name *</label>
                          <input
                            type="text"
                            required
                            value={bookName}
                            onChange={(e) => setBookName(e.target.value)}
                            placeholder="e.g. Riddhima Sharma"
                            className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none text-blue-600 dark:text-blue-400 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Phone Contact Number *</label>
                          <input
                            type="tel"
                            required
                            value={bookPhone}
                            onChange={(e) => setBookPhone(e.target.value)}
                            placeholder="e.g. +91 98765 43210"
                            className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none font-bold text-blue-600 dark:text-blue-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Email Address</label>
                          <input
                            type="email"
                            value={bookEmail}
                            onChange={(e) => setBookEmail(e.target.value)}
                            placeholder="e.g. riddhima@gmail.com"
                            className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none text-blue-600 dark:text-blue-400 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Write What Treatment You Want *</label>
                          <input
                            type="text"
                            required
                            value={bookService}
                            onChange={(e) => setBookService(e.target.value)}
                            placeholder="e.g. Bridal Makeover, Skin Glow, Haircut..."
                            className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none font-semibold text-blue-600 dark:text-blue-400 placeholder:text-stone-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Preferred Date *</label>
                          <input
                            type="date"
                            required
                            value={bookDate}
                            onChange={(e) => setBookDate(e.target.value)}
                            className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none text-blue-600 dark:text-blue-400 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Preferred Time Hours *</label>
                          <select
                            required
                            value={bookTime}
                            onChange={(e) => setBookTime(e.target.value)}
                            className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none text-blue-600 dark:text-blue-400 font-semibold"
                          >
                            <option value="">-- Choose Slot Hour --</option>
                            <option value="10:00">10:00 AM (Morning slots)</option>
                            <option value="11:30">11:30 AM</option>
                            <option value="13:00">01:00 PM (Lunch special)</option>
                            <option value="14:30">02:30 PM</option>
                            <option value="16:00">04:00 PM (Sunset glow)</option>
                            <option value="17:30">05:30 PM (Evening high tea)</option>
                            <option value="19:00">07:00 PM (Pre-party slots)</option>
                            <option value="20:00">08:00 PM (Last slot)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-stone-500 mb-1">Special instructions or skin concerns</label>
                        <textarea
                          value={bookNotes}
                          onChange={(e) => setBookNotes(e.target.value)}
                          placeholder="e.g. Skin is oily, please use non-comedogenic foundation. Need specific senior artist."
                          rows={2}
                          className="w-full p-3 rounded-lg border dark:border-stone-850 dark:bg-stone-800 focus:ring-2 focus:ring-[#B76E79] focus:outline-none text-blue-600 dark:text-blue-400 font-semibold"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={bookingLoading}
                        className="w-full bg-[#B76E79] hover:bg-rose-700 text-white font-bold py-3.5 rounded-xl uppercase tracking-widest text-xs transition-transform duration-200 active:scale-98 cursor-pointer shadow-lg disabled:opacity-50"
                      >
                        {bookingLoading ? "Registering Slot..." : "Secure My Appointment Reservation ✨"}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- SECT 7: BEFORE / AFTER TRANSFORMATION COMPARISON SLIDER ----------------- */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-[#E5DCD3]/50">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Explanation content left */}
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs font-mono uppercase tracking-[0.3em] text-[#B76E79] font-bold block">
              ✦ TACTILE BEFORE & AFTER TRANSITIONS
            </span>
            <h2 className="font-display text-4xl leading-tight text-[#0A192F] dark:text-[#0A192F]">
              Transformational Artistry Live
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              We focus on enhancing your structural face symmetries rather than caking artificial weight. Drag the slider on the interactive portrait to see our high-fidelity corrective skin therapy glow results.
            </p>

            <div className="p-4 bg-white/20 dark:bg-stone-900/60 rounded-2xl border border-[#E5DCD3] space-y-2">
              <div className="flex gap-2 items-center">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">HOW TO INTERACT:</span>
              </div>
              <p className="text-[11px] text-stone-500">
                Place your pointer on the center bar line and slide left/right to contrast pre-makeover acne zones with fully finished hydrated airbrush setting results.
              </p>
            </div>
          </div>

          {/* Slider box right */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="w-full max-w-lg aspect-[4/3] rounded-3xl overflow-hidden relative border border-[#E5DCD3] shadow-2xl select-none" id="before-after-slider-widget shadow-lg">
              
              {/* Before image under (Full size) */}
              <img 
                src="https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&q=80&w=700" 
                alt="Roopkala Makeover Before" 
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 bg-black/60 text-white px-3 py-1 text-[10px] font-mono rounded font-bold uppercase tracking-widest">
                Before Makeover
              </div>

              {/* After image over (Clipped width) */}
              <div 
                className="absolute inset-y-0 left-0 right-0 overflow-hidden"
                style={{ clipPath: `polygon(0 0, ${beforeAfterSliderPos}% 0, ${beforeAfterSliderPos}% 100%, 0 100%)` }}
              >
                <img 
                  src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=700" 
                  alt="Roopkala Makeover After" 
                  className="absolute inset-y-0 left-0 w-full h-full object-cover"
                  style={{ width: "100%", height: "100%" }}
                />
                <div className="absolute top-4 right-4 bg-[#B76E79]/90 text-white px-3 py-1 text-[10px] font-mono rounded font-bold uppercase tracking-widest">
                  After Radiant Glow
                </div>
              </div>

              {/* Centered slide controller range bar */}
              <div 
                className="absolute inset-y-0 w-1 bg-white cursor-ew-resize flex items-center justify-center pointer-events-none"
                style={{ left: `${beforeAfterSliderPos}%` }}
              >
                <div className="w-8 h-8 rounded-full bg-white text-[#B76E79] shadow-xl border border-rose-200 flex items-center justify-center text-xs font-bold font-mono">
                  ↔
                </div>
              </div>

              {/* Underlying hidden input range track for perfect touchscreen sliding */}
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={beforeAfterSliderPos} 
                onChange={(e) => setBeforeAfterSliderPos(Number(e.target.value))}
                className="absolute inset-0 opacity-0 cursor-ew-resize w-full h-full z-10"
              />

            </div>
          </div>
        </div>
      </section>

      {/* ----------------- SECT 8: CUSTOMERS TESTIMONIALS & SUBMIT REVIEW ----------------- */}
      <section className={`py-16 border-t ${darkMode ? "bg-neutral-900/10 border-stone-800" : "bg-[#FAF7F2]/80 border-[#E5DCD3]"}`} id="testimonials">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="text-xs font-mono uppercase tracking-[0.250em] text-[#B76E79] font-bold block">
              ✦ HONEST BEAUTY CONFESSIONS
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-[#0A192F] dark:text-[#0A192F]">
              Customer Experiences & Reviews
            </h2>
            <p className="text-xs sm:text-sm text-stone-500">
              Approved reviews from genuine beautiful souls who visited Roopkala Makeover Salon. Submit your own rating review instantly!
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left: Testimonials sliding carousel (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="relative">
                {testimonials.length === 0 ? (
                  <p className="text-xs text-stone-400 italic">No glowing experiences uploaded yet.</p>
                ) : (() => {
                  const isCustomReview = testimonials[activeTestimonialIdx]?.isCustomerSubmitted || testimonials[activeTestimonialIdx]?.id?.startsWith("t_");
                  return (
                    <div className={`glass-luxe p-6 sm:p-10 rounded-3xl dark:bg-stone-900/90 shadow-xl relative animate-fade-in transition-all duration-300 ${
                      isCustomReview 
                        ? "border-2 border-emerald-500 shadow-emerald-100/30 dark:shadow-emerald-950/20" 
                        : "border border-[#E5DCD3] dark:border-stone-800"
                    }`}>
                      
                      {/* Big beautiful vintage quotation symbol mark */}
                      <span className="absolute top-4 right-8 font-display text-8xl text-rose-300/30 font-serif leading-none">“</span>

                      <div className="flex gap-4 items-center">
                        <img 
                          src={testimonials[activeTestimonialIdx]?.photoUrl || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200"} 
                          alt={testimonials[activeTestimonialIdx]?.name} 
                          className="w-16 h-16 rounded-full object-cover border-2 border-[#B76E79]/50"
                        />
                        <div>
                          <h4 className="font-display font-semibold italic text-lg text-emerald-600 dark:text-emerald-400">
                            {testimonials[activeTestimonialIdx]?.name}
                          </h4>
                          <span className="text-[11px] uppercase tracking-widest text-stone-450 block font-mono">
                            Treatment: {testimonials[activeTestimonialIdx]?.service}
                          </span>
                          <div className={`flex text-xs mt-1 ${isCustomReview ? "text-emerald-500" : "text-amber-500"}`}>
                            {Array.from({ length: testimonials[activeTestimonialIdx]?.rating || 5 }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                      </div>

                      <p className="mt-6 italic text-sm sm:text-base leading-relaxed text-stone-700 dark:text-stone-300">
                        “{testimonials[activeTestimonialIdx]?.review}”
                      </p>

                      <span className={`block mt-4 text-[10px] uppercase font-mono tracking-wider ${isCustomReview ? "text-emerald-600 font-bold" : "text-stone-400"}`}>
                        VISITED DATE: {testimonials[activeTestimonialIdx]?.date} {isCustomReview && "• VERIFIED CLIENT EXPERIENCE"}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* Slider dot controllers */}
              <div className="flex justify-center gap-2">
                {testimonials.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveTestimonialIdx(idx)}
                    className={`w-3.5 h-3.5 rounded-full transition-all cursor-pointer ${
                      activeTestimonialIdx === idx 
                        ? "bg-[#B76E79] w-8" 
                        : "bg-stone-300 dark:bg-stone-700 hover:bg-[#B76E79]/60"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Right: Submit Guest Experience Experience (5 Cols) */}
            <div className="lg:col-span-5">
              <div className="p-6 bg-white dark:bg-neutral-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-md">
                
                <h3 className="font-display font-semibold text-xl text-[#B76E79] mb-1">Add Your Experience</h3>
                <p className="text-[11px] text-stone-500 mb-4">Did you enjoy your makeover session? Share your review instantly below.</p>

                {submitFeedbackMsg && (
                  <div className="p-3 mb-4 rounded-xl text-xs bg-pink-100/40 text-pink-900 dark:bg-pink-950/20 dark:text-pink-100 border border-pink-200 animate-pulse">
                    {submitFeedbackMsg}
                  </div>
                )}

                <form onSubmit={handleAddTestimonial} className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Your Name</label>
                      <input
                        type="text"
                        required
                        value={newReviewName}
                        onChange={(e) => setNewReviewName(e.target.value)}
                        placeholder="e.g. Priyakshi Dutta"
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800 text-blue-600 dark:text-blue-400 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Specific Treatment</label>
                      <input
                        type="text"
                        required
                        value={newReviewService}
                        onChange={(e) => setNewReviewService(e.target.value)}
                        placeholder="e.g. Bridal HD Cut & Color"
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800 text-blue-600 dark:text-blue-400 font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Rating Stars</label>
                      <select
                        value={newReviewRating}
                        onChange={(e) => setNewReviewRating(Number(e.target.value))}
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800 font-bold"
                      >
                        <option value="5">⭐⭐⭐⭐⭐ (5 Stars)</option>
                        <option value="4">⭐⭐⭐⭐ (4 Stars)</option>
                        <option value="3">⭐⭐⭐ (3 Stars)</option>
                        <option value="2">⭐⭐ (2 Stars)</option>
                        <option value="1">⭐ (1 Star)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Photo URL (Optional)</label>
                      <input
                        type="url"
                        value={newReviewPhoto}
                        onChange={(e) => setNewReviewPhoto(e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800 text-[10px] text-blue-600 dark:text-blue-400 font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">Describe custom experienced session</label>
                    <textarea
                      required
                      value={newReviewText}
                      onChange={(e) => setNewReviewText(e.target.value)}
                      placeholder="My experience at Roopkala makeover was exceptionally soothing. The staff sterilization and product quality was premium..."
                      rows={3}
                      className="w-full p-2.5 rounded-lg border dark:border-stone-850 dark:bg-stone-800 text-blue-600 dark:text-blue-400 font-semibold"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#B76E79] hover:bg-rose-700 text-white font-bold py-2.5 rounded-lg uppercase tracking-wider text-[11px] transition-all cursor-pointer"
                  >
                    Submit Parlour Review
                  </button>
                </form>

              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ----------------- SECT 9: LUXURY MASONRY GALLERY FILTER ----------------- */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="gallery">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.3em] text-[#B76E79] font-bold block">
              ✦ ROOPKALA MAKEOVER ARTWORK
            </span>
            <h2 className="font-display text-4xl leading-none text-[#0A192F] dark:text-[#0A192F]">
              Luxury Parlour Portfolio
            </h2>
          </div>

          {/* Filters category selection */}
          <div className="flex flex-wrap gap-1.5 text-xs uppercase tracking-wider font-semibold">
            {[
              { id: "all", label: "Show All" },
              { id: "bridal", label: "Bridals" },
              { id: "hair", label: "Hair Works" },
              { id: "nail", label: "Nail Art" },
              { id: "skincare", label: "Care facials" },
              { id: "transformation", label: "Transformations" }
            ].map((gTab) => (
              <button
                key={gTab.id}
                onClick={() => setGalleryCategory(gTab.id)}
                className={`px-4 py-2 rounded-lg text-[10px] uppercase font-bold tracking-widest transition-colors ${
                  galleryCategory === gTab.id 
                    ? "bg-neutral-900 text-white dark:bg-stone-100 dark:text-neutral-900" 
                    : "bg-stone-100 hover:bg-stone-200 dark:bg-stone-800/80 dark:hover:bg-stone-700 text-stone-500"
                }`}
              >
                {gTab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Portfolio catalog Grid layout */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" id="portfolio-photo-grid">
          {filteredGallery.map((img) => (
            <div 
              key={img.id} 
              onClick={() => setLightboxImg(img)}
              className="group cursor-zoom-in relative rounded-2xl overflow-hidden aspect-square border border-[#E5DCD3] bg-neutral-950 shadow hover:shadow-lg transition-transform duration-300 hover:scale-[1.01]"
            >
              <img 
                src={img.url} 
                alt={img.title} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-108"
              />
              
              {/* Overlapping Hover detail layer */}
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 text-white">
                <span className="text-[9px] uppercase tracking-widest font-mono text-pink-200">{img.category}</span>
                <span className="font-display font-medium text-xs sm:text-sm block leading-tight">{img.title}</span>
                <span className="text-[9px] text-stone-400 block mt-1 uppercase flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-[#B76E79]" /> Click to zoom results
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ----------------- SECT 10: WHY CHOOSE US BENTO GRID SECTION ----------------- */}
      <section className={`py-16 border-t ${darkMode ? "bg-neutral-950 border-stone-800" : "bg-neutral-50/80 border-[#E5DCD3]"}`} id="why-choose-us">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-xl mx-auto mb-10 space-y-3">
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#B76E79] block font-bold">
              ✦ CHOSEN BY OVER 14,000+ BEAUTIFUL CLIENTS
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-[#0A192F] dark:text-[#0A192F]">
              Why Roopkala Makeover?
            </h2>
            <p className="text-xs text-stone-500">
              Discover why families and brides across provinces recommend our budget-friendly beauty parlour.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-[#E5DCD3]/50 space-y-3">
              <span className="text-3xl block">💆‍♀️</span>
              <h4 className="font-display font-semibold text-lg text-white dark:text-white">Senior Expert Care</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                Our specialists hold standard beauty credentials and train yearly in luxury skin-tone balance maps.
              </p>
            </div>

            <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-[#E5DCD3]/50 space-y-3">
              <span className="text-3xl block">🏷️</span>
              <h4 className="font-display font-semibold text-lg text-white dark:text-white">Unintimidating Costs</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                Enjoy 100% transparent rates starting at ₹199. Absolutely no sudden salon cross-selling markups.
              </p>
            </div>

            <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-[#E5DCD3]/50 space-y-3">
              <span className="text-3xl block">🧴</span>
              <h4 className="font-display font-semibold text-lg text-white dark:text-white">Branded Certified Serums</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                We only open certified brand cosmetics (MAC, Huda Beauty) right in front of your eyes for maximum skin security.
              </p>
            </div>

            <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-[#E5DCD3]/50 space-y-3">
              <span className="text-3xl block">🧼</span>
              <h4 className="font-display font-semibold text-lg text-white dark:text-white">Antibacterial Standard</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                We maintain active clean rooms, autoclaves for carbon steel tools, and use individual single-use linens.
              </p>
            </div>

            <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-[#E5DCD3]/50 space-y-3">
              <span className="text-3xl block">🌸</span>
              <h4 className="font-display font-semibold text-lg text-white dark:text-white">Bespoke Consultations</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                Every skin geometry is different. We carry custom tone mappings to make sure foundations mesh naturally.
              </p>
            </div>

            <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-[#E5DCD3]/50 space-y-3">
              <span className="text-3xl block">⚡</span>
              <h4 className="font-display font-semibold text-lg text-white dark:text-white">Modern Beauty Assistance</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                Utilize our premium AI consultant built matching real salon rules to get suggestions anytime easily!
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ----------------- SECT 11: FOOTER & CONTACT US GEOPINS ----------------- */}
      <footer className="bg-neutral-950 text-stone-300 border-t border-stone-800" id="contact">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* Left Col Contact info & maps simulated (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="font-display font-medium text-2xl tracking-[0.2em] text-white">ROOPKALA</span>
                <span className="text-[9px] font-mono tracking-[0.3em] uppercase text-pink-400 block mt-0.5">MAKEOVER</span>
              </div>
              <p className="text-xs text-stone-400 max-w-md">
                Visit Roopkala Makeover today and explore custom airbrush glow layouts, premium L'Oreal hair spa restorations and non-toxic Italian wax therapies on a budget.
              </p>

              {/* Geographic Address detail blocks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">PARLOUR ADDRESS:</span>
                  <p className="font-bold flex items-start gap-2 text-stone-200">
                    <MapPin className="w-5 h-5 text-rose-400 shrink-0" />
                    <span>Ground Floor, Golden Chariot Complex, Opp. Heritage Mall, Mumbai - 400001</span>
                  </p>
                </div>
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">BUSINESS HOURS:</span>
                  <div className="space-y-1 text-stone-300">
                    <p className="flex justify-between">
                      <span>Mon - Friday:</span>
                      <span className="font-mono">10:00 AM - 08:30 PM</span>
                    </p>
                    <p className="flex justify-between">
                      <span>Sat & Sunday:</span>
                      <span className="font-mono text-amber-400">09:30 AM - 09:00 PM</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Map Canvas placeholder illustration */}
              <div className="rounded-2xl border border-stone-800 bg-neutral-900 p-3 h-52 relative overflow-hidden flex flex-col justify-end">
                {/* Visual grid behind map style */}
                <div className="absolute inset-0 bg-stone-950 opacity-90 font-mono text-[8px] p-2 text-stone-600 flex flex-col justify-between">
                  <span>LATITUDE: 18.9229° N • LONGITUDE: 72.8339° E</span>
                  <span>MAP ENGINE SIMULATED OVER GOLDEN CHARIOT STATION</span>
                </div>
                
                {/* Decorative map graphics */}
                <div className="absolute inset-x-8 inset-y-10 rounded-full bg-[#B76E79]/15 border border-[#B76E79]/30 flex items-center justify-center animate-pulse">
                  <div className="w-4 h-4 rounded-full bg-red-500 ring-4 ring-red-500/30 flex items-center justify-center text-[8px]">
                    📍
                  </div>
                </div>

                <div className="z-10 p-3 rounded-lg bg-neutral-950/80 border border-stone-850/80 text-center">
                  <p className="font-bold text-xs text-white">Roopkala Makeover Lounge</p>
                  <p className="text-[10px] text-stone-400">Golden Chariot Complex, Mumbai</p>
                </div>
              </div>
            </div>

            {/* Right Quick messaging Contact Form (5 Cols) */}
            <div className="lg:col-span-5 bg-stone-900 rounded-3xl p-6 border border-stone-800">
              <h3 className="font-display font-semibold text-lg text-white mb-2">Send Styling Message</h3>
              <p className="text-[11px] text-stone-400 mb-4">Have special queries or bridal bulk team queries? Send an instant mail query.</p>

              {contactSuccess ? (
                <div className="p-4 bg-emerald-900/20 text-emerald-100 border border-emerald-800 rounded-xl text-xs space-y-2 animate-fade-in">
                  <p className="font-bold">✨ Styled Inquiry Dispatched!</p>
                  <p className="text-stone-300">Thank you. Our senior beauty coordinator will verify your request and call back within 1 hour!</p>
                </div>
              ) : (
                <form onSubmit={handleSendContact} className="space-y-3 text-xs">
                  <div>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Your name *"
                      className="w-full p-2.5 rounded-lg bg-stone-850 border border-stone-800 text-stone-200 placeholder-stone-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Phone contact *"
                      className="w-full p-2.5 rounded-lg bg-stone-850 border border-stone-800 text-stone-200 placeholder-stone-500 font-bold"
                    />
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Email address"
                      className="w-full p-2.5 rounded-lg bg-stone-850 border border-stone-800 text-stone-200 placeholder-stone-500"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Subject parameter (e.g. Wedding Bulk Hairstylings)"
                      className="w-full p-2.5 rounded-lg bg-stone-850 border border-stone-800 text-stone-200 placeholder-stone-500"
                    />
                  </div>
                  <div>
                    <textarea
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us about your event stylings expectation..."
                      rows={3}
                      className="w-full p-2.5 rounded-lg bg-stone-850 border border-stone-800 text-stone-200 placeholder-stone-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#B76E79] hover:bg-rose-700 text-white font-bold py-2.5 rounded-lg uppercase tracking-wider text-[11px] transition-all cursor-pointer"
                  >
                    Send Luxury Proposal Mail
                  </button>
                </form>
              )}
            </div>

          </div>

          <div className="border-t border-stone-850 mt-12 pt-8 text-center text-xs text-stone-500">
            <p>© 2026 Roopkala Makeover Salon. Developed with standard skin friendly bio products (MAC, Kryolan). All rights reserved.</p>
            <p className="mt-1 text-[10px] font-mono">Premium Luxury For All Beautiful Divas.</p>
          </div>
        </div>
      </footer>

      {/* ----------------- COMPONENT LIGHTBOX PORTFOLIO MODAL ----------------- */}
      {lightboxImg && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-md"
          onClick={() => setLightboxImg(null)}
        >
          <div 
            className="relative max-w-2xl w-full bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden p-3 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Image zoom result window */}
            <img 
              src={lightboxImg.url} 
              alt={lightboxImg.title} 
              className="w-full h-auto max-h-[75vh] object-contain rounded-2xl mx-auto"
            />
            <div className="p-4 text-stone-300">
              <span className="text-[10px] font-mono uppercase bg-[#B76E79]/20 text-[#FFF0F2] px-2.5 py-0.5 rounded-full">
                {lightboxImg.category}
              </span>
              <h4 className="font-display text-lg text-white mt-2 font-medium">{lightboxImg.title}</h4>
              <p className="text-xs text-stone-400 mt-1">Authentic Roopkala beauty result session captured on camera inside our Mumbai salon lounge.</p>
            </div>
            <button 
              onClick={() => setLightboxImg(null)}
              className="absolute top-4 right-4 bg-black/60 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs hover:bg-black"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ----------------- COMPONENT STAFF/ADMIN LOGIN MODAL ----------------- */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-stone-900 rounded-3xl max-w-sm w-full p-6 border border-[#E5DCD3] relative animate-fade-in text-neutral-800 dark:text-stone-200">
            
            <div className="text-center mb-6">
              <span className="inline-block bg-[#B76E79]/10 p-2.5 rounded-full mb-2">
                <Lock className="w-6 h-6 text-[#B76E79]" />
              </span>
              <h3 className="font-display text-xl text-neutral-900 dark:text-white">Admin Authentication</h3>
              <p className="text-xs text-stone-450 mt-1">Roopkala staff and beauty coordinators dashboard lockscreen.</p>
            </div>

            {loginError && (
              <div className="p-2.5 mb-4 rounded-lg bg-red-100 text-red-800 text-[11px] font-bold text-center">
                ⚠️ {loginError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4 text-xs font-mono">
              <div>
                <label className="block text-[9px] uppercase tracking-wider text-stone-400 mb-1">Passcode Username</label>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Enter staff username"
                  className="w-full p-2.5 rounded-lg border dark:bg-stone-800 dark:border-stone-850"
                />
              </div>
              <div>
                <label className="block text-[9px] uppercase tracking-wider text-stone-400 mb-1">Passcode Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full p-2.5 rounded-lg border dark:bg-stone-800 dark:border-stone-850"
                />
                <span className="block text-[9px] text-[#B76E79] mt-1 italic font-sans font-semibold">
                  🛡️ Restricted High Security Staff Console. Unauthorized access is forbidden.
                </span>
              </div>

              <div className="flex gap-2 pt-2 text-sans font-semibold">
                <button
                  type="submit"
                  className="flex-1 bg-[#B76E79] hover:bg-rose-700 text-white py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all"
                >
                  Confirm Passcode
                </button>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="px-4 py-2 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 rounded-lg text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>

            <button 
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-900"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ----------------- AI CHATBOT ASSISTANT GURU INTEGRATION ----------------- */}
      <BeautyChatbot darkMode={darkMode} />

      {/* Floating Call-To-Action Booking button showing on bottom-left for clients */}
      <div className="fixed bottom-6 left-6 z-40 hidden md:block" id="booking-floating-trigger">
        <a 
          href="#booking-system"
          className="flex items-center gap-2 px-5 py-3.5 bg-[#B76E79] text-[#FAF7F2] rounded-full shadow-2xl hover:bg-rose-700 transition-all font-bold text-xs uppercase tracking-widest ring-4 ring-white dark:ring-stone-900/60"
        >
          <Calendar className="w-4 h-4 animate-pulse" />
          <span>Book Active Spot</span>
        </a>
      </div>

    </div>
  );
}
