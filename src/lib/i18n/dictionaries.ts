export type Locale = "en" | "ml" | "hi";

export const LOCALE_META: Record<Locale, { code: Locale; label: string; native: string; htmlLang: string }> = {
  en: { code: "en", label: "EN", native: "English", htmlLang: "en-IN" },
  ml: { code: "ml", label: "ML", native: "മലയാളം", htmlLang: "ml-IN" },
  hi: { code: "hi", label: "HI", native: "हिन्दी", htmlLang: "hi-IN" },
};

export interface Dictionary {
  nav: {
    tours: string;
    vehicles: string;
    events: string;
    destinations: string;
    journal: string;
    about: string;
    contact: string;
    search: string;
    wishlist: string;
    planJourney: string;
    callUs: string;
  };
  mobileNav: {
    home: string;
    explore: string;
    plan: string;
    wishlist: string;
    more: string;
  };
  hero: {
    eyebrow: string;
    exploreJourneys: string;
    planEvent: string;
    scroll: string;
    switcherTitle: string;
    pauseAuto: string;
    playAuto: string;
    mapBadge: string;
    mapFallbackBadge: string;
    dragOrbit: string;
    resumeOrbit: string;
    resetView: string;
    fullscreen: string;
    closeFullscreen: string;
    exploreDest: string;
    saveWishlist: string;
    savedWishlist: string;
  };
  bento: {
    eyebrow: string;
    titleStart: string;
    titleAccent: string;
    subtitle: string;
    viewAll: string;
    explorePackages: string;
    saveToWishlist: string;
    saved: string;
    signature: string;
  };
  builder: {
    eyebrow: string;
    titleStart: string;
    titleAccent: string;
    subtitle: string;
    stepLabel: string;
    travellerTitle: string;
    travellerSubtitle: string;
    detailsTitle: string;
    detailsSubtitle: string;
    styleTitle: string;
    styleSubtitle: string;
    interestsTitle: string;
    interestsSubtitle: string;
    resultsTitle: string;
    editPreferences: string;
    discoverCta: string;
    nextStep: string;
    prevStep: string;
    travellerTypes: Record<"solo" | "couple" | "family" | "friends" | "group", string>;
    durations: Record<"1-3" | "4-6" | "7+", string>;
    styles: Record<"budget" | "comfort" | "premium" | "luxury", string>;
    interests: Record<string, string>;
    flexibleDates: string;
    preferredDate: string;
    adults: string;
    children: string;
    pickupLocation: string;
    budgetOptional: string;
    saveJourney: string;
    enquireJourney: string;
    customizeRoute: string;
    shareJourney: string;
    noAccountNotice: string;
  };
  story: {
    eyebrow: string;
    title: string;
    subtitle: string;
    scrollCue: string;
    ctaEyebrow: string;
    ctaTitle: string;
    ctaBody: string;
    startPlanning: string;
  };
  enquiry: {
    title: string;
    subtitle: string;
    tabs: { TOUR: string; VEHICLE: string; EVENT: string };
    name: string;
    phone: string;
    email: string;
    travelDate: string;
    returnDate: string;
    pickupTime: string;
    pickup: string;
    destination: string;
    travellers: string;
    passengers: string;
    vehicle: string;
    tripType: string;
    occasion: string;
    eventLocation: string;
    guests: string;
    budget: string;
    notes: string;
    submit: string;
    sending: string;
    whatsappPreview: string;
    privacyPrefix: string;
    privacyLink: string;
    notBookingNote: string;
    successTitle: string;
    successRef: string;
    successBody: string;
    errors: {
      nameRequired: string;
      phoneInvalid: string;
      emailInvalid: string;
      pickupRequired: string;
      destinationRequired: string;
      dateRequired: string;
      occasionRequired: string;
      generic: string;
    };
  };
  whatsapp: {
    title: string;
    subtitle: string;
    messageLabel: string;
    sendNow: string;
    cancel: string;
    copy: string;
    copied: string;
  };
  search: {
    placeholder: string;
    emptyPrompt: string;
    noResults: string;
    groups: {
      destinations: string;
      packages: string;
      vehicles: string;
      events: string;
    };
    escHint: string;
  };
  wishlist: {
    title: string;
    subtitle: string;
    empty: string;
    tabs: { all: string; package: string; destination: string; vehicle: string; event: string; itinerary: string };
    recentlyViewed: string;
    clearHistory: string;
    remove: string;
    enquireSelected: string;
  };
  compare: {
    title: string;
    trayLabel: string;
    compareNow: string;
    clear: string;
    addCompare: string;
    addedCompare: string;
    maxReached: string;
    features: {
      price: string;
      duration: string;
      destinations: string;
      accommodation: string;
      meals: string;
      transport: string;
      sightseeing: string;
      inclusions: string;
      exclusions: string;
      customization: string;
    };
  };
  common: {
    learnMore: string;
    viewDetails: string;
    requestQuote: string;
    illustrativePrice: string;
    enquireNow: string;
    confirmedOnEnquiry: string;
    close: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: {
    nav: {
      tours: "Tours",
      vehicles: "Vehicles",
      events: "Events",
      destinations: "Destinations",
      journal: "Journal",
      about: "About",
      contact: "Contact",
      search: "Search",
      wishlist: "Wishlist",
      planJourney: "Plan Your Journey",
      callUs: "Call us",
    },
    mobileNav: {
      home: "Home",
      explore: "Explore",
      plan: "Plan",
      wishlist: "Wishlist",
      more: "More",
    },
    hero: {
      eyebrow: "Kerala • Luxury Tours & Bespoke Events",
      exploreJourneys: "Explore Journeys",
      planEvent: "Plan an Event",
      scroll: "Scroll",
      switcherTitle: "Experiences Switcher",
      pauseAuto: "Pause slideshow",
      playAuto: "Resume slideshow",
      mapBadge: "3D Interactive Kerala • 360°",
      mapFallbackBadge: "Kerala Destinations",
      dragOrbit: "Drag to Orbit",
      resumeOrbit: "Resume Orbit",
      resetView: "Reset orientation",
      fullscreen: "Fullscreen map",
      closeFullscreen: "Exit fullscreen",
      exploreDest: "Explore Destination",
      saveWishlist: "Save to Wishlist",
      savedWishlist: "Saved",
    },
    bento: {
      eyebrow: "Our Experiences",
      titleStart: "Curated Experiences",
      titleAccent: "Across Kerala",
      subtitle: "From tranquil backwaters to misty hills, from private transfers to unforgettable celebrations — discover Kerala, your way.",
      viewAll: "Explore All Packages",
      explorePackages: "Explore Packages",
      saveToWishlist: "Save to Wishlist",
      saved: "Saved",
      signature: "Signature Experience",
    },
    builder: {
      eyebrow: "Journey Builder",
      titleStart: "Your journey",
      titleAccent: "begins here.",
      subtitle: "Tell us about your dream holiday and we'll craft a tailored Kerala recommendation from our active routes and fleet.",
      stepLabel: "Step",
      travellerTitle: "Who are you travelling with?",
      travellerSubtitle: "Choose the traveller profile for a better plan.",
      detailsTitle: "When & from where?",
      detailsSubtitle: "Share your preferred dates, group size, and pickup city.",
      styleTitle: "Your travel style & pace",
      styleSubtitle: "Pick the comfort level and budget tier that suits you.",
      interestsTitle: "What would you love to experience?",
      interestsSubtitle: "Select the landscapes and moments you're drawn to.",
      resultsTitle: "Recommended for your Kerala journey",
      editPreferences: "Edit Preferences",
      discoverCta: "Discover My Journey",
      nextStep: "Continue",
      prevStep: "Back",
      travellerTypes: { solo: "Solo", couple: "Couple", family: "Family", friends: "Friends", group: "Group" },
      durations: { "1-3": "1–3 Days", "4-6": "4–6 Days", "7+": "7+ Days" },
      styles: { budget: "Budget", comfort: "Comfort", premium: "Premium", luxury: "Luxury" },
      interests: {
        backwaters: "Backwaters",
        hills: "Hill stations",
        beaches: "Beaches",
        wildlife: "Wildlife",
        culture: "Culture",
        adventure: "Adventure",
        waterfalls: "Waterfalls",
        ayurveda: "Ayurveda",
        houseboats: "Houseboats",
        photography: "Photography",
      },
      flexibleDates: "My dates are flexible",
      preferredDate: "Preferred start date",
      adults: "Adults",
      children: "Children",
      pickupLocation: "Pickup location",
      budgetOptional: "Optional budget range",
      saveJourney: "Save Journey",
      enquireJourney: "Enquire This Plan",
      customizeRoute: "Customize Route",
      shareJourney: "Share",
      noAccountNotice: "No account required. Your plan is saved automatically on this device.",
    },
    story: {
      eyebrow: "Kerala Experiences",
      title: "A Journey Through Kerala",
      subtitle: "Mist-kissed hills, cascading waterfalls, tranquil backwaters, golden cliffs, and timeless heritage — one connected story.",
      scrollCue: "Scroll to explore",
      ctaEyebrow: "Craft Your Own Story",
      ctaTitle: "Plan Your Kerala Experience",
      ctaBody: "Tailor-made tours, private chauffeur transfers, and memorable celebrations planned from Thrissur.",
      startPlanning: "Start Planning",
    },
    enquiry: {
      title: "Send an Enquiry",
      subtitle: "No online payment is taken. Our team confirms availability and shares an official written quotation.",
      tabs: { TOUR: "Tour Package", VEHICLE: "Vehicle Booking", EVENT: "Event Management" },
      name: "Your Name",
      phone: "Phone (WhatsApp)",
      email: "Email (optional)",
      travelDate: "Preferred Date",
      returnDate: "Return Date",
      pickupTime: "Pickup Time",
      pickup: "Pickup Location",
      destination: "Destination",
      travellers: "Travellers",
      passengers: "Passengers",
      vehicle: "Vehicle Preference",
      tripType: "Trip Type",
      occasion: "Occasion / Event Type",
      eventLocation: "Preferred Location / Venue",
      guests: "Expected Guests",
      budget: "Approximate Budget",
      notes: "Additional Requirements",
      submit: "Send Enquiry",
      sending: "Saving enquiry…",
      whatsappPreview: "Review & Chat on WhatsApp",
      privacyPrefix: "By sending, you agree we may contact you regarding this request. Read our",
      privacyLink: "Privacy Policy",
      notBookingNote: "Submitting an enquiry does not lock a booking or vehicle.",
      successTitle: "Enquiry received",
      successRef: "Reference number",
      successBody: "Your enquiry is saved. Our team will contact you shortly to confirm availability and prepare an official quotation.",
      errors: {
        nameRequired: "Please enter your name (at least 2 characters).",
        phoneInvalid: "Enter a valid 10-digit Indian mobile number.",
        emailInvalid: "Please enter a valid email address.",
        pickupRequired: "Please enter a pickup location.",
        destinationRequired: "Please enter a destination.",
        dateRequired: "Please select a travel date.",
        occasionRequired: "Please select an event occasion.",
        generic: "Please review the highlighted fields.",
      },
    },
    whatsapp: {
      title: "Review Your WhatsApp Message",
      subtitle: "You can edit this context-aware message before opening WhatsApp.",
      messageLabel: "Prefilled message",
      sendNow: "Open WhatsApp",
      cancel: "Close",
      copy: "Copy message",
      copied: "Copied",
    },
    search: {
      placeholder: "Search destinations, tour packages, vehicles, or events…",
      emptyPrompt: "Type to explore Kerala destinations, curated packages, fleet vehicles, or event services.",
      noResults: "No matching results found. Try searching Munnar, Houseboat, Traveller, or Wedding.",
      groups: {
        destinations: "Destinations",
        packages: "Tour Packages",
        vehicles: "Fleet Vehicles",
        events: "Event Services",
      },
      escHint: "Press Esc to close · ↑↓ to navigate · Enter to open",
    },
    wishlist: {
      title: "My Wishlist",
      subtitle: "Saved packages, destinations, fleet choices, and celebration concepts.",
      empty: "Nothing saved yet. Tap the heart icon on any experience, package, vehicle, or destination.",
      tabs: { all: "All", package: "Tours", destination: "Places", vehicle: "Vehicles", event: "Events", itinerary: "Itineraries" },
      recentlyViewed: "Recently Viewed",
      clearHistory: "Clear history",
      remove: "Remove",
      enquireSelected: "Enquire About Saved Items",
    },
    compare: {
      title: "Compare Tour Packages",
      trayLabel: "Packages selected for comparison",
      compareNow: "Compare Side by Side",
      clear: "Clear",
      addCompare: "Compare",
      addedCompare: "Comparing",
      maxReached: "You can compare up to 3 packages at once.",
      features: {
        price: "Indicative Price",
        duration: "Duration",
        destinations: "Destinations Covered",
        accommodation: "Accommodation",
        meals: "Meals",
        transport: "Private Transport",
        sightseeing: "Sightseeing Highlights",
        inclusions: "Inclusions",
        exclusions: "Exclusions",
        customization: "Customization",
      },
    },
    common: {
      learnMore: "Explore",
      viewDetails: "View Details",
      requestQuote: "Request a Quote",
      illustrativePrice: "Sample price · not a quotation",
      enquireNow: "Enquire Now",
      confirmedOnEnquiry: "Confirmed on enquiry",
      close: "Close",
    },
  },
  ml: {
    nav: {
      tours: "യാത്രകൾ",
      vehicles: "വാഹനങ്ങൾ",
      events: "ഇവന്റുകൾ",
      destinations: "ലക്ഷ്യസ്ഥാനങ്ങൾ",
      journal: "ജേണൽ",
      about: "ഞങ്ങളെക്കുറിച്ച്",
      contact: "ബന്ധപ്പെടുക",
      search: "തിരയുക",
      wishlist: "വിഷ്‌ലിസ്റ്റ്",
      planJourney: "യാത്ര പ്ലാൻ ചെയ്യൂ",
      callUs: "വിളിക്കുക",
    },
    mobileNav: {
      home: "ഹോം",
      explore: "കാണുക",
      plan: "പ്ലാൻ",
      wishlist: "സേവ്",
      more: "കൂടുതൽ",
    },
    hero: {
      eyebrow: "കേരളം • പ്രീമിയം ടൂറുകൾ & ഇവന്റുകൾ",
      exploreJourneys: "യാത്രകൾ കാണുക",
      planEvent: "ഇവന്റ് പ്ലാൻ ചെയ്യുക",
      scroll: "താഴേക്ക്",
      switcherTitle: "അനുഭവങ്ങൾ തിരഞ്ഞെടുക്കാം",
      pauseAuto: "സ്ലൈഡ് നിർത്തുക",
      playAuto: "സ്ലൈഡ് തുടരുക",
      mapBadge: "3D കേരളം • 360°",
      mapFallbackBadge: "കേരള ലക്ഷ്യസ്ഥാനങ്ങൾ",
      dragOrbit: "തിരിക്കാൻ ഡ്രാഗ് ചെയ്യുക",
      resumeOrbit: "തുടരുക",
      resetView: "പഴയപടിയാക്കുക",
      fullscreen: "വലുതാക്കി കാണുക",
      closeFullscreen: "അടയ്ക്കുക",
      exploreDest: "സ്ഥലം കാണുക",
      saveWishlist: "സേവ് ചെയ്യുക",
      savedWishlist: "സേവ് ചെയ്തു",
    },
    bento: {
      eyebrow: "ഞങ്ങളുടെ സേവനങ്ങൾ",
      titleStart: "കേരളത്തിലുടനീളം",
      titleAccent: "മികച്ച അനുഭവങ്ങൾ",
      subtitle: "കായൽ യാത്രകളും മൂന്നാറിലെ മഞ്ഞുമലകളും സുരക്ഷിതമായ വാഹനങ്ങളും ആഘോഷങ്ങളും — എല്ലാം ഒരു കുടക്കീഴിൽ.",
      viewAll: "എല്ലാ പാക്കേജുകളും",
      explorePackages: "പാക്കേജുകൾ കാണുക",
      saveToWishlist: "വിഷ്‌ലിസ്റ്റിൽ ചേർക്കുക",
      saved: "സേവ് ചെയ്തു",
      signature: "പ്രത്യേക അനുഭവം",
    },
    builder: {
      eyebrow: "യാത്രാ പ്ലാനർ",
      titleStart: "നിങ്ങളുടെ യാത്ര",
      titleAccent: "ഇവിടെ തുടങ്ങുന്നു.",
      subtitle: "നിങ്ങളുടെ താൽപ്പര്യങ്ങൾ പങ്കുവയ്ക്കൂ — അനുയോജ്യമായ കേരള യാത്രാ പ്ലാനുകൾ ഞങ്ങൾ നിർദ്ദേശിക്കാം.",
      stepLabel: "ഘട്ടം",
      travellerTitle: "ആരോടൊപ്പമാണ് യാത്ര?",
      travellerSubtitle: "മികച്ച നിർദ്ദേശങ്ങൾക്കായി തിരഞ്ഞെടുക്കൂ.",
      detailsTitle: "തീയതിയും പുറപ്പെടുന്ന സ്ഥലവും",
      detailsSubtitle: "യാത്രക്കാരുടെ എണ്ണവും പിക്കപ്പ് സ്ഥലവും നൽകൂ.",
      styleTitle: "യാത്രാ രീതിയും ബജറ്റും",
      styleSubtitle: "നിങ്ങൾക്ക് അനുയോജ്യമായ ശൈലി തിരഞ്ഞെടുക്കൂ.",
      interestsTitle: "എന്തെല്ലാം കാണാൻ ആഗ്രഹിക്കുന്നു?",
      interestsSubtitle: "നിങ്ങളുടെ ഇഷ്ടങ്ങൾ തിരഞ്ഞെടുക്കൂ.",
      resultsTitle: "നിങ്ങൾക്കായി തിരഞ്ഞെടുത്ത യാത്രകൾ",
      editPreferences: "മാറ്റങ്ങൾ വരുത്തുക",
      discoverCta: "യാത്ര കണ്ടെത്തുക",
      nextStep: "തുടരുക",
      prevStep: "പിന്നിലേക്ക്",
      travellerTypes: { solo: "സോളോ", couple: "കപ്പിൾ", family: "കുടുംബം", friends: "സുഹൃത്തുക്കൾ", group: "ഗ്രൂപ്പ്" },
      durations: { "1-3": "1–3 ദിവസം", "4-6": "4–6 ദിവസം", "7+": "7+ ദിവസം" },
      styles: { budget: "ബജറ്റ്", comfort: "കംഫർട്ട്", premium: "പ്രീമിയം", luxury: "ലക്ഷ്വറി" },
      interests: {
        backwaters: "കായലുകൾ",
        hills: "ഹിൽ സ്റ്റേഷനുകൾ",
        beaches: "ബീച്ചുകൾ",
        wildlife: "വന്യജീവി",
        culture: "സംസ്കാരം",
        adventure: "സാഹസികത",
        waterfalls: "വെള്ളച്ചാട്ടങ്ങൾ",
        ayurveda: "ആയുർവേദം",
        houseboats: "ഹൗസ്ബോട്ടുകൾ",
        photography: "ഫോട്ടോഗ്രാഫി",
      },
      flexibleDates: "തീയതിയിൽ മാറ്റമാകാം",
      preferredDate: "യാത്രാ തീയതി",
      adults: "മുതിർന്നവർ",
      children: "കുട്ടികൾ",
      pickupLocation: "പിക്കപ്പ് സ്ഥലം",
      budgetOptional: "ഉദ്ദേശിക്കുന്ന ബജറ്റ്",
      saveJourney: "സേവ് ചെയ്യുക",
      enquireJourney: "അന്വേഷണം അയയ്ക്കുക",
      customizeRoute: "റൂട്ട് ക്രമീകരിക്കുക",
      shareJourney: "പങ്കുവയ്ക്കുക",
      noAccountNotice: "ലോഗിൻ ആവശ്യമില്ല. നിങ്ങളുടെ പ്ലാൻ ഇവിടെ സ്വയം സേവ് ചെയ്യപ്പെടും.",
    },
    story: {
      eyebrow: "കേരള അനുഭവങ്ങൾ",
      title: "കേരളത്തിലൂടെ ഒരു യാത്ര",
      subtitle: "മഞ്ഞുമൂടിയ മലനിരകളും വെള്ളച്ചാട്ടങ്ങളും കായലുകളും കടൽത്തീരങ്ങളും പൈതൃകവും ചേരുന്ന ഒരു യാത്ര.",
      scrollCue: "താഴേക്ക് സ്ക്രോൾ ചെയ്യൂ",
      ctaEyebrow: "നിങ്ങളുടെ കഥ നെയ്യാം",
      ctaTitle: "നിങ്ങളുടെ കേരള യാത്ര പ്ലാൻ ചെയ്യൂ",
      ctaBody: "തൃശ്ശൂരിൽ നിന്ന് ടൂർ പാക്കേജുകൾ, വാഹനങ്ങൾ, ഇവന്റ് മാനേജ്‌മെന്റ് — എല്ലാം വിശ്വസ്തതയോടെ.",
      startPlanning: "പ്ലാൻ തുടങ്ങാം",
    },
    enquiry: {
      title: "അന്വേഷണം അയയ്ക്കുക",
      subtitle: "വെബ്സൈറ്റിൽ പേയ്‌മെന്റ് ഇല്ല. ലഭ്യത പരിശോധിച്ച് ഞങ്ങളുടെ ടീം നിങ്ങളെ വിളിക്കും.",
      tabs: { TOUR: "ടൂർ പാക്കേജ്", VEHICLE: "വാഹന ബുക്കിംഗ്", EVENT: "ഇവന്റ് മാനേജ്‌മെന്റ്" },
      name: "പേര്",
      phone: "ഫോൺ (WhatsApp)",
      email: "ഇമെയിൽ (നിർബന്ധമില്ല)",
      travelDate: "തീയതി",
      returnDate: "മടക്ക തീയതി",
      pickupTime: "സമയം",
      pickup: "പിക്കപ്പ് സ്ഥലം",
      destination: "ലക്ഷ്യസ്ഥാനം",
      travellers: "യാത്രക്കാർ",
      passengers: "യാത്രക്കാരുടെ എണ്ണം",
      vehicle: "വാഹനം",
      tripType: "യാത്രാ തരം",
      occasion: "ചടങ്ങ് / ഇവന്റ്",
      eventLocation: "സ്ഥലം / വേദി",
      guests: "അതിഥികളുടെ എണ്ണം",
      budget: "ബജറ്റ്",
      notes: "കൂടുതൽ വിവരങ്ങൾ",
      submit: "അന്വേഷണം അയയ്ക്കുക",
      sending: "അയയ്ക്കുന്നു…",
      whatsappPreview: "WhatsApp വഴി ചോദിക്കുക",
      privacyPrefix: "അയക്കുന്നതിലൂടെ ഞങ്ങളുടെ",
      privacyLink: "സ്വകാര്യതാ നയം",
      notBookingNote: "ഇതൊരു അന്വേഷണം മാത്രമാണ്, ബുക്കിംഗ് സ്ഥിരീകരണമല്ല.",
      successTitle: "അന്വേഷണം ലഭിച്ചു",
      successRef: "റഫറൻസ് നമ്പർ",
      successBody: "നിങ്ങളുടെ വിവരങ്ങൾ സേവ് ചെയ്തിട്ടുണ്ട്. ലഭ്യത ഉറപ്പാക്കി ഞങ്ങളുടെ ടീം ഉടൻ ബന്ധപ്പെടും.",
      errors: {
        nameRequired: "ദയവായി പേര് നൽകുക.",
        phoneInvalid: "ശരിയായ 10 അക്ക മൊബൈൽ നമ്പർ നൽകുക.",
        emailInvalid: "ശരിയായ ഇമെയിൽ നൽകുക.",
        pickupRequired: "പിക്കപ്പ് സ്ഥലം നൽകുക.",
        destinationRequired: "ലക്ഷ്യസ്ഥാനം നൽകുക.",
        dateRequired: "തീയതി തിരഞ്ഞെടുക്കുക.",
        occasionRequired: "ചടങ്ങ് തിരഞ്ഞെടുക്കുക.",
        generic: "ദയവായി വിവരങ്ങൾ പരിശോധിക്കുക.",
      },
    },
    whatsapp: {
      title: "WhatsApp സന്ദേശം പരിശോധിക്കുക",
      subtitle: "അയക്കുന്നതിന് മുൻപ് ആവശ്യമെങ്കിൽ സന്ദേശത്തിൽ മാറ്റം വരുത്താം.",
      messageLabel: "സന്ദേശം",
      sendNow: "WhatsApp തുറക്കുക",
      cancel: "അടയ്ക്കുക",
      copy: "കോപ്പി ചെയ്യുക",
      copied: "കോപ്പി ചെയ്തു",
    },
    search: {
      placeholder: "സ്ഥലങ്ങൾ, പാക്കേജുകൾ, വാഹനങ്ങൾ, ഇവന്റുകൾ തിരയുക…",
      emptyPrompt: "മൂന്നാർ, ആലപ്പുഴ, ട്രാവലർ, വെഡ്ഡിംഗ് തുടങ്ങിയവ തിരയൂ.",
      noResults: "വിവരങ്ങൾ കണ്ടെത്താനായില്ല.",
      groups: {
        destinations: "ലക്ഷ്യസ്ഥാനങ്ങൾ",
        packages: "ടൂർ പാക്കേജുകൾ",
        vehicles: "വാഹനങ്ങൾ",
        events: "ഇവന്റ് സേവനങ്ങൾ",
      },
      escHint: "അടയ്ക്കാൻ Esc അമർത്തുക",
    },
    wishlist: {
      title: "എന്റെ വിഷ്‌ലിസ്റ്റ്",
      subtitle: "സേവ് ചെയ്ത പാക്കേജുകളും സ്ഥലങ്ങളും വാഹനങ്ങളും.",
      empty: "ഇതുവരെ ഒന്നും സേവ് ചെയ്തിട്ടില്ല.",
      tabs: { all: "എല്ലാം", package: "ടൂറുകൾ", destination: "സ്ഥലങ്ങൾ", vehicle: "വാഹനങ്ങൾ", event: "ഇവന്റുകൾ", itinerary: "പ്ലാനുകൾ" },
      recentlyViewed: "അടുത്തിടെ കണ്ടവ",
      clearHistory: "മായ്ക്കുക",
      remove: "നീക്കം ചെയ്യുക",
      enquireSelected: "അന്വേഷിക്കുക",
    },
    compare: {
      title: "പാക്കേജുകൾ താരതമ്യം ചെയ്യുക",
      trayLabel: "താരതമ്യത്തിനായി തിരഞ്ഞെടുത്തവ",
      compareNow: "താരതമ്യം കാണുക",
      clear: "മായ്ക്കുക",
      addCompare: "താരതമ്യം",
      addedCompare: "തിരഞ്ഞെടുത്തു",
      maxReached: "ഒരേസമയം 3 പാക്കേജുകൾ വരെ താരതമ്യം ചെയ്യാം.",
      features: {
        price: "സൂചക നിരക്ക്",
        duration: "ദിവസങ്ങൾ",
        destinations: "സ്ഥലങ്ങൾ",
        accommodation: "താമസം",
        meals: "ഭക്ഷണം",
        transport: "സ്വകാര്യ വാഹനം",
        sightseeing: "പ്രധാന കാഴ്ചകൾ",
        inclusions: "ഉൾപ്പെടുത്തിയവ",
        exclusions: "ഒഴിവാക്കിയവ",
        customization: "മാറ്റങ്ങൾ",
      },
    },
    common: {
      learnMore: "കൂടുതൽ അറിയുക",
      viewDetails: "വിശദാംശങ്ങൾ",
      requestQuote: "ക്വട്ടേഷൻ ചോദിക്കുക",
      illustrativePrice: "മാതൃകാ നിരക്ക് · ക്വട്ടേഷൻ അല്ല",
      enquireNow: "അന്വേഷിക്കുക",
      confirmedOnEnquiry: "അന്വേഷണത്തിന് ശേഷം ഉറപ്പാക്കും",
      close: "അടയ്ക്കുക",
    },
  },
  hi: {
    nav: {
      tours: "टूर पैकेज",
      vehicles: "वाहन",
      events: "इवेंट्स",
      destinations: "गंतव्य",
      journal: "जर्नल",
      about: "हमारे बारे में",
      contact: "संपर्क",
      search: "खोजें",
      wishlist: "विशलिस्ट",
      planJourney: "यात्रा प्लान करें",
      callUs: "कॉल करें",
    },
    mobileNav: {
      home: "होम",
      explore: "खोजें",
      plan: "प्लान",
      wishlist: "सेव",
      more: "अधिक",
    },
    hero: {
      eyebrow: "केरल • क्यूरेटेड टूर्स और इवेंट्स",
      exploreJourneys: "यात्राएं देखें",
      planEvent: "इवेंट प्लान करें",
      scroll: "नीचे स्क्रॉल करें",
      switcherTitle: "अनुभव चुनें",
      pauseAuto: "स्लाइड रोकें",
      playAuto: "स्लाइड चलाएं",
      mapBadge: "3D केरल मानचित्र • 360°",
      mapFallbackBadge: "केरल गंतव्य",
      dragOrbit: "घुमाने के लिए खींचें",
      resumeOrbit: "घुमाना जारी रखें",
      resetView: "रीसेट करें",
      fullscreen: "फुलस्क्रीन",
      closeFullscreen: "बंद करें",
      exploreDest: "गंतव्य देखें",
      saveWishlist: "विशलिस्ट में सेव करें",
      savedWishlist: "सेव किया गया",
    },
    bento: {
      eyebrow: "हमारे अनुभव",
      titleStart: "केरल भर में",
      titleAccent: "विशेष यात्रा अनुभव",
      subtitle: "शांत बैकवॉटर्स से लेकर धुंध भरी पहाड़ियों, निजी वाहनों और भव्य समारोहों तक — केरल को अपने अंदाज में देखें।",
      viewAll: "सभी पैकेज देखें",
      explorePackages: "पैकेज देखें",
      saveToWishlist: "विशलिस्ट में जोड़ें",
      saved: "सेव किया गया",
      signature: "विशेष अनुभव",
    },
    builder: {
      eyebrow: "जर्नी बिल्डर",
      titleStart: "आपकी यात्रा",
      titleAccent: "यहीं से शुरू होती है।",
      subtitle: "अपनी पसंद बताएं — हम हमारे उपलब्ध पैकेज और वाहनों के आधार पर उपयुक्त सुझाव तैयार करेंगे।",
      stepLabel: "चरण",
      travellerTitle: "आप किसके साथ यात्रा कर रहे हैं?",
      travellerSubtitle: "बेहतर योजना के लिए विकल्प चुनें।",
      detailsTitle: "तिथि और पिकअप विवरण",
      detailsSubtitle: "पसंदीदा तिथियां, यात्रियों की संख्या और पिकअप स्थान चुनें।",
      styleTitle: "यात्रा शैली और बजट",
      styleSubtitle: "अपनी पसंद का स्तर चुनें।",
      interestsTitle: "आप क्या अनुभव करना चाहेंगे?",
      interestsSubtitle: "अपनी रुचियां चुनें।",
      resultsTitle: "आपकी केरल यात्रा के लिए सुझाव",
      editPreferences: "पसंद बदलें",
      discoverCta: "मेरा प्लान देखें",
      nextStep: "आगे बढ़ें",
      prevStep: "पीछे",
      travellerTypes: { solo: "सोलो", couple: "कपल", family: "परिवार", friends: "दोस्त", group: "समूह" },
      durations: { "1-3": "1–3 दिन", "4-6": "4–6 दिन", "7+": "7+ दिन" },
      styles: { budget: "बजट", comfort: "आरामदायक", premium: "प्रीमियम", luxury: "लक्ज़री" },
      interests: {
        backwaters: "बैकवॉटर्स",
        hills: "हिल स्टेशन",
        beaches: "समुद्र तट",
        wildlife: "वन्यजीव",
        culture: "संस्कृति",
        adventure: "रोमांच",
        waterfalls: "झरने",
        ayurveda: "आयुर्वेद",
        houseboats: "हाउसबोट",
        photography: "फोटोग्राफी",
      },
      flexibleDates: "मेरी तिथियां लचीली हैं",
      preferredDate: "पसंदीदा तिथि",
      adults: "वयस्क",
      children: "बच्चे",
      pickupLocation: "पिकअप स्थान",
      budgetOptional: "अनुमानित बजट (वैकल्पिक)",
      saveJourney: "यात्रा सेव करें",
      enquireJourney: "पूछताछ भेजें",
      customizeRoute: "रूट कस्टमाइज़ करें",
      shareJourney: "शेयर करें",
      noAccountNotice: "किसी अकाउंट की आवश्यकता नहीं है। आपका प्लान यहीं सेव रहता है।",
    },
    story: {
      eyebrow: "केरल अनुभव",
      title: "केरल की एक कहानी",
      subtitle: "चाय के बागान, झरने, शांत कयाल, सुनहरे तट और समृद्ध विरासत — एक जुड़ा हुआ सफ़र।",
      scrollCue: "नीचे स्क्रॉल करें",
      ctaEyebrow: "अपनी कहानी बनाएं",
      ctaTitle: "अपनी केरल यात्रा की योजना बनाएं",
      ctaBody: "त्रिशूर से कस्टम टूर, निजी वाहन और संपूर्ण इवेंट प्लानिंग।",
      startPlanning: "प्लान शुरू करें",
    },
    enquiry: {
      title: "पूछताछ भेजें",
      subtitle: "वेबसाइट पर ऑनलाइन भुगतान नहीं लिया जाता। हमारी टीम उपलब्धता जांचकर कोटेशन साझा करती है।",
      tabs: { TOUR: "टूर पैकेज", VEHICLE: "वाहन बुकिंग", EVENT: "इवेंट मैनेजमेंट" },
      name: "आपका नाम",
      phone: "मोबाइल नंबर (WhatsApp)",
      email: "ईमेल (वैकल्पिक)",
      travelDate: "पसंदीदा तिथि",
      returnDate: "वापसी तिथि",
      pickupTime: "पिकअप समय",
      pickup: "पिकअप स्थान",
      destination: "गंतव्य",
      travellers: "यात्री",
      passengers: "यात्रियों की संख्या",
      vehicle: "वाहन",
      tripType: "यात्रा प्रकार",
      occasion: "समारोह / अवसर",
      eventLocation: "स्थान / वेन्यू",
      guests: "अनुमानित मेहमान",
      budget: "अनुमानित बजट",
      notes: "अतिरिक्त आवश्यकताएं",
      submit: "पूछताछ भेजें",
      sending: "भेजा जा रहा है…",
      whatsappPreview: "WhatsApp संदेश देखें",
      privacyPrefix: "भेजकर आप हमारी",
      privacyLink: "गोपनीयता नीति",
      notBookingNote: "यह केवल पूछताछ है, पक्की बुकिंग नहीं।",
      successTitle: "पूछताछ प्राप्त हुई",
      successRef: "संदर्भ संख्या",
      successBody: "आपकी पूछताछ सेव हो गई है। हमारी टीम शीघ्र ही उपलब्धता और कोटेशन के लिए संपर्क करेगी।",
      errors: {
        nameRequired: "कृपया अपना नाम दर्ज करें।",
        phoneInvalid: "कृपया मान्य 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।",
        emailInvalid: "कृपया मान्य ईमेल दर्ज करें।",
        pickupRequired: "कृपया पिकअप स्थान दर्ज करें।",
        destinationRequired: "कृपया गंतव्य दर्ज करें।",
        dateRequired: "कृपया तिथि चुनें।",
        occasionRequired: "कृपया अवसर चुनें।",
        generic: "कृपया चिह्नित विवरण जांचें।",
      },
    },
    whatsapp: {
      title: "अपना WhatsApp संदेश जांचें",
      subtitle: "भेजने से पहले आप इस संदेश को संपादित कर सकते हैं।",
      messageLabel: "संदेश",
      sendNow: "WhatsApp खोलें",
      cancel: "बंद करें",
      copy: "कॉपी करें",
      copied: "कॉपी किया गया",
    },
    search: {
      placeholder: "गंतव्य, पैकेज, वाहन या इवेंट्स खोजें…",
      emptyPrompt: "मुन्नार, अल्लेप्पी, ट्रैवलर या वेडिंग खोजने के लिए टाइप करें।",
      noResults: "कोई परिणाम नहीं मिला।",
      groups: {
        destinations: "गंतव्य",
        packages: "टूर पैकेज",
        vehicles: "वाहन",
        events: "इवेंट सेवाएं",
      },
      escHint: "बंद करने के लिए Esc दबाएं",
    },
    wishlist: {
      title: "मेरी विशलिस्ट",
      subtitle: "सेव किए गए पैकेज, गंतव्य, वाहन और इवेंट आइडिया।",
      empty: "अभी तक कुछ सेव नहीं किया गया है।",
      tabs: { all: "सभी", package: "टूर", destination: "स्थान", vehicle: "वाहन", event: "इवेंट्स", itinerary: "इटिनररी" },
      recentlyViewed: "हाल ही में देखे गए",
      clearHistory: "इतिहास साफ करें",
      remove: "हटाएं",
      enquireSelected: "पूछताछ करें",
    },
    compare: {
      title: "पैकेज तुलना",
      trayLabel: "तुलना के लिए चुने गए पैकेज",
      compareNow: "तुलना देखें",
      clear: "साफ करें",
      addCompare: "तुलना करें",
      addedCompare: "चयनित",
      maxReached: "एक साथ अधिकतम 3 पैकेज की तुलना की जा सकती है।",
      features: {
        price: "सांकेतिक मूल्य",
        duration: "अवधि",
        destinations: "गंतव्य",
        accommodation: "आवास",
        meals: "भोजन",
        transport: "निजी वाहन",
        sightseeing: "मुख्य आकर्षण",
        inclusions: "शामिल सेवाएं",
        exclusions: "शामिल नहीं",
        customization: "कस्टमाइज़ेशन",
      },
    },
    common: {
      learnMore: "विवरण देखें",
      viewDetails: "विवरण देखें",
      requestQuote: "कोटेशन मांगें",
      illustrativePrice: "सांकेतिक मूल्य · आधिकारिक कोटेशन नहीं",
      enquireNow: "पूछताछ करें",
      confirmedOnEnquiry: "पूछताछ के बाद पुष्टि",
      close: "बंद करें",
    },
  },
};

export const LOCALIZED_DESTINATIONS: Record<Locale, Record<string, { name: string; summary?: string }>> = {
  en: {},
  ml: {
    munnar: { name: "മൂന്നാർ", summary: "തേയിലത്തോട്ടങ്ങളും തണുത്ത പ്രഭാതങ്ങളും മേഘങ്ങൾക്കപ്പുറമുള്ള കാഴ്ചകളും." },
    alleppey: { name: "ആലപ്പുഴ", summary: "പരമ്പരാഗത കെട്ടുവള്ളങ്ങളിലെ ശാന്തമായ കായൽ യാത്രകൾ." },
    varkala: { name: "വർക്കല", summary: "ചെങ്കൽ കുന്നുകളും അറബിക്കടലിലെ സായാഹ്ന കാഴ്ചകളും." },
    wayanad: { name: "വയനാട്", summary: "പശ്ചിമഘട്ടത്തിലെ മഞ്ഞുമൂടിയ കൊടുമുടികളും വെള്ളച്ചാട്ടങ്ങളും." },
    thekkady: { name: "തേക്കടി", summary: "പെരിയാർ വനമേഖലയും സുഗന്ധവ്യഞ്ജന തോട്ടങ്ങളും." },
    kochi: { name: "കൊച്ചി", summary: "ചീനവലകളും ഫോർട്ട് കൊച്ചിയിലെ പൈതൃക വീഥികളും." },
    kumarakom: { name: "കുമരകം", summary: "വേമ്പനാട്ട് കായലിലെ ശാന്തതയും പക്ഷിസങ്കേതവും." },
    athirappilly: { name: "അതിരപ്പിള്ളി", summary: "ചാലക്കുടി പുഴയോരത്തെ മനോഹരമായ വെള്ളച്ചാട്ടവും മഴക്കാടുകളും." },
  },
  hi: {
    munnar: { name: "मुन्नार", summary: "चाय के बागान, ठंडी सुबहें और बादलों से ऊपर के नजारे।" },
    alleppey: { name: "अल्लेप्पी", summary: "पारंपरिक हाउसबोट पर शांत बैकवॉटर यात्रा।" },
    varkala: { name: "वर्कला", summary: "लैटेराइट चट्टानें, समुद्री हवा और अरब सागर के सूर्यास्त।" },
    wayanad: { name: "वायनाड", summary: "पश्चिमी घाट की धुंध भरी पहाड़ियां, झरने और जंगल।" },
    thekkady: { name: "थेक्कडी", summary: "पेरियार के जंगल, मसालों के बागान और झील का सुकून।" },
    kochi: { name: "कोच्चि", summary: "चीनी मछली पकड़ने के जाल और फोर्ट कोच्चि की विरासत।" },
    kumarakom: { name: "कुमारकोम", summary: "वेम्बनाड झील की शांति, पक्षी विहार और गांव की नहरें।" },
    athirappilly: { name: "अथिराप्पिल्ली", summary: "घने वर्षावन के बीच विशाल झरना और सुंदर घाटियां।" },
  },
};
