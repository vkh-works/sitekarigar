import { themes } from "./themes.mjs";
import { shiftsOf } from "./hours.mjs";

const DAY = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

function absolute(url, path) {
  return new URL(path, url.endsWith("/") ? url : `${url}/`).href;
}

export function buildSchema(site) {
  const theme = themes[site.type];
  const address = site.contact.address;
  const openingHoursSpecification = [];
  for (const row of site.hours || []) {
    for (const shift of shiftsOf(row)) {
      openingHoursSpecification.push({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: DAY[row.day],
        opens: shift.open,
        closes: shift.close,
      });
    }
  }

  const specific = site.schema?.type || theme.schemaType;
  const sameAs = [site.contact.instagramUrl, site.contact.reviewsUrl].filter(Boolean);

  const data = {
    "@context": "https://schema.org",
    "@type": specific === "LocalBusiness" ? "LocalBusiness" : ["LocalBusiness", specific],
    name: site.i18n.en.name,
    description: site.seo.description,
    url: site.url,
    telephone: site.contact.phoneE164,
    email: site.contact.email,
    image: site.media?.hero ? [absolute(site.url, site.media.hero.src)] : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: address.street,
      addressLocality: address.locality,
      addressRegion: address.region,
      postalCode: address.postalCode,
      addressCountry: address.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: address.lat,
      longitude: address.lng,
    },
    openingHoursSpecification: openingHoursSpecification.length ? openingHoursSpecification : undefined,
    hasMap: site.contact.directionsUrl,
    areaServed: {
      "@type": "City",
      name: address.city,
    },
    priceRange: site.schema?.priceRange,
    servesCuisine: site.schema?.servesCuisine,
    maximumAttendeeCapacity: site.schema?.maximumAttendeeCapacity,
    acceptsReservations: site.type === "restaurant" ? true : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    aggregateRating: site.rating
      ? {
          "@type": "AggregateRating",
          ratingValue: site.rating.value,
          reviewCount: site.rating.count,
          bestRating: 5,
        }
      : undefined,
  };

  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value != null && value !== "" && !(Array.isArray(value) && value.length === 0)),
  );
}
