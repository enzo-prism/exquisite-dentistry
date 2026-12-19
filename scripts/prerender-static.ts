import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { TreatmentPilotBody } from '../src/components/treatments/HydratedTreatmentPilot';
import { TWO_FRONT_VENEERS } from '../src/data/twoFrontVeneers';
import { singleToothVeneer } from '../src/data/singleToothVeneer';
import { directorySections } from '../src/utils/siteDirectory';
import { serviceCategories } from '../src/data/services';
import { PRACTICE_FACTS } from '../src/data/practiceFacts';
import { getTreatmentCostAnswer } from '../src/data/treatmentPricing';
import { toMeta, buildSeoTitle } from '../src/utils/seoText';
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { servicePageConfigs, type ServicePageConfig } from "../src/data/servicePages";
import { locationPageConfigs, type LocationPageConfig } from "../src/data/locationPages";
import {
  FRONT_TEETH_COMPARISON,
  FRONT_TEETH_FAQS,
  SAME_DAY_FAQS,
  ABOUT_CREDENTIALS,
  ABOUT_PHILOSOPHY,
  COSMETIC_FAQS,
  COSMETIC_PILLARS,
  COSMETIC_SMILE_PATHS,
  EMERGENCY_FAQS,
  EMERGENCY_RAPID_RESPONSE,
  EMERGENCY_TYPES,
  INVISALIGN_BENEFITS,
  INVISALIGN_FAQS,
  INVISALIGN_MILESTONES,
  WHITENING_FAQS,
  WHITENING_PROGRAMS
} from "../src/data/treatmentPageContent";
import { sanitizeBlogHtml } from "../src/utils/blogContent";
import { getBlogPostIsoDate, getBlogPostModifiedDateTime, getPublishedPosts, type BlogPost } from "../src/data/blogPosts";
import { transformationStories } from "../src/data/transformationStories";
import { getRouteMetadata, ROUTE_METADATA } from "../src/constants/metadata";
import { isLegacyVeneersPath } from "../src/constants/legacyVeneers";
import { VIDEO_HERO_POSTERS_BY_ROUTE } from "../src/components/video-hero/route-posters";
import { generateResponsiveImageUrls } from "../src/utils/imageOptimization";
import {
  MASTER_BUSINESS_ENTITY,
  MASTER_DOCTOR_ENTITY,
  WEBSITE_ENTITY,
  createBreadcrumbSchema,
  createBlogPostingSchema,
  createFAQSchema,
  createMedicalProcedureSchema,
  createVideoObjectSchema,
  createWebPageSchema
} from "../src/utils/centralizedSchemas";
import {
  DENTAL_IMPLANTS_HUB_INTRO_PARAGRAPHS,
  DENTAL_IMPLANTS_HUB_SECTIONS,
  DENTAL_IMPLANTS_HUB_SUPPORTING_LINKS
} from "../src/data/dental-implants-hub";
import {
  CULVER_CITY_TEETH_WHITENING_HUB_SECTIONS,
  CULVER_CITY_TEETH_WHITENING_INTRO_PARAGRAPHS,
  CULVER_CITY_TEETH_WHITENING_SUPPORTING_LINKS
} from "../src/data/culver-city-teeth-whitening-hub";
import {
  ZOOM_WHITENING_HUB_INTRO_PARAGRAPHS,
  ZOOM_WHITENING_HUB_SECTIONS,
  ZOOM_WHITENING_REFERENCES,
  ZOOM_WHITENING_SUPPORTING_LINKS
} from "../src/data/zoom-whitening-hub";
import {
  SMILE_MAKEOVER_HUB_INTRO_PARAGRAPHS,
  SMILE_MAKEOVER_HUB_SECTIONS,
  SMILE_MAKEOVER_HUB_SUPPORTING_LINKS,
  SMILE_MAKEOVER_REFERENCES
} from "../src/data/smile-makeover-hub";
import {
  INVISALIGN_BEVERLY_HILLS_HUB_INTRO_PARAGRAPHS,
  INVISALIGN_BEVERLY_HILLS_HUB_SECTIONS,
  INVISALIGN_BEVERLY_HILLS_REFERENCES,
  INVISALIGN_BEVERLY_HILLS_SUPPORTING_LINKS
} from "../src/data/invisalign-beverly-hills-hub";
import {
  ADDRESS,
  BUSINESS_HOURS,
  PHONE_NUMBER_DISPLAY,
  PHONE_NUMBER_E164
} from "../src/constants/contact";
import { CHERRY_CREDIT_REPORTING_DISCLOSURE } from "../src/constants/cherry";
import { GOOGLE_MAPS_SHORT_URL, INSURANCE_PATH, SCHEDULING_URL } from "../src/constants/urls";
import { faqs } from "../src/data/faqs";
import { reviewArchive } from "../src/data/reviewArchive";
import { VIDEO_TESTIMONIALS } from "../src/components/video-hero/video-constants";
import { ZOOM_WHITENING_FAQS } from "../src/data/zoomWhitening";
import { INVISALIGN_COST_FAQS } from "../src/data/invisalign-cost-faqs";
import { DENTAL_IMPLANTS_COST_FAQS } from "../src/data/dental-implants-cost-faqs";
import { TEETH_WHITENING_COST_FAQS } from "../src/data/teeth-whitening-cost-faqs";
import { VENEERS_COST_FAQS } from "../src/data/veneers-cost-faqs";
import { DENTAL_IMPLANT_FAQS } from "../src/data/dental-implants-faqs";
import { CULVER_CITY_TEETH_WHITENING_FAQS } from "../src/data/culver-city-teeth-whitening-faqs";
import { SMILE_MAKEOVER_LOS_ANGELES_FAQS } from "../src/data/smile-makeover-los-angeles-faqs";
import { INVISALIGN_BEVERLY_HILLS_FAQS } from "../src/data/invisalign-beverly-hills-faqs";
import {
  HOMEPAGE_INSURANCE_PANELS,
  INSURANCE_HERO_HEADLINE,
  INSURANCE_HERO_HOOK,
  INSURANCE_NETWORK_LIST,
  INSURANCE_PAGE_FAQS,
  INSURANCE_PAYMENT_SUMMARY,
  INSURANCE_VERIFICATION_DISCLAIMER,
  INSURANCE_VERIFICATION_PRIVACY_NOTE,
  INSURANCE_VERIFY_PATH
} from "../src/data/insurance";

export type StaticLink = { label: string; href: string };
export type StaticRouteSection = {
  id?: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Rendered as an h3 + paragraph per item (benefits, steps, callouts). */
  items?: Array<{ title: string; description: string }>;
  links?: StaticLink[];
};
export type StaticRoute = {
  path: string;
  title: string;
  description: string;
  h1: string;
  paragraphs: string[];
  sections?: StaticRouteSection[];
  faqItems?: Array<{ question: string; answer: string }>;
  faqHeading?: string;
  links: StaticLink[];
  ogImage?: string;
  ogType?: "website" | "article";
  robots?: string;
  searchable?: boolean;
  blogPost?: {
    articleHtml?: string;
    headline: string;
    authorName: string;
    datePublished?: string;
    dateModified?: string;
    image?: string;
    keywords?: string[];
  };
  video?: {
    name: string;
    description: string;
    contentUrl: string;
    thumbnailUrl?: string;
    embedUrl?: string;
    uploadDate?: string;
    duration?: string;
  };
};

const DIST_DIR = path.resolve("dist");
const TEMPLATE_PATH = path.join(DIST_DIR, "index.html");
const SCHEMA_ORG_CONTEXT = "https://schema.org";
const CANONICAL_BASE = "https://exquisitedentistryla.com";
const DEFAULT_OG_IMAGE = `${CANONICAL_BASE}/lovable-uploads/dr-aguil-banner-2024-m.webp`;
const OG_SITE_NAME = "Exquisite Dentistry";
const OG_LOCALE = "en_US";

const toAbsoluteUrl = (value?: string): string => {
  const raw = (value || "").trim();
  if (!raw) return "";

  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return `${CANONICAL_BASE}${raw}`;
  return `${CANONICAL_BASE}/${raw}`;
};

export const defaultNavLinks: StaticLink[] = [
  { label: "Dental Implants", href: "/dental-implants" },
  { label: "Porcelain Veneers", href: "/veneers" },
  { label: "Beverly Hills Dentist", href: "/beverly-hills-dentist" },
  { label: "Smile Gallery", href: "/smile-gallery" },
  { label: "Schedule Consultation", href: "/schedule-consultation" },
  { label: "Insurance Accepted", href: "/insurance" },
  { label: "Services", href: "/services" },
  { label: "Locations", href: "/locations/" },
  { label: "About Dr. Aguil", href: "/about" },
  { label: "Team Excellence", href: "/why-us/team-excellence" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "Contact", href: "/contact" },
  { label: "Blog", href: "/blog" },
];

const CORE_SERVICES_LINKS: StaticLink[] = [
  { label: "Emergency Dentist", href: "/emergency-dentist" },
  { label: "Invisalign", href: "/invisalign" },
  { label: "Teeth Whitening", href: "/teeth-whitening" },
  { label: "Zoom Whitening", href: "/zoom-whitening" },
  { label: "Front Teeth Veneers", href: "/veneers/front-teeth-veneers-los-angeles" }
];

const EVENT_LINKS: StaticLink[] = [
  { label: "Wedding Smiles", href: "/wedding" },
  { label: "Graduation Ready", href: "/graduation" }
];

const LOCATION_LINKS: StaticLink[] = [
  { label: "Miracle Mile Dentist", href: "/miracle-mile-dentist" },
  { label: "Larchmont Dentist", href: "/larchmont-dentist" },
  { label: "Hancock Park Dentist", href: "/hancock-park-dentist" },
  { label: "Mid-Wilshire Dentist", href: "/mid-wilshire-dentist" },
  { label: "Koreatown Dentist", href: "/koreatown-dentist" },
  { label: "Fairfax District Dentist", href: "/fairfax-district-dentist" },
  { label: "90048 Dentist", href: "/90048-dentist" },
  { label: "Bel Air Dentist", href: "/bel-air-dentist" },
  { label: "Melrose Dentist", href: "/melrose-dentist" },
  { label: "West Hollywood Dentist", href: "/west-hollywood-dentist" },
  { label: "Westwood Dentist", href: "/westwood-dentist" }
];

const VENEER_BLOG_LINKS: StaticLink[] = [
  {
    label: "Veneers vs Bonding",
    href: "/blog/dental-veneers-vs-bonding-a-comprehensive-comparison-for-your-smile-makeover"
  },
  { label: "Veneers vs Crowns", href: "/blog/dental-veneers-vs-crowns" },
  { label: "Do Veneers Require Surgery?", href: "/blog/do-you-need-surgery-for-dental-veneers-answered" }
];

// The veneers cluster's own pages. Previously every veneers route linked out to
// VENEER_BLOG_LINKS and the generic nav only, so in the crawlable HTML the pillar
// and its children were never linked to each other — Search Console listed the
// sitemap as the only referring URL for /veneers/cost-los-angeles/. Pillar first:
// it is the head-term target ("dental veneers los angeles") and needs the equity.
const VENEER_PILLAR_LINK: StaticLink = {
  label: "Dental Veneers in Los Angeles",
  href: "/veneers/"
};

const VENEER_CLUSTER_LINKS: StaticLink[] = [
  VENEER_PILLAR_LINK,
  { label: "Veneers Cost in Los Angeles", href: "/veneers/cost-los-angeles/" },
  { label: "Front Teeth Veneers (2 to 4 Teeth)", href: "/veneers/front-teeth-veneers-los-angeles/" },
  { label: "Cost of 2 Front Teeth Veneers", href: "/veneers/2-front-teeth-veneers-cost-los-angeles/" },
  { label: "Single Tooth Veneer", href: "/veneers/1-tooth-veneer-los-angeles/" }
];

const WEDDING_BLOG_LINKS: StaticLink[] = [
  { label: "Wedding Smile Tips", href: "/blog/how-to-maintain-the-perfect-wedding-smile" }
];

const ORAL_HEALTH_BLOG_LINKS: StaticLink[] = [
  {
    label: "Oral Cancer Risk for Female Smokers",
    href: "/blog/female-smokers-high-risk-oral-cancer-dangers"
  }
];

export const manualPages: StaticRoute[] = [
  {
    path: "/lp/chatgpt",
    title: "Cosmetic & Veneer Consultation in Los Angeles",
    description:
      "Request a cosmetic or porcelain veneer consultation with Dr. Alexie Aguil at Exquisite Dentistry in Los Angeles.",
    h1: "Explore your smile options with Dr. Aguil.",
    paragraphs: [
      "Considering porcelain veneers or cosmetic dentistry? Meet Dr. Alexie Aguil in Los Angeles, discuss your goals, and understand your options before deciding on treatment.",
    ],
    sections: [
      {
        heading: "Request your consultation",
        paragraphs: [
          "Only name and email are required for the online consultation request. Our team will follow up to help arrange a time with Dr. Aguil.",
          `If the online form is unavailable, call ${PHONE_NUMBER_DISPLAY} to request a consultation.`,
          `Visit us at ${ADDRESS}. Ask the team about consultation fees before booking.`,
          "Submitting a request does not book an appointment. Your appointment is confirmed after you arrange a time with the team.",
          "Please do not include symptoms, medical history, insurance details, or other health information in this initial request.",
        ],
        links: [
          { label: `Call ${PHONE_NUMBER_DISPLAY}`, href: `tel:${PHONE_NUMBER_E164}` },
          { label: "Contact Exquisite Dentistry", href: "/contact/" },
        ],
      },
      {
        heading: "Clear information, at your pace.",
        paragraphs: [
          "Cosmetic dentistry is personal. The first visit is an opportunity to explain what you are considering, ask questions, and understand what an examination may show before deciding on treatment.",
        ],
        bullets: [
          "Our team contacts you to discuss available consultation times.",
          "You meet with Dr. Aguil and review options after an in-person evaluation.",
          "If you choose to continue, the team explains timing, fees, and next steps.",
        ],
      },
    ],
    faqItems: [
      {
        question: "Do I need to know which treatment I want?",
        answer: "No. Choose “Not sure yet” and use your consultation to discuss your goals. An in-person evaluation helps determine which options may be appropriate.",
      },
      {
        question: "Does this request book an appointment?",
        answer: "The team will contact you to discuss available times. Your appointment is confirmed after you arrange a time with the team.",
      },
      {
        question: "What will the consultation cost?",
        answer: "Ask the team about consultation fees when scheduling, before you book your visit.",
      },
    ],
    links: [],
    ogImage: "/lovable-uploads/chatgpt-ads/dr-aguil-office-square-1200.jpg",
    robots: "noindex,nofollow,noarchive",
    searchable: false,
  },
  {
    path: "/",
    title: getRouteMetadata("/").title,
    description: getRouteMetadata("/").description,
    h1: "Los Angeles Dentist",
    paragraphs: [
      "Exams, cleanings, and urgent dental visits on Wilshire Boulevard with Dr. Alexie Aguil. Explore porcelain veneers, Invisalign, and smile makeovers when you’re ready.",
    ],
    sections: [
      {
        id: "most-requested",
        heading: "Most Requested",
        paragraphs: [
          "Find routine dental care, same-day visits when available, and cosmetic dentistry.",
        ],
        links: [
          { label: "Teeth Cleaning", href: "/teeth-cleaning" },
          { label: "Same-Day Dentist", href: "/same-day-dentist" },
          { label: "Verify PPO Benefits", href: "/insurance" },
          { label: "Dental Implants", href: "/dental-implants" },
          { label: "Porcelain Veneers", href: "/veneers" },
          { label: "Beverly Hills Dentist", href: "/beverly-hills-dentist" },
          { label: "Smile Gallery", href: "/smile-gallery" },
          { label: "Schedule Consultation", href: "/schedule-consultation" },
        ],
      },
      {
        // Mirrors HomepageDoctorProof.
        id: "meet-dr-aguil",
        heading: "Meet Dr. Alexie Aguil",
        paragraphs: [
          "Discuss your goals and compare treatment options in an unhurried consultation. Dr. Aguil starts with digital scans and a conversation about what you want to change, so the final result feels like you, not a template.",
        ],
        bullets: [...ABOUT_CREDENTIALS],
        links: [{ label: "About Dr. Aguil", href: "/about" }],
      },
      {
        // Mirrors InsurancePaymentBand.
        id: "insurance-and-payment",
        heading: "Insurance and Payment Options",
        items: HOMEPAGE_INSURANCE_PANELS.map(({ title, description }) => ({ title, description })),
        links: [
          { label: "Dental Insurance", href: "/insurance" },
          { label: "Payment Plans", href: "/payment-plans" },
          { label: "Patient Reviews", href: "/testimonials" },
        ],
      },
    ],
    links: [...CORE_SERVICES_LINKS, ...EVENT_LINKS, ...LOCATION_LINKS, ...defaultNavLinks],
  },
  {
    path: "/about",
    title: getRouteMetadata("/about").title,
    description: getRouteMetadata("/about").description,
    h1: "Meet Dr. Alexie Aguil",
    paragraphs: [
      "Dr. Alexie Aguil leads Exquisite Dentistry on Wilshire Boulevard in Los Angeles, where the practice has cared for patients since 2006. He provides general, cosmetic, and restorative dentistry, from exams and cleanings to porcelain veneers, Invisalign, and dental implants.",
    ],
    sections: [
      { id: "credentials", heading: "Credentials", bullets: [...ABOUT_CREDENTIALS] },
      {
        id: "philosophy",
        heading: "How Dr. Aguil Approaches Care",
        items: ABOUT_PHILOSOPHY.map(({ title, body }) => ({ title, description: body })),
      },
    ],
    links: [{ label: "Tour Our Dental Studio", href: "/tour/" }, ...LOCATION_LINKS, ...defaultNavLinks],
  },
  {
    path: "/why-us/team-excellence",
    title: getRouteMetadata("/why-us/team-excellence").title,
    description: getRouteMetadata("/why-us/team-excellence").description,
    h1: "Team Excellence",
    paragraphs: [
      "Dr. Alexie Aguil and the Exquisite Dentistry team pair careful treatment planning with a calm setting, clear explanations, and thoughtful follow-through.",
      "Dr. Aguil is a UCLA School of Dentistry graduate with more than a decade of experience in cosmetic and restorative dentistry.",
    ],
    sections: [
      {
        heading: "Clinical Leadership",
        bullets: [
          "UCLA School of Dentistry graduate",
          "Invisalign Lifetime Achievement Award provider",
          "Member of the American Academy of Cosmetic Dentistry",
        ],
      },
      {
        heading: "Reviews That Mention the Team",
        paragraphs: ["Selected from the written reviews already published on this site."],
        bullets: reviewArchive
          .filter((review) => /staff|team|hygienist|reception|dr\.?\s|doctor/i.test(review.quote || ""))
          .slice(0, 6)
          .map((review) => `${review.name} (${review.rating}/5): ${review.quote}`),
      },
    ],
    links: defaultNavLinks,
  },
  {
    path: "/services",
    title: getRouteMetadata("/services").title,
    description: getRouteMetadata("/services").description,
    h1: "General & Cosmetic Dentistry in Los Angeles",
    paragraphs: [getRouteMetadata("/services").description],
    sections: serviceCategories.map(category => ({
      id: category.id,
      heading: category.title,
      paragraphs: [category.description],
      items: category.treatments.map(({ name, details }) => ({ title: name, description: details })),
      links: category.treatments.flatMap(treatment => treatment.hasDetailPage && treatment.slug
        ? [{ label: treatment.ctaLabel || treatment.name, href: treatment.slug }]
        : []),
    })),
    links: [
      { label: "Exams and Cleanings", href: "/teeth-cleaning/" },
      { label: "Same-Day Dental Care", href: "/same-day-dentist/" },
      { label: "Check PPO Benefits", href: "/insurance/" },
      { label: "Schedule a Visit", href: "/schedule-consultation/" },
      { label: "Explore iTero 3D Scanning", href: "/itero-scanner/" },
      ...CORE_SERVICES_LINKS,
      ...EVENT_LINKS,
      ...defaultNavLinks,
    ],
  },
  {
    path: "/locations",
    title: getRouteMetadata("/locations").title,
    description: getRouteMetadata("/locations").description,
    h1: "Locations",
    paragraphs: [
      "Our Wilshire Blvd Los Angeles studio is a quick drive from Beverly Hills and nearby neighborhoods. Explore location pages below to find concierge dental care and popular services by area.",
    ],
    sections: [
      {
        heading: "Service Areas",
        links: [
          { label: "Beverly Hills Dentist", href: "/beverly-hills-dentist" },
          { label: "West Hollywood Dentist", href: "/west-hollywood-dentist" },
          { label: "Culver City Dentist", href: "/culver-city-dentist" },
          { label: "West LA Dentist", href: "/west-la-dentist" },
          { label: "Bel Air Dentist", href: "/bel-air-dentist" },
          { label: "90048 Dentist", href: "/90048-dentist" },
          { label: "Melrose Dentist", href: "/melrose-dentist" },
          { label: "Westwood Dentist", href: "/westwood-dentist" }
        ]
      }
    ],
    links: [...VENEER_BLOG_LINKS, ...EVENT_LINKS, ...CORE_SERVICES_LINKS, ...defaultNavLinks],
  },
  {
    path: "/veneers",
    title: getRouteMetadata("/veneers").title,
    description: getRouteMetadata("/veneers").description,
    h1: "Dental Veneers in Los Angeles",
    paragraphs: [
      "Porcelain and composite veneers are thin shells bonded to the front of the teeth to adjust shape, color, and minor alignment. Dr. Alexie Aguil plans each case tooth by tooth, using conservative preparation to keep as much natural enamel as possible.",
      "We review the veneer count, shade, and sequence with you before any work begins, whether the plan covers a single tooth, the front two to four, or a wider set.",
      getTreatmentCostAnswer('porcelainVeneer'),
    ],
    links: [
      ...VENEER_CLUSTER_LINKS.filter((link) => link.href !== "/veneers/"),
      ...CORE_SERVICES_LINKS.filter((link) => link.href !== "/invisalign"),
      ...EVENT_LINKS,
      ...defaultNavLinks
    ],
  },
  {
    path: "/invisalign",
    title: getRouteMetadata("/invisalign").title,
    description: getRouteMetadata("/invisalign").description,
    h1: "Invisalign® Clear Aligners",
    paragraphs: [
      "Discreet, digitally guided smile alignment tailored to Los Angeles lifestyles.",
      getTreatmentCostAnswer("invisalign"),
    ],
    sections: [
      { id: "benefits", heading: "Why Patients Choose Invisalign", items: INVISALIGN_BENEFITS.map(({ title, description }) => ({ title, description })) },
      {
        id: "timeline",
        heading: "Your Invisalign Timeline",
        items: INVISALIGN_MILESTONES.map(({ step, title, description }) => ({ title: `${step}: ${title}`, description })),
      },
    ],
    faqItems: INVISALIGN_FAQS.map(({ question, answer }) => ({ question, answer })),
    faqHeading: "Invisalign FAQs",
    links: [
      { label: "Invisalign Cost Guide", href: "/invisalign/cost-los-angeles/" },
      ...VENEER_BLOG_LINKS,
      ...CORE_SERVICES_LINKS,
      ...EVENT_LINKS,
      ...defaultNavLinks,
    ],
  },
  {
    path: "/teeth-whitening",
    title: getRouteMetadata("/teeth-whitening").title,
    description: getRouteMetadata("/teeth-whitening").description,
    h1: "Teeth Whitening Los Angeles",
    paragraphs: [
      "Professional teeth whitening in Los Angeles can remove common coffee, tea, and wine stains while keeping comfort and enamel health in focus.",
      "Explore in-office Zoom whitening, custom take-home options, and hybrid maintenance plans tailored to your timeline and sensitivity level.",
      getTreatmentCostAnswer("whitening"),
    ],
    sections: [
      { id: "programs", heading: "Teeth Whitening Options", items: WHITENING_PROGRAMS.map(({ title, description }) => ({ title, description })) },
    ],
    faqItems: WHITENING_FAQS.map(({ question, answer }) => ({ question, answer })),
    faqHeading: "Teeth Whitening FAQs",
    links: [
      { label: "Teeth Whitening Cost Guide", href: "/teeth-whitening/cost-los-angeles/" },
      ...CORE_SERVICES_LINKS.filter((link) => link.href !== "/teeth-whitening"),
      ...EVENT_LINKS,
      { label: "Zoom Whitening", href: "/zoom-whitening" },
      ...defaultNavLinks
    ],
  },
  {
    path: "/culver-city-teeth-whitening",
    title: getRouteMetadata("/culver-city-teeth-whitening").title,
    description: getRouteMetadata("/culver-city-teeth-whitening").description,
    h1: "Culver City Teeth Whitening",
    paragraphs: [...CULVER_CITY_TEETH_WHITENING_INTRO_PARAGRAPHS],
    sections: CULVER_CITY_TEETH_WHITENING_HUB_SECTIONS,
    faqItems: CULVER_CITY_TEETH_WHITENING_FAQS.map(({ question, answer }) => ({ question, answer })),
    links: [...CULVER_CITY_TEETH_WHITENING_SUPPORTING_LINKS, ...defaultNavLinks],
  },
  {
    path: "/zoom-whitening",
    title: getRouteMetadata("/zoom-whitening").title,
    description: getRouteMetadata("/zoom-whitening").description,
    h1: "Zoom Whitening in Los Angeles",
    paragraphs: [...ZOOM_WHITENING_HUB_INTRO_PARAGRAPHS],
    sections: [
      ...ZOOM_WHITENING_HUB_SECTIONS,
      {
        id: "references",
        heading: "References",
        links: [...ZOOM_WHITENING_REFERENCES]
      }
    ],
    faqItems: ZOOM_WHITENING_FAQS.map(({ question, answer }) => ({ question, answer })),
    links: [...ZOOM_WHITENING_SUPPORTING_LINKS, ...defaultNavLinks],
  },
  {
    path: "/dental-implants",
    title: getRouteMetadata("/dental-implants").title,
    description: getRouteMetadata("/dental-implants").description,
    h1: "Dental Implants in Los Angeles",
    paragraphs: [...DENTAL_IMPLANTS_HUB_INTRO_PARAGRAPHS],
    sections: DENTAL_IMPLANTS_HUB_SECTIONS,
    faqItems: DENTAL_IMPLANT_FAQS.map(({ question, answer }) => ({ question, answer })),
    links: [
      { label: "Dental Implants Cost Guide", href: "/dental-implants/cost-los-angeles/" },
      ...DENTAL_IMPLANTS_HUB_SUPPORTING_LINKS,
      ...CORE_SERVICES_LINKS,
      ...EVENT_LINKS,
      ...defaultNavLinks,
    ],
  },
  {
    path: "/smile-makeover-los-angeles",
    title: getRouteMetadata("/smile-makeover-los-angeles").title,
    description: getRouteMetadata("/smile-makeover-los-angeles").description,
    h1: "Smile Makeover Los Angeles",
    paragraphs: [...SMILE_MAKEOVER_HUB_INTRO_PARAGRAPHS],
    sections: [
      {
        id: "on-this-page",
        heading: "On this page",
        links: [
          { label: "Options", href: "#options" },
          { label: "Planning process", href: "#process" },
          { label: "Timeline", href: "#timeline" },
          { label: "Cost factors", href: "#cost" },
          { label: "Natural results", href: "#natural-results" },
          { label: "Maintenance", href: "#maintenance" },
          { label: "Location & hours", href: "#location" },
          { label: "FAQs", href: "#faqs" },
          { label: "References", href: "#references" }
        ]
      },
      ...SMILE_MAKEOVER_HUB_SECTIONS,
      {
        id: "references",
        heading: "References",
        links: [...SMILE_MAKEOVER_REFERENCES]
      }
    ],
    faqItems: SMILE_MAKEOVER_LOS_ANGELES_FAQS.map(({ question, answer }) => ({ question, answer })),
    links: [
      ...SMILE_MAKEOVER_HUB_SUPPORTING_LINKS,
      ...VENEER_BLOG_LINKS,
      ...EVENT_LINKS,
      ...defaultNavLinks
    ],
  },
  {
    path: "/invisalign-beverly-hills",
    title: getRouteMetadata("/invisalign-beverly-hills").title,
    description: getRouteMetadata("/invisalign-beverly-hills").description,
    h1: "Invisalign Beverly Hills",
    paragraphs: [...INVISALIGN_BEVERLY_HILLS_HUB_INTRO_PARAGRAPHS],
    sections: [
      {
        id: "on-this-page",
        heading: "On this page",
        links: [
          { label: "Benefits", href: "#benefits" },
          { label: "Candidacy", href: "#candidacy" },
          { label: "Process", href: "#process" },
          { label: "Attachments & refinements", href: "#attachments" },
          { label: "Appointments", href: "#visits" },
          { label: "Timeline", href: "#timeline" },
          { label: "Cost factors", href: "#cost" },
          { label: "After Invisalign", href: "#finishing" },
          { label: "Location & hours", href: "#location" },
          { label: "FAQs", href: "#faqs" },
          { label: "References", href: "#references" }
        ]
      },
      ...INVISALIGN_BEVERLY_HILLS_HUB_SECTIONS,
      {
        id: "references",
        heading: "References",
        links: [...INVISALIGN_BEVERLY_HILLS_REFERENCES]
      }
    ],
    faqItems: INVISALIGN_BEVERLY_HILLS_FAQS.map(({ question, answer }) => ({ question, answer })),
    links: [...INVISALIGN_BEVERLY_HILLS_SUPPORTING_LINKS, ...defaultNavLinks],
  },
  {
    path: "/cosmetic-dentistry",
    title: getRouteMetadata("/cosmetic-dentistry").title,
    description: getRouteMetadata("/cosmetic-dentistry").description,
    h1: "Cosmetic Dentist in Los Angeles",
    paragraphs: [
      "Veneers, whitening, bonding, and Invisalign, planned and finished to look natural.",
      "Dr. Alexie Aguil works case by case rather than from a set package, so the plan matches what you actually want changed.",
      getTreatmentCostAnswer("cosmeticConsultation"),
    ],
    sections: [
      { id: "approach", heading: "How We Plan Cosmetic Treatment", items: COSMETIC_PILLARS.map(({ title, description }) => ({ title, description })) },
      { id: "smile-paths", heading: "Ways to Improve Your Smile", items: COSMETIC_SMILE_PATHS.map(({ name, details }) => ({ title: name, description: details })) },
    ],
    faqItems: COSMETIC_FAQS.map(({ question, answer }) => ({ question, answer })),
    faqHeading: "Cosmetic Dentistry FAQs",
    links: [
      ...CORE_SERVICES_LINKS.filter((link) => link.href !== "/emergency-dentist"),
      ...EVENT_LINKS,
      ...defaultNavLinks
    ],
  },
  {
    path: "/emergency-dentist",
    title: getRouteMetadata("/emergency-dentist").title,
    description: getRouteMetadata("/emergency-dentist").description,
    h1: "Emergency Dentist Los Angeles",
    paragraphs: [
      PRACTICE_FACTS.emergencyAvailability,
      getTreatmentCostAnswer("emergencyExam"),
    ],
    sections: [
      { id: "how-we-help", heading: "How We Help With Urgent Dental Problems", items: EMERGENCY_RAPID_RESPONSE.map(({ title, description }) => ({ title, description })) },
      { id: "emergency-types", heading: "Common Dental Emergencies", items: EMERGENCY_TYPES.map(({ heading, details }) => ({ title: heading, description: details })) },
    ],
    faqItems: EMERGENCY_FAQS.map(({ question, answer }) => ({ question, answer })),
    faqHeading: "Emergency Dentistry FAQs",
    links: [{ label: "Same-Day Dentist", href: "/same-day-dentist" }, ...defaultNavLinks],
  },
  {
    path: "/contact",
    title: getRouteMetadata("/contact").title,
    description: getRouteMetadata("/contact").description,
    h1: "Contact Us",
    paragraphs: [
      "We're here to answer your questions and help you schedule your appointment with Dr. Alexie Aguil.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/schedule-consultation",
    title: getRouteMetadata("/schedule-consultation").title,
    description: getRouteMetadata("/schedule-consultation").description,
    h1: "Schedule Consultation",
    paragraphs: [
      "Planning porcelain veneers or dental implants near Beverly Hills? Use this page to book time with our team at Exquisite Dentistry on Wilshire Blvd in Los Angeles.",
    ],
    sections: [
      {
        id: "book-online",
        heading: "Book Online",
        paragraphs: [
          "Use our online scheduler to request a consultation. Prefer to speak with someone first? Call our office and we’ll help you find a time that fits your schedule.",
        ],
        links: [
          { label: "Book Online", href: SCHEDULING_URL },
          { label: `Call ${PHONE_NUMBER_DISPLAY}`, href: `tel:${PHONE_NUMBER_E164}` },
        ],
      },
    ],
    links: defaultNavLinks,
  },
  {
    path: "/payment-plans",
    title: getRouteMetadata("/payment-plans").title,
    description: getRouteMetadata("/payment-plans").description,
    h1: "Dental Payment Plans Los Angeles",
    paragraphs: [
      "Use this page if you want to understand possible monthly payment options before deciding whether to move forward with treatment.",
      "Cherry may be helpful if you are considering veneers, Invisalign, implants, whitening, or a larger smile plan and want the budget side to feel clearer before or after your consultation.",
      CHERRY_CREDIT_REPORTING_DISCLOSURE,
    ],
    sections: [
      {
        id: "financing-options",
        heading: "Financing Options",
        paragraphs: [
          "Cherry can help eligible patients review financing options for cosmetic and restorative dental treatment. If you are not sure what amount to review or whether financing makes sense for your situation, our team can help you talk through the next step.",
          CHERRY_CREDIT_REPORTING_DISCLOSURE,
        ],
        links: [
          { label: "Schedule Consultation", href: "/schedule-consultation" },
          { label: `Call ${PHONE_NUMBER_DISPLAY}`, href: `tel:${PHONE_NUMBER_E164}` },
        ],
      },
      {
        heading: "Will Checking Cherry Options Affect My Credit Score?",
        paragraphs: [
          CHERRY_CREDIT_REPORTING_DISCLOSURE,
        ],
      },
    ],
    links: defaultNavLinks,
  },
  {
    path: "/insurance",
    title: getRouteMetadata("/insurance").title,
    description: getRouteMetadata("/insurance").description,
    h1: INSURANCE_HERO_HEADLINE,
    paragraphs: [
      INSURANCE_HERO_HOOK,
      "Start with your PPO benefits. Use Cherry only if a balance remains.",
      "Exquisite Dentistry works with many major PPO dental insurance plans and PPO networks. If you do not see your carrier listed, contact us so we can verify your plan before treatment.",
      `PPO network relationships include ${INSURANCE_NETWORK_LIST}. We are preparing to support additional PPO access through the Zealous Network.`,
      INSURANCE_VERIFICATION_DISCLAIMER,
      INSURANCE_VERIFICATION_PRIVACY_NOTE,
    ],
    sections: [
      {
        heading: "How PPO Insurance Works at Exquisite Dentistry",
        bullets: [
          "Send your carrier, plan name, and basic contact information",
          "Our team reviews whether eligible PPO benefits may apply",
          "Some carrier directories may not show every participating PPO network pathway",
          "Use Cherry financing only if insurance leaves a balance and monthly payments would help",
        ],
        links: [
          { label: "Verify My Benefits", href: INSURANCE_VERIFY_PATH },
          { label: "Cherry Financing", href: "/payment-plans/" },
        ],
      },
      {
        heading: "MetLife PPO",
        paragraphs: [
          "We may be able to work with MetLife PPO members through participating PPO billing relationships, including Guardian PPO pathways. Because provider-directory status and billing-network processing can differ, please contact our team so we can verify your specific benefits before treatment.",
        ],
      },
      {
        heading: "Insurance and Financing Can Work Together",
        paragraphs: [
          INSURANCE_PAYMENT_SUMMARY,
        ],
      },
      {
        heading: "Helpful Resources",
        paragraphs: [
          "If veneers are part of the decision, our insurance guide explains how cosmetic treatment, elective treatment, and remaining balances often fit together.",
        ],
        links: [{ label: "Are Veneers Covered by Insurance?", href: "/blog/are-veneers-covered-by-insurance" }],
      },
    ],
    faqItems: [...INSURANCE_PAGE_FAQS],
    links: defaultNavLinks,
  },
  {
    path: "/testimonials",
    title: getRouteMetadata("/testimonials").title,
    description: getRouteMetadata("/testimonials").description,
    h1: "Client Testimonials",
    paragraphs: [
      "See what our clients are saying about their experience at Exquisite Dentistry.",
    ],
    sections: [
      {
        id: "video-reviews",
        heading: "Video Reviews",
        paragraphs: [
          "Patients describing their treatment and results in their own words.",
        ],
        bullets: VIDEO_TESTIMONIALS.map((testimonial) => testimonial.title),
      },
      {
        id: "written-reviews",
        heading: "Written Reviews",
        paragraphs: [
          "Written patient reviews currently published by Exquisite Dentistry.",
        ],
        // The rendered page shows these behind a carousel and theme filters;
        // the static snapshot keeps every review in the crawlable HTML.
        bullets: reviewArchive
          .map((review) => `${review.name} (${review.rating}/5): ${review.quote}`),
      },
    ],
    links: defaultNavLinks,
  },
  {
    path: "/smile-gallery",
    title: getRouteMetadata("/smile-gallery").title,
    description: getRouteMetadata("/smile-gallery").description,
    h1: "Smile Gallery",
    paragraphs: [
      "See the incredible results our patients have achieved with our expert dental care.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/faqs",
    title: getRouteMetadata("/faqs").title,
    description: getRouteMetadata("/faqs").description,
    h1: "Dental FAQs",
    paragraphs: [
      "Get answers about our Los Angeles practice near Beverly Hills: treatment procedures, insurance coverage, and what to expect at your visit.",
    ],
    faqItems: faqs.map(({ question, answer }) => ({ question, answer })),
    faqHeading: "Frequently Asked Questions",
    links: [{ label: "Insurance", href: "/insurance" }, ...defaultNavLinks],
  },
  {
    path: "/blog",
    title: getRouteMetadata("/blog").title,
    description: getRouteMetadata("/blog").description,
    h1: "Expert Dental Insights & Patient Education",
    paragraphs: [
      "Stay informed with the latest in cosmetic dentistry, oral health innovations, and expert guidance from Dr. Alexie Aguil and our Los Angeles dental team near Beverly Hills.",
    ],
    links: [{ label: "Veneer Articles and Care Guides", href: "/veneers/blog/" }, ...defaultNavLinks],
  },
  {
    path: "/tour",
    title: "Dental Studio Tour | Exquisite Dentistry LA",
    description:
      "Take a virtual tour of Exquisite Dentistry in Los Angeles. Explore the studio, modern technology, and comfort-first amenities.",
    h1: "Take a Tour of Our Los Angeles Dental Studio",
    paragraphs: [
      "Step inside Exquisite Dentistry and see how a calm environment and modern technology work together to make every visit feel easier.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/client-experience",
    title: "Comfort-Focused Dentistry in LA | Exquisite Dentistry",
    description:
      "Learn what to expect at Exquisite Dentistry: comfort amenities, gentle care, and a concierge patient experience for cosmetic and restorative dentistry in Los Angeles.",
    h1: "A Comfort‑First Dental Experience",
    paragraphs: [
      "From arrival to aftercare, our team focuses on comfort, clear communication, and treatment plans tailored to your goals.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/veneers/front-teeth-veneers-los-angeles",
    // Scoped to the 2-and-4-tooth long tail this page already ranks page one for.
    // The broad Los Angeles veneer head terms belong to the /veneers/ pillar.
    title: "Two vs. Four Front Teeth Veneers in Los Angeles | Exquisite Dentistry",
    description:
      "Compare two and four front teeth veneers with Dr. Aguil in Los Angeles. See how the teeth beside them affect shape and shade, and what to ask about costs.",
    h1: "Two vs. four front teeth veneers: what changes?",
    paragraphs: [FRONT_TEETH_COMPARISON],
    sections: [{
      heading: "What affects the cost of two or four veneers?",
      paragraphs: [getTreatmentCostAnswer('porcelainVeneer')],
      links: [{ label: "Cost of two front teeth veneers", href: TWO_FRONT_VENEERS.path }],
    }],
    faqItems: FRONT_TEETH_FAQS,
    links: [...VENEER_CLUSTER_LINKS, ...VENEER_BLOG_LINKS, ...EVENT_LINKS, ...CORE_SERVICES_LINKS, ...defaultNavLinks],
  },
  {
    path: "/veneers/cost-los-angeles",
    title: "Veneers Cost in Los Angeles | Exquisite Dentistry",
    description:
      "What changes veneer cost in Los Angeles: materials, treatment scope, quote inclusions, financing, and insurance. Your exact cost follows an evaluation.",
    h1: "Veneers Cost in Los Angeles",
    paragraphs: [
      getTreatmentCostAnswer('porcelainVeneer'),
    ],
    faqItems: VENEERS_COST_FAQS.map(({ question, answer }) => ({ question, answer })),
    links: [...VENEER_CLUSTER_LINKS, ...VENEER_BLOG_LINKS, ...EVENT_LINKS, ...CORE_SERVICES_LINKS, ...defaultNavLinks],
  },
  {
    path: TWO_FRONT_VENEERS.path,
    title: TWO_FRONT_VENEERS.title,
    description: TWO_FRONT_VENEERS.description,
    h1: TWO_FRONT_VENEERS.h1,
    paragraphs: [TWO_FRONT_VENEERS.answer, TWO_FRONT_VENEERS.introduction],
    sections: TWO_FRONT_VENEERS.sections.map((section) => ({
      heading: section.heading,
      paragraphs: [...section.paragraphs],
      ...('bullets' in section ? { bullets: [...section.bullets] } : {}),
      ...('links' in section ? { links: section.links.map((link) => ({ ...link })) } : {}),
    })),
    faqItems: TWO_FRONT_VENEERS.faqItems.map((faq) => ({ ...faq })),
    links: [...VENEER_CLUSTER_LINKS, ...VENEER_BLOG_LINKS, ...EVENT_LINKS, ...CORE_SERVICES_LINKS, ...defaultNavLinks],
  },
  {
    path: "/veneers/1-tooth-veneer-los-angeles",
    title: "1 Tooth Veneer in Los Angeles | Natural Match & Smile Design",
    description:
      "See when a single-tooth veneer is ideal, how shade matching works, and what to expect for treatment in Los Angeles.",
    h1: "Single Tooth Veneer in Los Angeles",
    paragraphs: [singleToothVeneer.introduction],
    sections: [
      { heading: "When one veneer is a strong fit", bullets: singleToothVeneer.fit },
      { heading: "Single veneer vs bonding vs crown", paragraphs: [singleToothVeneer.comparison] },
    ],
    links: [...VENEER_CLUSTER_LINKS, ...VENEER_BLOG_LINKS, ...EVENT_LINKS, ...CORE_SERVICES_LINKS, ...defaultNavLinks],
  },
  {
    path: "/dental-implants/cost-los-angeles",
    title: "Dental Implants Cost in Los Angeles | Exquisite Dentistry",
    description:
      "What drives dental implant cost in Los Angeles: number of teeth, foundation work, materials, insurance, and financing. Your exact quote is set at a consultation.",
    h1: "Dental Implants Cost in Los Angeles",
    ogImage: "/lovable-uploads/restorative-dentistry.webp",
    paragraphs: [
      getTreatmentCostAnswer('dentalImplants'),
    ],
    faqItems: DENTAL_IMPLANTS_COST_FAQS,
    links: [
      { label: "Dental Implants", href: "/dental-implants" },
      { label: "Payment Plans", href: "/payment-plans" },
      { label: "Insurance", href: "/insurance" },
      ...CORE_SERVICES_LINKS,
      ...defaultNavLinks,
    ],
  },
  {
    path: "/invisalign/cost-los-angeles",
    title: "Invisalign Cost in Los Angeles | Exquisite Dentistry",
    description:
      "What drives Invisalign cost in Los Angeles: case complexity, treatment length, refinements, retainers, insurance benefits, and monthly financing options.",
    h1: "Invisalign Cost in Los Angeles",
    ogImage: "/lovable-uploads/specialty-services.webp",
    paragraphs: [
      getTreatmentCostAnswer('invisalign'),
    ],
    faqItems: INVISALIGN_COST_FAQS,
    links: [
      { label: "Invisalign", href: "/invisalign" },
      { label: "Payment Plans", href: "/payment-plans" },
      { label: "Insurance", href: "/insurance" },
      ...CORE_SERVICES_LINKS,
      ...defaultNavLinks,
    ],
  },
  {
    path: "/teeth-whitening/cost-los-angeles",
    title: "Teeth Whitening Cost in Los Angeles | Exquisite Dentistry",
    description:
      "What professional teeth whitening costs depend on in Los Angeles: in-office vs take-home options, sensitivity care, maintenance, insurance, and financing.",
    h1: "Teeth Whitening Cost in Los Angeles",
    ogImage: "/lovable-uploads/52dd6454-e5d1-4a7e-aa17-65a34cbc8044.webp",
    paragraphs: [
      getTreatmentCostAnswer('whitening'),
    ],
    faqItems: TEETH_WHITENING_COST_FAQS,
    links: [
      { label: "Teeth Whitening", href: "/teeth-whitening" },
      { label: "Zoom Whitening", href: "/zoom-whitening" },
      { label: "Payment Plans", href: "/payment-plans" },
      ...CORE_SERVICES_LINKS,
      ...defaultNavLinks,
    ],
  },
  {
    path: "/same-day-dentist",
    title: "Same-Day Dentist in Los Angeles | Exquisite Dentistry",
    description:
      "Same-day dental care in Los Angeles depends on appointment availability and your needs. Call during office hours to discuss the next step.",
    h1: "Same-Day Dentist in Los Angeles",
    ogImage: "/lovable-uploads/client-experience.webp",
    paragraphs: [
      PRACTICE_FACTS.emergencyAvailability,
    ],
    sections: [{
      heading: "How do I request a same-day appointment?",
      paragraphs: [`Our office is open ${BUSINESS_HOURS[0].label}, ${BUSINESS_HOURS[0].value}. When you call, tell us what happened and how long it has been bothering you. We can check the next available visit and verify your PPO benefits before treatment.`],
      links: [
        { label: `Call ${PHONE_NUMBER_DISPLAY}`, href: `tel:${PHONE_NUMBER_E164}` },
        { label: "Check PPO benefits", href: INSURANCE_PATH },
      ],
    }],
    faqItems: SAME_DAY_FAQS,
    links: [
      { label: "Emergency Dentist", href: "/emergency-dentist" },
      { label: "Root Canal", href: "/root-canal" },
      { label: "Zoom Whitening", href: "/zoom-whitening" },
      ...CORE_SERVICES_LINKS,
      ...defaultNavLinks,
    ],
  },
  {
    path: "/itero-scanner",
    title: "iTero Scanner Los Angeles | Digital Dental Impressions | Exquisite",
    description:
      "Discover how iTero 3D scanning improves comfort and precision for Invisalign, crowns, and veneers at our Los Angeles dental studio.",
    h1: "iTero 3D Scanning for Precision Dentistry",
    paragraphs: [
      "Our iTero scanner captures fast, comfortable digital impressions and helps us plan treatments with greater accuracy.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/transformation-stories",
    title:
      "Patient Transformation Stories | Exquisite Dentistry Los Angeles",
    description:
      "Watch real patient transformation stories from Exquisite Dentistry in Los Angeles. Hear what changed, what they experienced, and why they recommend our team.",
    h1: "Client Transformation Stories",
    paragraphs: [
      "These interviews highlight real people, their goals, and how their dental experience shifted from anxiety or uncertainty to confidence.",
    ],
    links: [
      ...transformationStories.map((story) => ({
        label: story.title,
        href: `/transformation-stories/${story.slug}/`,
      })),
      ...defaultNavLinks,
    ],
  },
  {
    path: "/share-your-story",
    title: "Share Your Story | Exquisite Dentistry Los Angeles",
    description:
      "Share your experience with Exquisite Dentistry. Tell us how your smile or comfort changed and help future patients feel prepared.",
    h1: "Share Your Transformation Story",
    paragraphs: [
      "We’re grateful when patients share what stood out in their care — from comfort to results. Your story helps others feel confident booking a visit.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/wedding",
    title: "Bridal Smile Makeover LA | Perfect Wedding Dentistry | Exquisite",
    description:
      "Wedding smile prep in Los Angeles: veneers, whitening, and alignment timed to your big day. Concierge planning with Dr. Alexie Aguil.",
    h1: "Wedding Smile Prep in Los Angeles",
    paragraphs: [
      "We coordinate whitening, veneers, and Invisalign timelines around your wedding so your smile looks natural and photo‑ready.",
    ],
    links: [
      ...WEDDING_BLOG_LINKS,
      ...CORE_SERVICES_LINKS,
      ...EVENT_LINKS.filter((link) => link.href !== "/wedding"),
      ...defaultNavLinks
    ],
  },
  {
    path: "/graduation",
    title: "Graduation Smile Prep LA | Student Dental Packages | Exquisite",
    description:
      "Graduation smile makeovers in Los Angeles with whitening, Invisalign, and cosmetic upgrades designed for milestone photos and interviews.",
    h1: "Graduation Smile Prep",
    paragraphs: [
      "Celebrate your milestone with a confident smile. Our team helps you choose the right cosmetic plan for your timeline and budget.",
    ],
    links: [
      ...CORE_SERVICES_LINKS,
      ...EVENT_LINKS.filter((link) => link.href !== "/graduation"),
      ...defaultNavLinks
    ],
  },
  {
    path: "/privacy-policy",
    title: "Privacy Policy | Exquisite Dentistry Los Angeles",
    description:
      "Read how Exquisite Dentistry protects and uses personal information in compliance with HIPAA and California privacy standards.",
    h1: "Privacy Policy",
    paragraphs: [
      "We take privacy seriously. This page explains what data we collect, how it’s used, and your rights as a patient.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/terms-of-service",
    title: "Terms of Service | Exquisite Dentistry Los Angeles",
    description:
      "Review appointment policies, payment terms, and patient responsibilities for care at Exquisite Dentistry in Los Angeles.",
    h1: "Terms of Service",
    paragraphs: [
      "These terms outline how appointments, payments, and treatment plans work at our practice.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/hipaa-compliance",
    title:
      "HIPAA Compliance | Patient Health Information Protection | Exquisite",
    description:
      "Learn how Exquisite Dentistry safeguards protected health information and follows HIPAA best practices in Los Angeles.",
    h1: "HIPAA Compliance",
    paragraphs: [
      "We follow HIPAA guidelines and use secure systems to protect your health information.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/editorial-policy",
    title: "Editorial Policy | Exquisite Dentistry Los Angeles",
    description:
      "How Exquisite Dentistry creates, reviews, and updates dental information to keep our content accurate and patient‑focused.",
    h1: "Editorial Policy",
    paragraphs: [
      "Our website helps patients understand cosmetic and restorative dentistry options. Information does not replace an in-person dental evaluation.",
      "Clinical review is recorded separately from authorship and website updates. An article displays a clinical-review credit only when the completed review, reviewer, and review date have been documented. An author name or publication date alone does not establish clinical review.",
      "A last-updated date records a content change; it does not by itself mean a dentist has clinically reviewed that page. Where a completed review is documented, the article identifies the reviewer and review date.",
    ],
    links: defaultNavLinks,
  },
  {
    path: "/sitemap",
    title: "Website Directory & Sitemap | Exquisite Dentistry LA",
    description:
      "Browse a full directory of Exquisite Dentistry pages, including services, patient resources, and location guides.",
    h1: "Site Map",
    paragraphs: [
      "Use this directory to find every major service, guide, and patient resource on our website.",
    ],
    sections: directorySections,
    links: [
      { label: "XML Sitemap", href: "/sitemap.xml" },
      { label: "Robots.txt", href: "/robots.txt" },
    ],
  },
];

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const parseSeoKeywords = (value?: string) => {
  const raw = (value || "").trim();
  if (!raw) return undefined;
  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length ? parts : undefined;
};

const normalizeInternalHref = (href: string) => {
  if (!href) return href;
  if (href.startsWith("#")) return href;
  if (/^(https?:)?\/\//i.test(href)) return href;
  if (/^(mailto|tel):/i.test(href)) return href;
  if (!href.startsWith("/")) return href;

  const match = href.match(/^([^?#]*)(.*)$/);
  const pathname = match?.[1] ?? href;
  const suffix = match?.[2] ?? "";

  if (pathname === "/" || pathname.endsWith("/")) return href;
  if (/\/[^/]+\.[^/]+$/.test(pathname)) return href;

  return `${pathname}/${suffix}`;
};

const uniqueLinks = (links: StaticLink[]) => {
  const map = new Map<string, StaticLink>();
  links.forEach((link) => {
    if (!link.href) return;
    const normalizedHref = normalizeInternalHref(link.href);
    if (!map.has(normalizedHref)) {
      map.set(normalizedHref, { ...link, href: normalizedHref });
    }
  });
  return Array.from(map.values());
};

const renderLinkList = (links: StaticLink[], className = "") => {
  if (!links.length) return "";
  const items = links
    .map(
      (link) =>
        `<li><a class="text-primary underline hover:no-underline" href="${escapeHtml(
          normalizeInternalHref(link.href),
        )}">${escapeHtml(
          link.label,
        )}</a></li>`,
    )
    .join("\n");
  return `<ul class="list-disc pl-6 space-y-2 ${className}">${items}</ul>`;
};

const renderLinks = (links: StaticLink[]) => {
  if (!links.length) return "";
  return `
  <section class="mt-10">
    <h2 class="text-2xl font-semibold text-foreground mb-4">Explore More</h2>
    ${renderLinkList(links)}
  </section>`;
};

const getBreadcrumbLinksForRoute = (routePath: string): StaticLink[] => {
  switch (routePath) {
    case "/dental-implants":
      return [
        { label: "Services", href: "/services" },
        { label: "Dental Implants", href: "/dental-implants" }
      ];
    case "/veneers":
      return [
        { label: "Services", href: "/services" },
        { label: "Porcelain Veneers", href: "/veneers" }
      ];
    case "/beverly-hills-dentist":
      return [
        { label: "Locations", href: "/locations" },
        { label: "Beverly Hills Dentist", href: "/beverly-hills-dentist" }
      ];
    case "/locations":
      return [{ label: "Locations", href: "/locations" }];
    case "/schedule-consultation":
      return [{ label: "Schedule Consultation", href: "/schedule-consultation" }];
    case "/payment-plans":
      return [{ label: "Payment Plans", href: "/payment-plans" }];
    case "/insurance":
      return [{ label: "Insurance", href: "/insurance" }];
    case "/smile-gallery":
      return [{ label: "Smile Gallery", href: "/smile-gallery" }];
    default:
      return [];
  }
};

const renderBreadcrumbs = (routePath: string) => {
  const trail = getBreadcrumbLinksForRoute(routePath);
  if (!trail.length) return "";

  const all = [{ label: "Home", href: "/" }, ...trail];
  const itemsHtml = all
    .map((item, index) => {
      const isLast = index === all.length - 1;
      const label = escapeHtml(item.label);
      const href = escapeHtml(normalizeInternalHref(item.href));

      if (index === 0) {
        return `<li><a class="hover:text-foreground" href="${href}">${label}</a></li>`;
      }

      if (isLast) {
        return `<li class="flex items-center gap-2"><span aria-hidden="true" class="text-muted-foreground/60">/</span><span aria-current="page" class="text-foreground">${label}</span></li>`;
      }
      return `<li class="flex items-center gap-2"><span aria-hidden="true" class="text-muted-foreground/60">/</span><a class="hover:text-foreground" href="${href}">${label}</a></li>`;
    })
    .join("\n");

  return `
      <nav aria-label="Breadcrumb" class="mb-6">
        <ol class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          ${itemsHtml}
        </ol>
      </nav>`;
};

const renderFaqSection = (
  faqItems: Array<{ question: string; answer: string }>,
  heading = "FAQs",
) => {
  const itemsHtml = faqItems
    .filter((item) => item.question && item.answer)
    .map(
      (item) => `
      <details class="rounded-2xl border border-border bg-muted/30 px-6 py-4">
        <summary class="cursor-pointer text-lg font-semibold text-foreground">${escapeHtml(
          item.question,
        )}</summary>
        <p class="mt-3 text-lg leading-relaxed text-muted-foreground">${escapeHtml(item.answer)}</p>
      </details>`,
    )
    .join("\n");

  if (!itemsHtml) return "";

  return `
  <section class="mt-10" id="faqs">
    <h2 class="text-2xl font-semibold text-foreground mb-4">${escapeHtml(heading)}</h2>
    <div class="space-y-4">${itemsHtml}</div>
  </section>`;
};

const buildCanonicalUrl = (routePath: string) => {
  const normalizedPath = !routePath || routePath === "/" ? "/" : routePath.startsWith("/") ? routePath : `/${routePath}`;
  if (normalizedPath === "/") return `${CANONICAL_BASE}/`;
  const withoutTrailing = normalizedPath.endsWith("/") ? normalizedPath.slice(0, -1) : normalizedPath;
  return `${CANONICAL_BASE}${withoutTrailing}/`;
};

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const removeHeadMetaBy = (html: string, attr: "name" | "property", key: string) => {
  const keyPattern = escapeRegExp(key);
  const regex = new RegExp(`<meta\\s+[^>]*${attr}\\s*=\\s*["']${keyPattern}["'][^>]*>\\s*`, "gi");
  return html.replace(regex, "");
};

const removeHeadLinkByRel = (html: string, rel: string) => {
  const relPattern = escapeRegExp(rel);
  const regex = new RegExp(`<link\\s+[^>]*rel\\s*=\\s*["']${relPattern}["'][^>]*>\\s*`, "gi");
  return html.replace(regex, "");
};

// Routes that render <VideoHero> at the top: the shared poster is the LCP
// element, but it only paints after the JS boots. Emit a matching <head> preload that
// matches exactly what OptimizedImage renders (avif source first, then webp,
// then the raw fallback) so the browser fetches it during initial HTML parse.
const mimeByExtension: Record<string, string> = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  avif: "image/avif",
};

const buildHeroPosterPreload = (routePath: string): string | null => {
  const poster =
    VIDEO_HERO_POSTERS_BY_ROUTE[routePath as keyof typeof VIDEO_HERO_POSTERS_BY_ROUTE];
  if (!poster) return null;

  const urls = generateResponsiveImageUrls(poster);

  if (urls.avif) {
    return `  <link rel="preload" as="image" type="image/avif" imagesrcset="${escapeHtml(urls.avif)}" imagesizes="100vw" fetchpriority="high" />`;
  }
  if (urls.webp) {
    return `  <link rel="preload" as="image" type="image/webp" imagesrcset="${escapeHtml(urls.webp)}" imagesizes="100vw" fetchpriority="high" />`;
  }

  const ext = poster.split(".").pop()?.toLowerCase() ?? "";
  const type = mimeByExtension[ext];
  return `  <link rel="preload" as="image" href="${escapeHtml(poster)}"${type ? ` type="${type}"` : ""} fetchpriority="high" />`;
};

const injectSeo = (template: string, route: StaticRoute) => {
  const fullTitle = buildSeoTitle(route.title);
  const metaDescription = toMeta(route.description);
  const canonicalUrl = buildCanonicalUrl(route.path);

  const ogType =
    route.ogType ??
    (route.path.startsWith("/blog/") || route.path.startsWith("/transformation-stories/")
      ? "article"
      : "website");

  const routeMeta = ROUTE_METADATA[route.path];
  const ogImageCandidate = route.ogImage || routeMeta?.ogImage || DEFAULT_OG_IMAGE;
  const absoluteOgImage = toAbsoluteUrl(ogImageCandidate) || DEFAULT_OG_IMAGE;

  let html = template;

  // Remove tags we manage to ensure a single source of truth per prerendered page.
  html = html.replace(/<title[^>]*>[\s\S]*?<\/title>\s*/gi, "");
  html = removeHeadMetaBy(html, "name", "description");
  html = removeHeadMetaBy(html, "name", "robots");
  html = removeHeadLinkByRel(html, "canonical");

  // Open Graph
  html = removeHeadMetaBy(html, "property", "og:type");
  html = removeHeadMetaBy(html, "property", "og:site_name");
  html = removeHeadMetaBy(html, "property", "og:locale");
  html = removeHeadMetaBy(html, "property", "og:title");
  html = removeHeadMetaBy(html, "property", "og:description");
  html = removeHeadMetaBy(html, "property", "og:url");
  html = removeHeadMetaBy(html, "property", "og:image");

  // Twitter
  html = removeHeadMetaBy(html, "name", "twitter:card");
  html = removeHeadMetaBy(html, "name", "twitter:title");
  html = removeHeadMetaBy(html, "name", "twitter:description");
  html = removeHeadMetaBy(html, "name", "twitter:image");

  // Parse the route title before the first-view script runs in the head.
  html = html.replace(/<head\b[^>]*>/i, (head) => `${head}\n  <title data-rh="true">${escapeHtml(fullTitle)}</title>`);

  const injectedHeadTags = [
    `  <meta name="description" content="${escapeHtml(metaDescription)}" data-rh="true" />`,
    route.robots
      ? `  <meta name="robots" content="${escapeHtml(route.robots)}" data-rh="true" />`
      : null,
    `  <link rel="canonical" href="${canonicalUrl}" data-rh="true" />`,
    `  <meta property="og:type" content="${escapeHtml(ogType)}" data-rh="true" />`,
    `  <meta property="og:site_name" content="${escapeHtml(OG_SITE_NAME)}" data-rh="true" />`,
    `  <meta property="og:locale" content="${escapeHtml(OG_LOCALE)}" data-rh="true" />`,
    `  <meta property="og:title" content="${escapeHtml(fullTitle)}" data-rh="true" />`,
    `  <meta property="og:description" content="${escapeHtml(metaDescription)}" data-rh="true" />`,
    `  <meta property="og:url" content="${canonicalUrl}" data-rh="true" />`,
    `  <meta property="og:image" content="${escapeHtml(absoluteOgImage)}" data-rh="true" />`,
    `  <meta name="twitter:card" content="summary_large_image" data-rh="true" />`,
    `  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" data-rh="true" />`,
    `  <meta name="twitter:description" content="${escapeHtml(metaDescription)}" data-rh="true" />`,
    `  <meta name="twitter:image" content="${escapeHtml(absoluteOgImage)}" data-rh="true" />`,
    buildHeroPosterPreload(route.path),
  ]
    .filter(Boolean)
    .join("\n");

  html = html.replace(/<\/head>/i, `${injectedHeadTags}\n</head>`);
  return html;
};

const safeJsonLd = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c");

const buildTestimonialsSchema = () => {
  const toAbsoluteUrl = (url: string) =>
    url.startsWith("http") ? url : `https://exquisitedentistryla.com${url}`;

  const videoObjects = VIDEO_TESTIMONIALS.map((testimonial) => {
    const thumbnailUrl = toAbsoluteUrl(testimonial.thumbnailUrl);
    const base: Record<string, unknown> = {
      "@type": "VideoObject",
      name: testimonial.title,
      description: `${testimonial.title} patient testimonial at Exquisite Dentistry Los Angeles.`,
      thumbnailUrl,
      uploadDate: testimonial.uploadDate,
      duration: testimonial.duration,
      publisher: {
        "@id": "https://exquisitedentistryla.com/#business"
      },
      inLanguage: "en-US"
    };

    if (testimonial.type === "vimeo") {
      base.embedUrl = `https://player.vimeo.com/video/${testimonial.vimeoId}`;
    } else {
      base.contentUrl = testimonial.videoUrl;
    }

    return base;
  });

  const writtenReviews = reviewArchive.map((review) => ({
    "@type": "Review",
    author: {
      "@type": "Person",
      name: review.name
    },
    reviewBody: review.quote,
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1
    },
    ...(review.publishedDate ? { datePublished: review.publishedDate } : {}),
    itemReviewed: {
      "@id": "https://exquisitedentistryla.com/#business"
    }
  }));

  const items = [...videoObjects, ...writtenReviews];

  return {
    "@type": "ItemList",
    name: "Patient Reviews and Video Testimonials",
    description: "Patient reviews and video testimonials currently published by Exquisite Dentistry Los Angeles",
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item
    }))
  };
};

const SERVICE_METADATA_EXCLUSIONS = new Set([
  "/",
  "/about",
  "/why-us/team-excellence",
  "/services",
  "/locations",
  "/contact",
  "/schedule-consultation",
  "/payment-plans",
  "/insurance",
  "/testimonials",
  "/smile-gallery",
  "/faqs",
  "/blog",
]);

const SERVICE_METADATA_PATHS = new Set(
  Object.keys(ROUTE_METADATA).filter((key) => !SERVICE_METADATA_EXCLUSIONS.has(key)),
);

const pathToSlug = (routePath: string) => routePath.replace(/^\/+|\/+$/g, "");

const isLocationConfigPath = (routePath: string) => {
  const slug = pathToSlug(routePath);
  return Boolean(slug && locationPageConfigs[slug]);
};

const isServiceConfigPath = (routePath: string) => {
  const slug = pathToSlug(routePath);
  return Boolean(slug && servicePageConfigs[slug]);
};

const buildBreadcrumbsForRoute = (route: StaticRoute) => {
  const routePath = route.path;
  if (!routePath || routePath === "/") return [];

  if (routePath === "/blog") {
    return [{ name: "Blog", url: "/blog" }];
  }
  if (routePath.startsWith("/blog/")) {
    return [
      { name: "Blog", url: "/blog" },
      { name: route.h1, url: routePath }
    ];
  }

  if (routePath === "/transformation-stories") {
    return [{ name: "Transformation Stories", url: "/transformation-stories" }];
  }
  if (routePath.startsWith("/transformation-stories/")) {
    return [
      { name: "Transformation Stories", url: "/transformation-stories" },
      { name: route.h1, url: routePath }
    ];
  }

  const isVeneersChild = routePath.startsWith("/veneers/") && routePath !== "/veneers";

  if (isLocationConfigPath(routePath)) {
    return [
      { name: "Locations", url: "/locations" },
      { name: route.h1, url: routePath }
    ];
  }

  if (isVeneersChild) {
    return [
      { name: "Services", url: "/services" },
      { name: "Porcelain Veneers", url: "/veneers" },
      { name: route.h1, url: routePath }
    ];
  }

  const isServiceLike =
    routePath === "/veneers" ||
    isServiceConfigPath(routePath) ||
    SERVICE_METADATA_PATHS.has(routePath);

  if (isServiceLike) {
    return [
      { name: "Services", url: "/services" },
      { name: route.h1, url: routePath }
    ];
  }

  return [{ name: route.h1, url: routePath }];
};

const getSchemasForRoute = (route: StaticRoute) => {
  const routePath = route.path;
  const schemas: Record<string, unknown>[] = [MASTER_BUSINESS_ENTITY, WEBSITE_ENTITY];

  // The doctor is referenced as performer/author across the site; define him in
  // every graph so those @id references always resolve.
  schemas.push(MASTER_DOCTOR_ENTITY);

  const pageType =
    routePath === "/about" || routePath === "/why-us/team-excellence"
      ? "AboutPage"
      : routePath === "/contact"
        ? "ContactPage"
        : "WebPage";

  schemas.push(
    createWebPageSchema({
      title: route.title,
      description: route.description,
      url: routePath,
      pageType
    })
  );

  if (routePath !== "/") {
    schemas.push(createBreadcrumbSchema(buildBreadcrumbsForRoute(route)));
  }

  if (route.blogPost) {
    schemas.push(
      createBlogPostingSchema({
        headline: route.blogPost.headline,
        description: route.description,
        url: routePath,
        authorName: route.blogPost.authorName,
        datePublished: route.blogPost.datePublished,
        dateModified: route.blogPost.dateModified,
        image: route.blogPost.image,
        keywords: route.blogPost.keywords
      })
    );
  }

  if (route.video) {
    schemas.push(
      createVideoObjectSchema({
        name: route.video.name,
        description: route.video.description,
        url: routePath,
        thumbnailUrl: route.video.thumbnailUrl,
        contentUrl: route.video.contentUrl,
        embedUrl: route.video.embedUrl,
        uploadDate: route.video.uploadDate,
        duration: route.video.duration
      })
    );
  }

  if (routePath === "/zoom-whitening") {
    const meta = getRouteMetadata("/zoom-whitening");
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Zoom Whitening",
        description: meta.description,
        url: "/zoom-whitening/",
        image: meta.ogImage,
        procedureType: "Cosmetic Dentistry",
        bodyLocation: "Teeth",
        preparation: [
          "Dental exam to confirm healthy enamel and gums",
          "Shade assessment and discussion of expectations"
        ],
        steps: [
          { name: "Preparation", description: "Protect gums and lips, then apply whitening gel in timed cycles." },
          { name: "Activation", description: "Use the Zoom light to activate the gel for consistent whitening." },
          { name: "Aftercare", description: "Review sensitivity management and provide touch-up guidance." }
        ],
        risks: ["Temporary tooth sensitivity", "Temporary gum irritation"],
        benefits: ["Noticeably brighter shade in one visit", "Improved stain reduction with professional supervision"],
        recoveryTime: "No downtime"
      })
    );
    schemas.push(
      createFAQSchema(
        ZOOM_WHITENING_FAQS.map(({ question, answer }) => ({ question, answer })),
        "Zoom Whitening in Los Angeles"
      )
    );
  }

  if (routePath === "/veneers/cost-los-angeles") {
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Veneers Cost in Los Angeles",
        description:
          "What porcelain and composite veneers cost in Los Angeles, the factors that change the price, and how treatment is planned.",
        url: "/veneers/cost-los-angeles/",
        procedureType: "Cosmetic Dentistry",
        bodyLocation: "Teeth",
        steps: [
          { name: "Consultation", description: "Review your smile goals, examine your teeth, and discuss options." },
          { name: "Planning", description: "Scope the plan per tooth and give a clear, written estimate." },
          { name: "Placement", description: "Custom veneer placement with bite and esthetic refinement." }
        ]
      })
    );
    schemas.push(
      createFAQSchema(
        VENEERS_COST_FAQS.map(({ question, answer }) => ({ question, answer })),
        "Veneers Cost in Los Angeles"
      )
    );
  }

  if (routePath === "/culver-city-teeth-whitening") {
    const meta = getRouteMetadata("/culver-city-teeth-whitening");
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Professional Teeth Whitening",
        description: meta.description,
        url: "/culver-city-teeth-whitening/",
        image: meta.ogImage,
        procedureType: "Cosmetic Dentistry",
        bodyLocation: "Teeth",
        preparation: [
          "Shade assessment and review of sensitivity history",
          "Confirm existing restorations and desired final shade"
        ],
        steps: [
          { name: "Consultation", description: "Review goals, sensitivity, and existing dental work." },
          { name: "Whitening", description: "Complete timed gel cycles with comfort-first adjustments." },
          { name: "Aftercare", description: "Share guidance to reduce sensitivity and help results last." }
        ],
        risks: ["Temporary tooth sensitivity", "Temporary gum irritation"],
        benefits: ["Noticeably brighter shade", "Personalized maintenance plan"],
        recoveryTime: "No downtime"
      })
    );
    schemas.push(
      createFAQSchema(
        CULVER_CITY_TEETH_WHITENING_FAQS.map(({ question, answer }) => ({
          question,
          answer
        })),
        "Culver City Teeth Whitening"
      )
    );
  }

  if (routePath === "/smile-makeover-los-angeles") {
    const meta = getRouteMetadata("/smile-makeover-los-angeles");
    const config = servicePageConfigs["smile-makeover-los-angeles"];
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Smile Makeover",
        description: meta.description,
        url: "/smile-makeover-los-angeles/",
        image: meta.ogImage,
        procedureType: "Cosmetic Dentistry",
        bodyLocation: "Teeth",
        preparation: [
          "Consultation to discuss goals, timeline, and sensitivity history",
          "Digital scans and smile analysis when needed"
        ],
        steps: (config?.treatmentSteps ?? []).map((step) => ({
          name: step.title,
          description: step.detail
        })),
        risks: ["Temporary tooth sensitivity (whitening)", "Temporary gum irritation"],
        benefits: [
          "Improved shade and symmetry",
          "A plan sequenced for predictable results",
          "Maintenance guidance to help results last"
        ],
        recoveryTime: "Varies by treatment plan"
      })
    );
    if (config?.faqs?.length) {
      schemas.push(
        createFAQSchema(
          config.faqs.map(({ question, answer }) => ({ question, answer })),
          "Smile Makeover Los Angeles"
        )
      );
    }
  }

  if (routePath === "/invisalign-beverly-hills") {
    const meta = getRouteMetadata("/invisalign-beverly-hills");
    const config = servicePageConfigs["invisalign-beverly-hills"];
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Invisalign Clear Aligners",
        description: meta.description,
        url: "/invisalign-beverly-hills/",
        image: meta.ogImage,
        procedureType: "Orthodontic Procedure",
        bodyLocation: "Teeth",
        preparation: [
          "Consultation to review goals, bite function, and candidacy",
          "Digital iTero scan for precise aligner planning"
        ],
        steps: (config?.treatmentSteps ?? []).map((step) => ({
          name: step.title,
          description: step.detail
        })),
        risks: ["Temporary tooth sensitivity", "Temporary gum irritation"],
        benefits: [
          "Discreet alignment with removable aligners",
          "Predictable planning with digital scans",
          "Finishing options like whitening or bonding when indicated"
        ],
        recoveryTime: "No downtime"
      })
    );
    if (config?.faqs?.length) {
      schemas.push(
        createFAQSchema(
          config.faqs.map(({ question, answer }) => ({ question, answer })),
          "Invisalign Beverly Hills"
        )
      );
    }
  }

  if (routePath === "/teeth-whitening-beverly-hills") {
    const meta = getRouteMetadata("/teeth-whitening-beverly-hills");
    const config = servicePageConfigs["teeth-whitening-beverly-hills"];
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Professional Teeth Whitening",
        description:
          "Teeth whitening near Beverly Hills with in-office whitening and custom take-home trays, planned for comfort, sensitivity management, and realistic shade matching for existing dental work.",
        url: "/teeth-whitening-beverly-hills/",
        image: meta.ogImage,
        procedureType: "Cosmetic Dentistry",
        bodyLocation: "Teeth",
        preparation: [
          "Shade assessment and review of sensitivity history",
          "Confirm existing restorations and desired target shade"
        ],
        steps: (config?.treatmentSteps ?? []).map((step) => ({
          name: step.title,
          description: step.detail
        })),
        risks: ["Temporary tooth sensitivity", "Temporary gum irritation"],
        benefits: [
          "Noticeably brighter shade with professional supervision",
          "Options that fit your timeline and comfort level",
          "Aftercare guidance to help results last"
        ],
        recoveryTime: "No downtime"
      })
    );
    if (config?.faqs?.length) {
      schemas.push(
        createFAQSchema(
          config.faqs.map(({ question, answer }) => ({ question, answer })),
          "Teeth Whitening Near Beverly Hills"
        )
      );
    }
  }

  if (routePath === "/dental-implants") {
    const meta = getRouteMetadata("/dental-implants");
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Dental Implant Therapy",
        description: meta.description,
        url: "/dental-implants/",
        image: meta.ogImage,
        procedureType: "Restorative Dentistry",
        bodyLocation: "Teeth",
        preparation: [
          "Comprehensive exam and CBCT imaging to evaluate bone and gums",
          "Restoration-first planning to define final tooth shape and bite"
        ],
        steps: [
          { name: "Consultation + 3D Imaging", description: "Review goals, medical history, and scans to confirm candidacy and plan the final restoration." },
          { name: "Foundation Planning", description: "Discuss extractions or grafting if needed and map the timeline for placement and healing." },
          { name: "Placement + Healing", description: "Complete surgical placement (often with a specialist when indicated), then allow time for integration." },
          { name: "Final Restoration", description: "Deliver a custom implant crown or bridge and refine bite for comfort and stability." }
        ],
        risks: ["Temporary soreness", "Swelling", "Infection risk (rare with proper care)"],
        benefits: [
          "Stable tooth replacement that feels natural",
          "Preserve bone and support facial structure",
          "Custom restoration designed for bite and esthetics"
        ],
        recoveryTime: "Minimal downtime"
      })
    );
    schemas.push(
      createFAQSchema(
        DENTAL_IMPLANT_FAQS.map(({ question, answer }) => ({ question, answer })),
        "Dental Implants in Los Angeles"
      )
    );
  }

  if (routePath === "/santa-monica-dental-implants") {
    const meta = getRouteMetadata("/santa-monica-dental-implants");
    const config = servicePageConfigs["santa-monica-dental-implants"];
    schemas.push(
      createMedicalProcedureSchema({
        procedureName: "Dental Implant Therapy",
        description:
          "Dental implants near Santa Monica with 3D imaging, guided placement, and custom implant crowns or bridges, planned for comfort and long-term function.",
        url: "/santa-monica-dental-implants/",
        image: meta.ogImage,
        procedureType: "Restorative Dentistry",
        bodyLocation: "Teeth",
        preparation: [
          "Comprehensive exam and CBCT imaging to evaluate bone and gums",
          "Restoration-first planning to define final tooth shape and bite"
        ],
        steps: (config?.treatmentSteps ?? []).map((step) => ({
          name: step.title,
          description: step.detail
        })),
        risks: ["Temporary soreness", "Swelling", "Infection risk (rare with proper care)"],
        benefits: [
          "Stable tooth replacement that feels natural",
          "Preserve bone and support facial structure",
          "Custom restoration designed for bite and esthetics"
        ],
        recoveryTime: "Minimal downtime"
      })
    );
    if (config?.faqs?.length) {
      schemas.push(
        createFAQSchema(
          config.faqs.map(({ question, answer }) => ({ question, answer })),
          "Dental Implants Near Santa Monica"
        )
      );
    }
  }

  if (routePath === TWO_FRONT_VENEERS.path) {
    schemas.push(createFAQSchema(TWO_FRONT_VENEERS.faqItems.map((faq) => ({ ...faq })), TWO_FRONT_VENEERS.h1));
  }

  if (routePath === "/faqs") {
    schemas.push(
      createFAQSchema(
        faqs.map(({ question, answer }) => ({ question, answer })),
        "Exquisite Dentistry Services and Appointments"
      )
    );
  }

  if (routePath === "/insurance") {
    schemas.push(
      createFAQSchema(
        [...INSURANCE_PAGE_FAQS],
        "PPO dental insurance accepted at Exquisite Dentistry"
      )
    );
  }

  if (routePath === "/testimonials") {
    schemas.push(buildTestimonialsSchema());
  }

  // Any route that shows FAQs in its static HTML also describes them as an
  // FAQPage, unless a route-specific branch above already did.
  const visibleFaqs = (route.faqItems ?? []).filter((item) => item.question && item.answer);
  if (visibleFaqs.length && !schemas.some((schema) => schema["@type"] === "FAQPage")) {
    schemas.push(createFAQSchema(visibleFaqs, route.h1));
  }

  return schemas;
};

const injectJsonLd = (
  template: string,
  schemas: Record<string, unknown>[],
  routePath: string,
) => {
  if (!schemas.length) return template;
  const graph = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@graph": schemas
  };
  const jsonLd = safeJsonLd(graph);
  return template.replace(
    /<\/head>/i,
    `  <script type="application/ld+json" data-prerender-schema="${escapeHtml(routePath)}">${jsonLd}</script>\n</head>`
  );
};

const injectRoot = (template: string, contentHtml: string) => {
  const rootRegex = /<div id=["']root["'][^>]*>[\s\S]*?<\/div>/i;
  if (!rootRegex.test(template)) {
    throw new Error("Could not locate #root element in template.");
  }
  return template.replace(rootRegex, () => `<div id="root">${contentHtml}</div>`);
};

const routeToOutputPath = (routePath: string) => {
  const normalized = routePath === "/" ? "" : routePath.replace(/^\/|\/$/g, "");
  return normalized
    ? path.join(DIST_DIR, normalized, "index.html")
    : path.join(DIST_DIR, "index.html");
};

const getBlogSupportLinks = (post: BlogPost): StaticLink[] => {
  const tagText = `${post.title} ${post.category} ${post.tags.join(" ")}`.toLowerCase();
  const links: StaticLink[] = [];

  if (post.slug === "the-shapes-and-styles-of-dental-veneers") {
    links.push(
      { label: "Explore veneer cases in the smile gallery", href: "/smile-gallery/?treatment=veneers#smile-gallery-cases" },
      { label: "Discuss veneer options with Dr. Aguil", href: "/schedule-consultation/?service=porcelain-veneers" }
    );
  }

  if (tagText.includes("veneer") || tagText.includes("bonding") || tagText.includes("crown")) {
    // Link the whole veneers money cluster, money pages first.
    //
    // This used to push only the pillar plus the front-teeth hub, which left
    // /veneers/1-tooth-veneer-los-angeles/ and the two cost pages with no
    // crawler-visible internal link from the blog — even though the posts rank
    // for exactly those queries ("1 tooth veneer", "2 front teeth veneers
    // cost"). The prerendered HTML is the crawler's view of the link graph;
    // the richer set rendered by InternalLinkingWidget never reaches it.
    links.push(...VENEER_CLUSTER_LINKS);
    links.push(...VENEER_BLOG_LINKS);
  }

  if (tagText.includes("implant")) {
    links.push({ label: "Dental Implants", href: "/dental-implants" });
  }

  if (tagText.includes("whitening")) {
    links.push({ label: "Teeth Whitening", href: "/teeth-whitening" });
    links.push({ label: "Zoom Whitening", href: "/zoom-whitening" });
  }

  if (tagText.includes("invisalign") || tagText.includes("aligner") || tagText.includes("orthodont")) {
    links.push({ label: "Invisalign", href: "/invisalign" });
  }

  if (tagText.includes("wedding")) {
    links.push(...EVENT_LINKS.filter((link) => link.href === "/wedding"));
    links.push(...WEDDING_BLOG_LINKS);
  }

  if (tagText.includes("graduation")) {
    links.push(...EVENT_LINKS.filter((link) => link.href === "/graduation"));
  }

  if (tagText.includes("oral") || tagText.includes("cancer") || tagText.includes("smoking")) {
    links.push(...ORAL_HEALTH_BLOG_LINKS);
  }

  return uniqueLinks(links);
};

/**
 * Mirror the sections ServicePageTemplate renders, so crawlers that never run
 * JavaScript (GPTBot, ClaudeBot, PerplexityBot, most link-preview fetchers) get
 * the same benefits, steps, and answers a visitor sees.
 */
const buildServiceConfigSections = (config: ServicePageConfig): StaticRouteSection[] => {
  const sections: StaticRouteSection[] = [];
  if (config.hero.highlights.length || config.overview.callouts.length) {
    sections.push({
      id: "overview",
      heading: `${config.title} at Exquisite Dentistry`,
      bullets: [...config.hero.highlights],
      items: config.overview.callouts.map(({ title, description }) => ({ title, description })),
    });
  }
  if (config.benefits.length) {
    sections.push({
      id: "benefits",
      heading: `Benefits of ${config.title}`,
      items: config.benefits.map(({ title, description }) => ({ title, description })),
    });
  }
  if (config.treatmentSteps.length) {
    sections.push({
      id: "timeline",
      heading: "Your Visit Timeline",
      items: config.treatmentSteps.map(({ title, detail }) => ({ title, description: detail })),
    });
  }
  sections.push({
    id: "next-step",
    heading: config.cta.heading,
    paragraphs: [config.cta.description],
    links: config.cta.primaryHref.startsWith("/")
      ? [{ label: config.cta.primaryText, href: config.cta.primaryHref }]
      : [],
  });
  return sections;
};

/** Mirror the sections LocationPageTemplate renders (see buildServiceConfigSections). */
const buildLocationConfigSections = (config: LocationPageConfig): StaticRouteSection[] => {
  const sections: StaticRouteSection[] = [];
  if (config.practiceLocation) {
    sections.push({
      // `location` suppresses the generic Visit Us block, so carry the NAP here.
      id: "location",
      heading: config.practiceLocation.heading,
      paragraphs: [config.practiceLocation.description],
      bullets: [
        ...(config.practiceLocation.highlights ?? []),
        `Address: ${ADDRESS}`,
        `Phone: ${PHONE_NUMBER_DISPLAY}`,
        ...BUSINESS_HOURS.map(({ label, value }) => `${label}: ${value}`),
      ],
      links: [
        { label: "Get Directions (Google Maps)", href: GOOGLE_MAPS_SHORT_URL },
        { label: `Call ${PHONE_NUMBER_DISPLAY}`, href: `tel:${PHONE_NUMBER_E164}` },
      ],
    });
  }
  if (config.neighborhoodHighlights.length) {
    sections.push({
      id: "nearby-care",
      heading: `Why ${config.cityLabel} Patients Visit Us`,
      bullets: [...config.neighborhoodHighlights],
    });
  }
  if (config.signatureServices.length) {
    sections.push({ id: "services", heading: "Signature Services", bullets: [...config.signatureServices] });
  }
  if (config.doctorSection) {
    sections.push({
      id: "dentist",
      heading: `Meet the Dentist: ${config.doctorSection.heading}`,
      paragraphs: [...config.doctorSection.paragraphs],
      bullets: [...(config.doctorSection.highlights ?? [])],
      links: [{ label: "About Dr. Aguil", href: "/about" }],
    });
  }
  if (config.testimonials.length) {
    sections.push({
      id: "reviews",
      heading: "In Our Patients’ Own Words",
      bullets: config.testimonials.map(({ quote, author }) => `“${quote}” — ${author}`),
    });
  }
  sections.push({
    id: "plan-your-visit",
    heading: config.cta.heading,
    paragraphs: [config.cta.description],
    links: config.relatedServices,
  });
  return sections;
};

export const buildRoutes = (): StaticRoute[] => {
  const routes: StaticRoute[] = [...manualPages];

  Object.values(servicePageConfigs).forEach((config) => {
    routes.push({
      path: `/${config.slug}`,
      title: config.seo.title,
      description: config.seo.description,
      h1: config.hero.heading,
      paragraphs: [config.hero.subheading, ...config.overview.intro],
      sections: buildServiceConfigSections(config),
      faqItems: config.faqs.map(({ question, answer }) => ({ question, answer })),
      faqHeading: "Frequently Asked Questions",
      links: uniqueLinks([
        ...config.internalLinks,
        ...CORE_SERVICES_LINKS,
        ...EVENT_LINKS,
        ...defaultNavLinks
      ]),
    });
  });

  Object.values(locationPageConfigs).forEach((config) => {
    const locationLinks = LOCATION_LINKS.filter(
      (link) => normalizeInternalHref(link.href) !== normalizeInternalHref(`/${config.slug}`)
    );
    routes.push({
      path: `/${config.slug}`,
      title: config.seo.title,
      description: config.seo.description,
      h1: config.hero.heading,
      paragraphs: [config.hero.subheading],
      sections: buildLocationConfigSections(config),
      faqItems: config.faqs.map(({ question, answer }) => ({ question, answer })),
      faqHeading: "Frequently Asked Questions",
      // Location pages share the practice smile image rather than the doctor
      // headshot banner — more inviting and topical for a neighborhood page.
      ogImage: "/lovable-uploads/2e2732fc-c4a6-4f21-9829-3717d9b2b36d.png",
      links: uniqueLinks([...config.relatedServices, ...locationLinks, ...defaultNavLinks]),
    });
  });

  const blogPosts = getPublishedPosts();
  const blogArchiveSections: StaticRouteSection[] = [];
  const BLOG_ARCHIVE_CHUNK_SIZE = 22;

  for (let index = 0; index < blogPosts.length; index += BLOG_ARCHIVE_CHUNK_SIZE) {
    const chunk = blogPosts.slice(index, index + BLOG_ARCHIVE_CHUNK_SIZE);
    if (!chunk.length) continue;

    const chunkNumber = Math.floor(index / BLOG_ARCHIVE_CHUNK_SIZE);
    const heading =
      chunkNumber === 0
        ? "Latest Articles"
        : chunkNumber === 1
          ? "More Articles"
          : `Blog Archive ${chunkNumber + 1}`;

    blogArchiveSections.push({
      heading,
      paragraphs:
        chunkNumber === 0
          ? [
              `Browse ${blogPosts.length} published articles from Exquisite Dentistry, including the newest Los Angeles cosmetic dentistry guides and patient education resources.`
            ]
          : undefined,
      links: chunk.map((post) => ({
        label: post.title,
        href: `/blog/${post.slug}`,
      })),
    });
  }

  const blogIndexRoute = routes.find((route) => route.path === "/blog");
  if (blogIndexRoute) {
    blogIndexRoute.sections = [...(blogIndexRoute.sections ?? []), ...blogArchiveSections];
    blogIndexRoute.links = uniqueLinks([
      ...blogPosts.map((post) => ({ label: post.title, href: `/blog/${post.slug}` })),
      ...blogIndexRoute.links,
    ]);
  }

  blogPosts.forEach((post) => {
    const supportLinks = getBlogSupportLinks(post).filter(
      (link) => normalizeInternalHref(link.href) !== normalizeInternalHref(`/blog/${post.slug}`)
    );
    const keywords = parseSeoKeywords(post.seoKeywords);
    // Use the same repository-authored HTML as BlogPostContainer. Component
    // posts carry a component identifier instead of article markup.
    const articleHtml = post.content?.trimStart().startsWith("<") ? sanitizeBlogHtml(post) : undefined;
    routes.push({
      path: `/blog/${post.slug}`,
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.excerpt,
      h1: post.title,
      paragraphs: articleHtml ? [] : [post.excerpt],
      faqItems: post.faqs,
      ogType: "article",
      ogImage: post.featuredImage,
      blogPost: {
        articleHtml,
        headline: post.title,
        authorName: post.author,
        datePublished: getBlogPostIsoDate(post),
        dateModified: getBlogPostModifiedDateTime(post),
        image: post.featuredImage || DEFAULT_OG_IMAGE,
        keywords
      },
      links: uniqueLinks([
        { label: "Back to Blog", href: "/blog" },
        ...supportLinks,
        ...defaultNavLinks
      ]),
    });
  });

  transformationStories.forEach((story) => {
    const storyOgImage = story.thumbnailUrl || story.video.poster;
    routes.push({
      path: `/transformation-stories/${story.slug}`,
      title: story.seo.title,
      description: story.seo.description,
      h1: story.title,
      paragraphs: [story.shortDescription],
      sections: [
        { heading: "Big Takeaways from the Interview", bullets: story.keyTakeaways },
        {
          heading: "What Changed",
          items: story.whatChanged.map(({ category, description }) => ({ title: category, description })),
        },
        {
          heading: "Our Approach",
          items: story.approach,
          bullets: ["Every smile is unique. Your plan will be tailored to your goals and lifestyle. Individual results may vary."],
        },
      ],
      faqItems: story.faqs,
      ogType: "article",
      ogImage: storyOgImage,
      video: {
        name: story.title,
        description: story.shortDescription,
        contentUrl: story.video.src,
        uploadDate: story.video.uploadDate,
        duration: story.video.duration,
        thumbnailUrl: story.video.poster || story.thumbnailUrl
      },
      links: uniqueLinks([
        { label: "Back to Transformation Stories", href: "/transformation-stories" },
        ...defaultNavLinks
      ])
    });
  });

  const byPath = new Map<string, StaticRoute>();
  routes.forEach((route) => {
    const normalizedPath = route.path.startsWith("/") ? route.path : `/${route.path}`;
    if (!byPath.has(normalizedPath)) {
      byPath.set(normalizedPath, { ...route, path: normalizedPath });
    }
  });
  return Array.from(byPath.values());
};

export const renderRoute = (template: string, route: StaticRoute) => {
  if (route.path === TWO_FRONT_VENEERS.path) {
    const content = renderToString(React.createElement(StaticRouter, { location: route.path }, React.createElement(TreatmentPilotBody)));
    return injectRoot(injectJsonLd(injectSeo(template, route), getSchemasForRoute(route), route.path), content)
      .replace('<div id="root">', '<div id="root" data-treatment-pilot="two-front-veneers">');
  }

  const paragraphsHtml = route.paragraphs
    .filter(Boolean)
    .map(
      (paragraph) =>
        `<p class="text-lg leading-relaxed text-muted-foreground mb-4">${escapeHtml(
          paragraph,
        )}</p>`,
    )
    .join("\n");

  const sectionsHtml = (route.sections ?? [])
    .map((section) => {
      const sectionParagraphs = (section.paragraphs ?? [])
        .filter(Boolean)
        .map(
          (paragraph) =>
            `<p class="text-lg leading-relaxed text-muted-foreground mb-4">${escapeHtml(
              paragraph,
            )}</p>`,
        )
        .join("\n");

      const bullets = (section.bullets ?? []).filter(Boolean);
      const bulletsHtml =
        bullets.length > 0
          ? `<ul class="list-disc pl-6 space-y-2 text-muted-foreground mb-4">${bullets
              .map((bullet) => `<li>${escapeHtml(bullet)}</li>`)
              .join("\n")}</ul>`
          : "";

      const itemsHtml = (section.items ?? [])
        .filter((item) => item.title && item.description)
        .map(
          (item) => `
        <h3 class="text-xl font-semibold text-foreground mt-6 mb-2">${escapeHtml(item.title)}</h3>
        <p class="text-lg leading-relaxed text-muted-foreground mb-4">${escapeHtml(item.description)}</p>`,
        )
        .join("\n");

      const links = uniqueLinks(section.links ?? []);
      const linksHtml =
        links.length > 0
          ? `<div class="mt-4">${renderLinkList(links, "text-muted-foreground")}</div>`
          : "";

      const sectionIdAttr = section.id ? ` id="${escapeHtml(section.id)}"` : "";

      return `
      <section class="mt-10"${sectionIdAttr}>
        <h2 class="text-2xl font-semibold text-foreground mb-4">${escapeHtml(section.heading)}</h2>
        ${sectionParagraphs}
        ${itemsHtml}
        ${bulletsHtml}
        ${linksHtml}
      </section>`;
    })
	    .join("\n");

  const faqHtml =
    route.faqItems?.length && route.faqItems.some((item) => item.question && item.answer)
      ? renderFaqSection(route.faqItems, route.faqHeading)
      : "";

  const hasLocationSection = (route.sections ?? []).some(
    (section) => section.id === "location",
  );
  const visitUsBullets = [
    `Address: ${ADDRESS}`,
    `Phone: ${PHONE_NUMBER_DISPLAY}`,
    ...BUSINESS_HOURS.map(({ label, value }) => `${label}: ${value}`)
  ];
  const visitUsHtml = hasLocationSection
    ? ""
    : `
      <section class="mt-10" id="visit-us">
        <h2 class="text-2xl font-semibold text-foreground mb-4">Visit Exquisite Dentistry</h2>
        <p class="text-lg leading-relaxed text-muted-foreground mb-4">
          Our Los Angeles dental studio is on Wilshire Blvd. Find directions, hours, and contact details below.
        </p>
        <ul class="list-disc pl-6 space-y-2 text-muted-foreground mb-4">${visitUsBullets
          .map((bullet) => `<li>${escapeHtml(bullet)}</li>`)
          .join("\n")}</ul>
        <div class="mt-4">${renderLinkList(
          [
            { label: "Get Directions (Google Maps)", href: GOOGLE_MAPS_SHORT_URL },
            { label: `Call ${PHONE_NUMBER_DISPLAY}`, href: `tel:${PHONE_NUMBER_E164}` },
            { label: "Contact", href: "/contact" }
          ],
          "text-muted-foreground",
        )}</div>
      </section>`;

  const headlineTest = route.path === '/lp/chatgpt' && template.includes('id="veneer-headline-test"');
  const heroHeading = headlineTest
    ? `<span class="headline-control">${escapeHtml(route.h1)}</span><span class="headline-veneers">Porcelain Veneer Consultations in Los Angeles</span>`
    : escapeHtml(route.h1);

  const contentHtml = `
	  <div class="min-h-screen bg-background">
	    <main class="container mx-auto px-4 py-16">
		      ${renderBreadcrumbs(route.path)}
		      <h1 class="text-4xl font-semibold tracking-tight text-foreground mb-6">${heroHeading}</h1>
		      ${paragraphsHtml}
          ${route.blogPost?.articleHtml ? `<article class="prose prose-lg mx-auto">${route.blogPost.articleHtml}</article>` : ""}
		      ${sectionsHtml}
		      ${faqHtml}
		      ${visitUsHtml}
		      ${renderLinks(
		        uniqueLinks(route.links).filter(
		          (link) => link.href !== normalizeInternalHref(route.path),
		        ),
		      )}
		    </main>
		  </div>`;

  const schemas = getSchemasForRoute(route);
  let html = injectSeo(template, route);
  html = injectJsonLd(html, schemas, route.path);
  if (headlineTest) {
    html = html.replace('</head>', `<style>
      .headline-veneers, html[data-headline-arm="veneers"] .headline-control { display: none; }
      html[data-headline-arm="veneers"] .headline-veneers { display: inline; }
    </style></head>`);
  }
  html = injectRoot(html, contentHtml);
  return html;
};

const main = async () => {
  const template = await readFile(TEMPLATE_PATH, "utf8");
  // Vite has already copied these standalone documents from public/veneers.
  // A modern-shell snapshot would overwrite the preserved legacy design.
  const routes = buildRoutes().filter((route) => !isLegacyVeneersPath(route.path));

  for (const route of routes) {
    const outputPath = routeToOutputPath(route.path);
    await mkdir(path.dirname(outputPath), { recursive: true });
    const html = renderRoute(template, route);
    await writeFile(outputPath, html, "utf8");
  }

  console.log(`✅  Pre-rendered ${routes.length} static routes into /dist.`);
};

if (process.argv[1] === new URL(import.meta.url).pathname) {
  main().catch((error) => {
    console.error("Static prerender failed:\n", error);
    process.exitCode = 1;
  });
}
