import { generateSitemapData } from './sitemapGenerator';
import { LEGACY_VENEERS_PAGES } from '../constants/legacyVeneers';
import { getBlogIndex } from '../data/blogIndex';
import { transformationStories } from '../data/transformationStories';

const titles: Record<string, string> = {
  '/': 'Home',
  '/tour': 'Office Tour',
  '/locations': 'Locations',
  '/schedule-consultation': 'Schedule Consultation',
  '/insurance': 'Insurance',
  '/payment-plans': 'Payment Plans',
  '/same-day-dentist': 'Same-Day Dentist',
  '/veneers/front-teeth-veneers-los-angeles': 'Front Teeth Veneers',
  '/veneers/2-front-teeth-veneers-cost-los-angeles': 'Two Front Teeth Veneers Cost',
  '/veneers/1-tooth-veneer-los-angeles': 'Single Tooth Veneer',
  '/veneers/cost-los-angeles': 'Veneers Cost Guide',
  '/invisalign-beverly-hills': 'Invisalign in Beverly Hills',
  '/invisalign/cost-los-angeles': 'Invisalign Cost Guide',
  '/dental-implants/cost-los-angeles': 'Dental Implants Cost Guide',
  '/teeth-whitening/cost-los-angeles': 'Teeth Whitening Cost Guide',
  '/teeth-whitening-beverly-hills': 'Teeth Whitening in Beverly Hills',
  '/smile-makeover-los-angeles': 'Smile Makeover',
  '/editorial-policy': 'Editorial Policy',
  '/about': 'About Dr. Aguil',
  '/why-us/team-excellence': 'Team Excellence',
  '/services': 'Our Services',
  '/contact': 'Contact Us',
  '/veneers': 'Porcelain Veneers',
  '/zoom-whitening': 'Zoom Whitening',
  '/teeth-whitening': 'Teeth Whitening',
  '/culver-city-teeth-whitening': 'Culver City Teeth Whitening',
  '/teeth-cleaning': 'Teeth Cleaning',
  '/invisalign': 'Invisalign',
  '/itero-scanner': 'iTero Scanner',
  '/dental-implants': 'Dental Implants',
  '/santa-monica-dental-implants': 'Dental Implants Near Santa Monica',
  '/dental-bridge': 'Dental Bridge',
  '/dental-crowns': 'Dental Crowns',
  '/cosmetic-dentistry': 'Cosmetic Dentistry',
  '/emergency-dentist': 'Emergency Dentist',
  '/root-canal': 'Root Canal Therapy',
  '/pain-free-dentistry': 'Pain-Free Dentistry',
  '/oral-cancer-screening': 'Oral Cancer Screening',
  '/smile-gallery': 'Smile Gallery',
  '/testimonials': 'Testimonials',
  '/client-experience': 'Client Experience',
  '/transformation-stories': 'Transformation Stories',
  '/blog': 'Blog',
  '/faqs': 'FAQs',
  '/wedding': 'Wedding Smiles',
  '/graduation': 'Graduation Ready',
  '/privacy-policy': 'Privacy Policy',
  '/terms-of-service': 'Terms of Service',
  '/hipaa-compliance': 'HIPAA Compliance',
  '/west-hollywood-dentist': 'West Hollywood Dentist',
  '/beverly-hills-dentist': 'Beverly Hills Dentist',
  '/culver-city-dentist': 'Culver City Dentist',
  '/west-la-dentist': 'West LA Dentist',
  '/bel-air-dentist': 'Bel Air Dentist',
  '/90048-dentist': '90048 Dentist',
  '/melrose-dentist': 'Melrose Dentist',
  '/westwood-dentist': 'Westwood Dentist'
};

for (const page of LEGACY_VENEERS_PAGES) {
  const path = page.path.replace(/\/$/, '');
  titles[path] ??= page.title.split(/ \| | - Exquisite Veneers LA/)[0];
}
for (const post of getBlogIndex()) titles[`/blog/${post.slug}`] = post.title;
for (const story of transformationStories) titles[`/transformation-stories/${story.slug}`] = story.title;

function groupFor(path: string) {
  if (['/', '/about', '/why-us/team-excellence', '/tour', '/services', '/contact', '/schedule-consultation'].includes(path)) return 'Main Pages';
  if (['/insurance', '/payment-plans', '/faqs', '/blog'].includes(path)) return 'Patient Resources';
  if (path === '/locations' || (path.endsWith('-dentist') && !['/emergency-dentist', '/same-day-dentist'].includes(path))) return 'Location Guides';
  if (path.startsWith('/veneers/')) return 'Veneer Guides & Resources';
  if (path.startsWith('/blog/')) return 'Blog Posts';
  if (path.startsWith('/transformation-stories') || ['/smile-gallery', '/testimonials', '/client-experience', '/wedding', '/graduation'].includes(path)) return 'Patient Experience';
  if (['/privacy-policy', '/terms-of-service', '/hipaa-compliance', '/editorial-policy'].includes(path)) return 'Legal & Compliance';
  return 'Treatments';
}

// Use the XML sitemap's inventory, including new guides and stories, without listing redirects.
const groups = new Map<string, { href: string; label: string }[]>();
for (const { loc } of generateSitemapData()) {
  const href = new URL(loc).pathname;
  const path = href.replace(/\/$/, '') || '/';
  const group = groupFor(path);
  const links = groups.get(group) ?? [];
  const label = titles[path] ?? path.slice(1).replace(/[-/]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
  links.push({ href, label });
  groups.set(group, links);
}

export const directorySections = Array.from(groups, ([heading, links]) => ({ heading, links }));
