import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { themes } from "../src/lib/themes.mjs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run new-client -- examples/brief.json");
  process.exit(1);
}

const brief = JSON.parse(fs.readFileSync(file, "utf8"));
const type = brief.type;
if (!themes[type]) {
  console.error(`type must be one of ${Object.keys(themes).join(", ")}`);
  process.exit(1);
}
for (const key of ["slug", "name", "street", "locality", "postalCode", "phone", "whatsapp", "email", "url", "lat", "lng"]) {
  if (brief[key] == null || brief[key] === "") {
    console.error(`Brief is missing ${key}`);
    process.exit(1);
  }
}

const slug = brief.slug;
const dest = path.resolve("clients", slug);
if (fs.existsSync(dest) && !process.argv.includes("--force")) {
  console.error(`${dest} already exists. Pass --force to replace it.`);
  process.exit(1);
}

const phone = String(brief.phone).replace(/\s/g, "");
const monogram = brief.monogram || initials(brief.name);
const short = brief.shortName || brief.name;
const theme = themes[type];
const locality = brief.locality;
const city = brief.city || "Pune";

const hours = defaultHours(type);
const copy = buildCopy({ type, name: brief.name, locality, city, street: brief.street });

const site = {
  slug,
  type,
  demo: false,
  url: brief.url,
  monogram,
  shortName: { en: short, mr: short, hi: short },
  form: { provider: brief.formProvider || "web3forms", accessKey: brief.accessKey || "DEMO" },
  contact: {
    phoneE164: phone.startsWith("+") ? phone : `+${phone}`,
    phoneDisplay: brief.phoneDisplay || brief.phone,
    whatsapp: String(brief.whatsapp).replace(/\D/g, ""),
    email: brief.email,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${brief.lat},${brief.lng}`,
    reviewsUrl:
      brief.reviewsUrl ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${brief.name} ${locality} ${city}`)}`,
    address: {
      street: brief.street,
      locality,
      city,
      region: brief.region || "Maharashtra",
      postalCode: String(brief.postalCode),
      country: "IN",
      lat: Number(brief.lat),
      lng: Number(brief.lng),
    },
  },
  seo: {
    title: {
      en: `${brief.name} · ${locality}, ${city}`,
      mr: `${brief.name} · ${locality}, ${city}`,
      hi: `${brief.name} · ${locality}, ${city}`,
    },
    description: copy.en.heroSubtitle,
  },
  schema: { priceRange: brief.priceRange || "₹₹" },
  images: {
    hero: photo("hero.jpg", `${brief.name} cover`),
    about: photo("about.jpg", `${brief.name}`),
    break: photo("break.jpg", `${locality}`),
    gallery: [1, 2, 3, 4].map((n) => photo(`g${n}.jpg`, `${brief.name} ${n}`)),
  },
  photoCredits: [
    {
      author: "SiteKarigar",
      source: "Generated placeholder",
      sourceUrl: "https://github.com/vkh-works/sitekarigar",
      label: "Placeholder image. Replace before launch.",
    },
  ],
  facts: [
    { value: locality, en: city, mr: city, hi: city },
    { value: "IST", en: "local hours", mr: "स्थानिक वेळ", hi: "स्थानीय समय" },
    { value: "WA", en: "quick reply", mr: "लवकर उत्तर", hi: "जल्दी जवाब" },
  ],
  points: copy.points,
  categories: copy.categories,
  reviews: copy.reviews,
  hours,
  i18n: { en: copy.en, mr: copy.mr, hi: copy.hi },
};

fs.mkdirSync(path.join(dest, "images"), { recursive: true });
fs.writeFileSync(path.join(dest, "site.json"), JSON.stringify(site, null, 2) + "\n");

const shots = [
  ["hero.jpg", brief.name, theme.colors.accent],
  ["about.jpg", locality, "#3d4a45"],
  ["break.jpg", type, "#6e5844"],
  ["g1.jpg", "1", "#7c2f3b"],
  ["g2.jpg", "2", "#1e4636"],
  ["g3.jpg", "3", "#0f6e6b"],
  ["g4.jpg", "4", "#8d6b32"],
];
for (const [fileName, label, color] of shots) {
  const svg = `<svg width="1600" height="1000" xmlns="http://www.w3.org/2000/svg">
    <rect width="1600" height="1000" fill="${color}"/>
    <circle cx="1280" cy="180" r="220" fill="rgba(255,255,255,0.08)"/>
    <text x="80" y="470" fill="#fffaf4" font-family="Georgia, serif" font-size="68">${escapeXml(String(label))}</text>
    <text x="80" y="540" fill="#fffaf4" font-family="Georgia, serif" font-size="28">${escapeXml(brief.name)} · replace this photo</text>
  </svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(path.join(dest, "images", fileName));
}

console.log(`Created clients/${slug}`);
console.log("Replace the text in site.json and the photos in images/, then run:");
console.log(`  npm run dev -- ${slug}`);

function photo(file, label) {
  return { file, en: label, mr: label, hi: label };
}

function initials(name) {
  const parts = name.split(/\s+/).filter(Boolean);
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

function escapeXml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function defaultHours(kind) {
  const all = (shifts) => DAYS().map((day) => ({ day, shifts }));
  if (kind === "restaurant" || kind === "salon") {
    return DAYS().map((day) => ({
      day,
      shifts: day === "monday" ? [] : [{ open: "11:00", close: "22:00" }],
    }));
  }
  if (kind === "clinic") {
    return DAYS().map((day) => ({
      day,
      shifts: day === "sunday" ? [] : [{ open: "10:00", close: "13:30" }, { open: "17:30", close: "20:30" }],
    }));
  }
  if (kind === "hotel") return all([{ open: "00:00", close: "23:59" }]);
  return all([{ open: "10:00", close: "19:30" }]);
}

function DAYS() {
  return ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
}

function buildCopy({ type, name, locality, city, street }) {
  const place = `${locality}, ${city}`;
  const en = prose(type, "en", { name, place, street, locality, city });
  const mr = prose(type, "mr", { name, place, street, locality, city });
  const hi = prose(type, "hi", { name, place, street, locality, city });
  return {
    en: en.copy,
    mr: mr.copy,
    hi: hi.copy,
    points: [0, 1, 2].map((i) => ({ en: en.points[i], mr: mr.points[i], hi: hi.points[i] })),
    categories: [
      {
        en: { title: en.category },
        mr: { title: mr.category },
        hi: { title: hi.category },
        items: [0, 1, 2].map((i) => ({ en: en.items[i], mr: mr.items[i], hi: hi.items[i] })),
      },
    ],
    reviews: [0, 1].map((i) => ({
      stars: 5,
      en: en.reviews[i],
      mr: mr.reviews[i],
      hi: hi.reviews[i],
    })),
  };
}

function prose(type, lang, { name, place, street, locality, city }) {
  const L = {
    en: {
      banquet: ["Weddings and family rites", "Check a date", "A lawn and hall for the big day."],
      restaurant: ["Food worth sitting down for", "Reserve a table", "A dining room in the neighbourhood."],
      hotel: ["Stay a little longer", "Ask for a room", "Rooms, breakfast, and a quiet night."],
      clinic: ["Care, without the rush", "Book a visit", "A neighbourhood clinic that picks up the phone."],
      salon: ["Look after yourself", "Book a chair", "A chair, a time, and no waiting in a crowd."],
    },
    mr: {
      banquet: ["लग्न आणि घरगुती विधी", "तारीख विचारा", "मोठ्या दिवसासाठी लॉन आणि हॉल."],
      restaurant: ["बसून जेवायला आवडेल असे जेवण", "टेबल बुक करा", "परिसरातील जेवणाची जागा."],
      hotel: ["थोडे जास्त थांबा", "खोली विचारा", "खोली, नाश्ता आणि शांत रात्र."],
      clinic: ["घाई न करता उपचार", "भेट बुक करा", "फोन उचलणारे परिसरातील क्लिनिक."],
      salon: ["स्वतःची काळजी", "चेअर बुक करा", "वेळ, खुर्ची, आणि गर्दीत वाट नाही."],
    },
    hi: {
      banquet: ["शादी और पारिवारिक रस्में", "तारीख पूछें", "बड़े दिन के लिए लॉन और हॉल।"],
      restaurant: ["बैठकर खाने लायक खाना", "टेबल बुक करें", "मोहल्ले का भोजन कक्ष।"],
      hotel: ["थोड़ा और रुकिए", "कमरा पूछें", "कमरा, नाश्ता और शांत रात।"],
      clinic: ["बिना हड़बड़ी इलाज", "मुलाकात बुक करें", "फ़ोन उठाने वाला मोहल्ले का क्लिनिक।"],
      salon: ["खुद का खयाल", "कुर्सी बुक करें", "समय, कुर्सी, और भीड़ में इंतज़ार नहीं।"],
    },
  }[lang][type];

  const [line, cta, tagline] = L;
  const paragraphs = {
    en: [
      `${name} is in ${place}. This page is a starting point from SiteKarigar. Replace this paragraph with what you actually do, who it is for, and what makes the place worth the trip.`,
      `The address is ${street}, ${locality}. Swap the photos in the images folder before you show this to anyone.`,
    ],
    mr: [
      `${name} ${place} येथे आहे. हा मजकूर SiteKarigar मधील सुरुवात आहे. तुम्ही खरंच काय करता, कोणासाठी, आणि इथे येण्याचे कारण या परिच्छेदात लिहा.`,
      `पत्ता: ${street}, ${locality}. कोणाला दाखवण्याआधी images फोल्डरमधील फोटो बदला.`,
    ],
    hi: [
      `${name} ${place} में है। यह लेख SiteKarigar की शुरुआत है। आप सच में क्या करते हैं, किसके लिए, और यहाँ आने की वजह इस पैराग्राफ में लिखें।`,
      `पता: ${street}, ${locality}। किसी को दिखाने से पहले images फ़ोल्डर की तस्वीरें बदलें।`,
    ],
  }[lang];

  const point = {
    en: [
      { title: "Easy to find", text: `${street}, ${locality}.` },
      { title: "A real person replies", text: "Call or WhatsApp. The number is on this page." },
      { title: "Replace this", text: "Add three facts a customer asks before they visit." },
    ],
    mr: [
      { title: "शोधायला सोपे", text: `${street}, ${locality}.` },
      { title: "माणूस उत्तर देतो", text: "कॉल किंवा व्हॉट्सअॅप. क्रमांक या पानावर आहे." },
      { title: "हे बदला", text: "येण्याआधी ग्राहक विचारतो असे तीन मुद्दे लिहा." },
    ],
    hi: [
      { title: "ढूँढना आसान", text: `${street}, ${locality}।` },
      { title: "इंसान जवाब देता है", text: "कॉल या व्हाट्सऐप। नंबर इसी पेज पर है।" },
      { title: "इसे बदलें", text: "आने से पहले ग्राहक जो तीन बातें पूछता है, वो लिखें।" },
    ],
  }[lang];

  const items = {
    en: [
      { name: "Replace this", detail: "Say what is included.", price: "₹—", unit: "ask us" },
      { name: "Second offer", detail: "A price people can understand.", price: "₹—", unit: "per person" },
      { name: "Third offer", detail: "Keep the list short.", price: "₹—", unit: "package" },
    ],
    mr: [
      { name: "हे बदला", detail: "काय समाविष्ट आहे ते सांगा.", price: "₹—", unit: "विचारा" },
      { name: "दुसरी सेवा", detail: "समजेल अशी किंमत.", price: "₹—", unit: "प्रति व्यक्ती" },
      { name: "तिसरी सेवा", detail: "यादी छोटी ठेवा.", price: "₹—", unit: "पॅकेज" },
    ],
    hi: [
      { name: "इसे बदलें", detail: "क्या शामिल है, लिखें।", price: "₹—", unit: "पूछें" },
      { name: "दूसरी सेवा", detail: "समझ आने वाली कीमत।", price: "₹—", unit: "प्रति व्यक्ति" },
      { name: "तीसरी सेवा", detail: "सूची छोटी रखें।", price: "₹—", unit: "पैकेज" },
    ],
  }[lang];

  const quotes = {
    en: [
      { quote: "Replace this with a real review.", author: "Guest name", meta: "Pune" },
      { quote: "One more real sentence, with a name.", author: "Guest name", meta: "Pune" },
    ],
    mr: [
      { quote: "इथे खरा रिव्ह्यू लिहा.", author: "पाहुण्याचे नाव", meta: "पुणे" },
      { quote: "आणखी एक खरे वाक्य, नावासह.", author: "पाहुण्याचे नाव", meta: "पुणे" },
    ],
    hi: [
      { quote: "यहाँ असली समीक्षा लिखें।", author: "मेहमान का नाम", meta: "पुणे" },
      { quote: "एक और असली वाक्य, नाम के साथ।", author: "मेहमान का नाम", meta: "पुणे" },
    ],
  }[lang];

  return {
    copy: {
      name,
      tagline,
      eyebrow: place,
      heroTitle: line,
      heroSubtitle: paragraphs[0],
      ctaPrimary: cta,
      ctaSecondary: lang === "en" ? "WhatsApp" : lang === "mr" ? "व्हॉट्सअॅप" : "व्हाट्सऐप",
      aboutTitle: line,
      aboutParagraphs: paragraphs,
      servicesTitle: lang === "en" ? "What we offer" : lang === "mr" ? "काय मिळते" : "क्या मिलता है",
      servicesIntro: lang === "en" ? "Replace these with real prices." : lang === "mr" ? "खऱ्या किंमती लिहा." : "असली कीमतें लिखें।",
      galleryTitle: lang === "en" ? "Photos" : lang === "mr" ? "फोटो" : "फ़ोटो",
      galleryIntro: lang === "en" ? "Replace the placeholder pictures." : lang === "mr" ? "हे फोटो बदला." : "ये तस्वीरें बदलें।",
      reviewsTitle: lang === "en" ? "Guest words" : lang === "mr" ? "पाहुण्यांचे शब्द" : "मेहमानों के शब्द",
      reviewsIntro: lang === "en" ? "Use real Google reviews on the live site." : lang === "mr" ? "थेट साइटवर खरे Google रिव्ह्यू वापरा." : "लाइव साइट पर असली Google रिव्यू लगाएँ।",
      hoursTitle: lang === "en" ? "Hours" : lang === "mr" ? "वेळ" : "समय",
      hoursNote: lang === "en" ? "Times in IST (Asia/Kolkata)." : lang === "mr" ? "वेळा IST (Asia/Kolkata)." : "समय IST (Asia/Kolkata)।",
      locationTitle: lang === "en" ? "Find us" : lang === "mr" ? "आम्हाला शोधा" : "हमें ढूँढें",
      locationNote: paragraphs[1],
      addressLines: [`${street}`, `${locality}, ${city}`],
      directionsLabel: lang === "en" ? "Get directions" : lang === "mr" ? "दिशा दाखवा" : "रास्ता देखें",
      mapTitle: `${name}, ${place}`,
      formTitle: cta,
      formIntro: lang === "en" ? "Send a note. We reply on WhatsApp." : lang === "mr" ? "निरोप पाठवा. आम्ही व्हॉट्सअॅपवर उत्तर देतो." : "नोट भेजें। हम व्हाट्सऐप पर जवाब देते हैं।",
      formDateLabel: lang === "en" ? "Date" : lang === "mr" ? "तारीख" : "तारीख",
      formGuestsLabel: lang === "en" ? "How many people" : lang === "mr" ? "किती जण" : "कितने लोग",
      footerBlurb: tagline,
      whatsappMessage:
        lang === "en"
          ? `Hello ${name}, I would like to enquire.`
          : lang === "mr"
            ? `नमस्कार ${name}, मला चौकशी करायची आहे.`
            : `नमस्ते ${name}, मुझे पूछताछ करनी है।`,
    },
    points: point,
    items,
    reviews: quotes,
    category: lang === "en" ? "Offers" : lang === "mr" ? "सेवा" : "सेवाएँ",
  };
}
