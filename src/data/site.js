export const NAV_LINKS = [
  { label: "Services", to: "/services" },
  { label: "About us", to: "/about" },
  { label: "Branches", to: "/about", hash: "branches" },
  { label: "Resources", to: "/research" },
  { label: "News", to: "/news" },
  { label: "Team", to: "/about", hash: "team" },
];

export const LANGUAGES = ["EN", "FR", "DE"];

export const HERO_STATS = [
  { value: "1,480", label: "Matters" },
  { value: "38", label: "Jurisdictions" },
  { value: "5 days", label: "To assessment" },
];

export const HERO_BULLETS = [
  "Independent research practice, not a claims agent",
  "£412m+ value traced for clients and their counsel",
  "Fixed fees — we never take a share of a recovery",
];

export const ASSURANCES = [
  { title: "Fixed fees", text: "Agreed in writing before we start" },
  { title: "No recovery commission", text: "We never take a share of what is returned" },
  { title: "No client funds", text: "There is no account with us to pay into" },
  { title: "Named agent", text: "One person owns your file end to end" },
];

export const PARTNER_LOGOS = [
  "Visa",
  "Mastercard",
  "PayPal",
  "Stripe",
  "Adyen",
  "Wise",
  "Revolut",
  "Binance",
  "Coinbase",
  "Kraken",
  "Crypto.com",
];

export const BOUNDARIES = [
  "We never hold, receive or move client funds. There is no account with us to deposit into.",
  "We never ask for bank passwords, card PINs, one-time codes or wallet seed phrases.",
  "We never take a share of what is recovered. Fees are fixed and agreed in the scope.",
  "We never promise a recovery. We promise a documented finding, including when the finding is bad news.",
];

export const CLIENT_PLATFORM_FEATURES = [
  {
    title: "Case status",
    text: "The stage your matter has reached, the next step and the date it is due.",
  },
  {
    title: "Accounts under review",
    text: "Add the banks, exchanges and wallets involved and watch each one move from submitted to verified.",
  },
  {
    title: "Direct message to your agent",
    text: "One private thread with the agent running your file. No call centres, no handovers.",
  },
];

export const OFFICES = [
  {
    city: "London",
    country: "United Kingdom",
    role: "Headquarters",
    address: "18 Finsbury Circus, London EC2M 7EB",
    phone: "+44 20 7946 0000",
    focus: "Tracing, investigation and legal evidence",
    hours: "Mon–Fri, 09:00–18:00 GMT",
  },
  {
    city: "Frankfurt",
    country: "Germany",
    role: "European desk",
    address: "Taunusanlage 8, 60329 Frankfurt am Main",
    phone: "+49 69 9999 4120",
    focus: "German and Austrian enforcement, banking disclosure",
    hours: "Mon–Fri, 09:00–18:00 CET",
  },
  {
    city: "Singapore",
    country: "Singapore",
    role: "Asia-Pacific desk",
    address: "1 Raffles Place, Singapore 048616",
    phone: "+65 6812 4470",
    focus: "Exchange insolvency and cross-border freezing",
    hours: "Mon–Fri, 09:00–18:00 SGT",
  },
  {
    city: "Toronto",
    country: "Canada",
    role: "North American desk",
    address: "199 Bay Street, Toronto ON M5L 1A9",
    phone: "+1 416 555 0182",
    focus: "Payment processor tracing, provincial court filings",
    hours: "Mon–Fri, 09:00–17:00 EST",
  },
];

export const TEAM = [
  {
    name: "Eleanor Whitfield",
    role: "Head of Tracing",
    office: "London",
    bio: "Sixteen years reconstructing fund flows through correspondent banking. Former forensic lead at a Big Four practice.",
    image:
      "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Marcus Reid",
    role: "Head of Investigation",
    office: "London",
    bio: "Corporate layering, nominee directors and payment infrastructure. Ex-regulatory enforcement, twelve years in the field.",
    image:
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Dr Ingrid Vogel",
    role: "Head of Legal Evidence",
    office: "Frankfurt",
    bio: "Builds court-ready files for German and English proceedings. Doctorate in civil procedure, admitted in two jurisdictions.",
    image:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Tomas Berg",
    role: "Director, Frankfurt",
    office: "Frankfurt",
    bio: "Runs the European desk and coordinates disclosure timetables with local counsel across the DACH region.",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "Priya Nair",
    role: "Director, Singapore",
    office: "Singapore",
    bio: "Exchange insolvency and wallet clustering across APAC venues. Former market surveillance analyst.",
    image:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80",
  },
  {
    name: "James Okafor",
    role: "Client Counsel",
    office: "Toronto",
    bio: "First point of contact for new matters. Sets the scope, the fixed fee and the five-day assessment timetable.",
    image:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80",
  },
];

export const FOOTER_COLUMNS = [
  {
    heading: "Services",
    links: [
      { label: "Trace", to: "/services/trace" },
      { label: "Investigation", to: "/services/investigation" },
      { label: "Legal service", to: "/services/legal-service" },
      { label: "Solicitor service", to: "/services/solicitor-service" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About us", to: "/about" },
      { label: "Branches", to: "/about", hash: "branches" },
      { label: "Team directory", to: "/about", hash: "team" },
      { label: "Research", to: "/research" },
    ],
  },
  {
    heading: "Clients",
    links: [
      { label: "Client portal", to: "/dashboard" },
      { label: "Start your claim", to: "/", hash: "claim" },
      { label: "Banks and exchanges", to: "/research" },
      { label: "Global exposure", to: "/research" },
    ],
  },
];

export const SAMPLE_CASE = {
  reference: "RC-2026-0148",
  stage: "In tracing",
  platform: "Forex platform — Sterling Ridge Capital",
  value: "£412,000",
  accountsVerified: 4,
  accounts: [
    { name: "Barclays", status: "Verified" },
    { name: "Revolut", status: "Verification in progress" },
    { name: "Binance", status: "Submitted" },
  ],
};