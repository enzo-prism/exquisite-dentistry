
import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Star, Heart, Check, Users, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import VideoHero from '@/components/VideoHero';
import PageSEO from '@/components/seo/PageSEO';
import ImageComponent from '@/components/Image';
import InternalLinkingWidget from '@/components/InternalLinkingWidget';
import MasterStructuredData from '@/components/seo/MasterStructuredData';
import { getCanonicalUrl } from '@/utils/schemaValidation';
import { SCHEDULE_CONSULTATION_PATH } from '@/constants/urls';

const Wedding = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <MasterStructuredData 
        includeBusiness={true}
        includeWebsite={true}
        additionalSchemas={[{
          '@context': 'https://schema.org',
          '@type': 'MedicalProcedure',
          name: 'Wedding Smile Makeover',
          description: 'Comprehensive cosmetic dental treatment designed to create the perfect smile for your wedding day',
          url: getCanonicalUrl('/wedding'),
          category: 'Cosmetic Dentistry',
          bodyLocation: {
            '@type': 'BodySystem',
            name: 'Oral and Dental System'
          },
          provider: {
            '@id': 'https://exquisitedentistryla.com/#business'
          },
          performer: {
            '@id': 'https://exquisitedentistryla.com/#doctor'
          }
        }]}
      />
      <PageSEO
        title="Bridal Smile Makeover LA | Perfect Wedding Dentistry"
        description="Perfect bridal smile makeovers in Los Angeles. Quick treatments before your big day: whitening, veneers, bonding. Book your bridal consultation!"
        keywords="wedding smile makeover, bridal dentistry Los Angeles, wedding teeth whitening, bridal veneers, perfect wedding smile, cosmetic dentistry for brides"
        path="/wedding"
        ogImage="/lovable-uploads/2e2732fc-c4a6-4f21-9829-3717d9b2b36d.png"
      />

      <div className="min-h-screen page-transition-in">
        <VideoHero
          title={<>Wedding <span className="text-gold">Smile</span></>}
          subtitle="Plan your smile ahead of your wedding day, with treatment options for brides, grooms, and wedding parties matched to your timeline."
          primaryCta={{ 
            text: "Schedule Consultation",
            href: SCHEDULE_CONSULTATION_PATH
          }}
          badgeText="WEDDING SPECIALS"
          scrollIndicator={true}
          alignment="center"
        />

        <section className="py-12 md:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-sans font-semibold text-black leading-tight mb-6">
                Perfect <span className="text-gold">Timeline</span>
              </h2>
              <p className="text-lg text-black-light">
                Plan your wedding smile transformation with our timeline-based treatment options.
              </p>
              <p className="mt-4 text-sm md:text-base text-gray-500">
                Need a more realistic breakdown before you book? Read our{' '}
                <Link to="/blog/when-to-start-wedding-smile-prep-los-angeles/" className="text-gold underline-offset-4 hover:underline">
                  wedding smile prep timeline guide
                </Link>
                .
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* 6 to 12 Month Timeline */}
              <div className="bg-gray-50 p-8 rounded-sm shadow-sm">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center text-gold mr-4">
                    <Calendar size={24} />
                  </div>
                  <h3 className="text-xl font-medium">6 to 12 Months Before</h3>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Full smile makeover with porcelain veneers</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Comprehensive orthodontic treatment</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Full mouth reconstruction</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Multiple dental implants</span>
                  </li>
                </ul>
              </div>

              {/* 3 to 6 Month Timeline */}
              <div className="bg-gray-50 p-8 rounded-sm shadow-sm">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center text-gold mr-4">
                    <Star size={24} />
                  </div>
                  <h3 className="text-xl font-medium">3 to 6 Months Before</h3>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Limited veneer sets (front 6 to 8 teeth)</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Invisalign clear aligner treatment</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Gum contouring and reshaping</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Single tooth implants</span>
                  </li>
                </ul>
              </div>

              {/* 1 to 3 Month Timeline */}
              <div className="bg-gray-50 p-8 rounded-sm shadow-sm">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center text-gold mr-4">
                    <Heart size={24} />
                  </div>
                  <h3 className="text-xl font-medium">1 to 3 Months Before</h3>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Professional teeth whitening</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Cosmetic dental bonding</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Porcelain crowns</span>
                  </li>
                  <li className="flex items-start">
                    <Check size={18} className="text-gold mt-1 mr-2 shrink-0" />
                    <span>Comprehensive dental cleaning</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="md:w-1/2">
                <ImageComponent
                  src="/lovable-uploads/96c9493a-c97f-4076-b224-591c2e9c50e6.png"
                  alt="Beautiful wedding couple with perfect smiles"
                  className="w-full h-auto object-cover rounded-sm shadow-md"
                />
              </div>
              <div className="md:w-1/2">
                <h2 className="text-2xl md:text-3xl font-sans font-semibold text-black leading-tight mb-4">
                  Your Perfect <span className="text-gold">Wedding Day Smile</span>
                </h2>
                <p className="text-lg text-black-light mb-6">
                  Your wedding day is one of the most photographed days of your life. We plan wedding smile treatments around your timeline, so your smile feels comfortable and looks like you in the photos.
                </p>
                <p className="text-md text-gray-500 mb-6">
                  Serving couples getting married at Los Angeles venues including The Beverly Hills Hotel, Chateau Marmont, The London West Hollywood, Vibiana, and throughout Beverly Hills, West Hollywood, and Santa Monica.
                </p>
                <Button asChild>
                  <Link to={SCHEDULE_CONSULTATION_PATH}>Schedule Consultation</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-sans font-semibold text-black leading-tight mb-6">
                Wedding <span className="text-gold">Packages</span>
              </h2>
              <p className="text-lg text-black-light">
                Packages for brides, grooms, and wedding parties, planned around each person&apos;s timeline.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="flex flex-col gap-5 rounded-2xl border border-gold/15 bg-white p-6 shadow-[0_24px_60px_-40px_rgba(23,18,10,0.35)] sm:flex-row md:p-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-ivory text-gold">
                  <Heart className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="text-xl font-medium mb-3">Bridal Radiance Package</h3>
                  <p className="text-black-light mb-4">
                    A comprehensive package designed specifically for brides, including professional whitening, cosmetic bonding, and a full smile analysis to plan the look you want for your wedding day.
                  </p>
                  <div className="mt-auto text-sm text-black-light">
                    <span className="font-medium mr-2">Timeline:</span>
                    <span>2 to 3 appointments over 4 to 6 weeks</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-5 rounded-2xl border border-gold/15 bg-white p-6 shadow-[0_24px_60px_-40px_rgba(23,18,10,0.35)] sm:flex-row md:p-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-ivory text-gold">
                  <Star className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="text-xl font-medium mb-3">Groom's Confidence Package</h3>
                  <p className="text-black-light mb-4">
                    Tailored for grooms who want to look their best, this package includes professional whitening, dental cleaning, and minor cosmetic enhancements for a naturally handsome smile.
                  </p>
                  <div className="mt-auto text-sm text-black-light">
                    <span className="font-medium mr-2">Timeline:</span>
                    <span>1 to 2 appointments over 2 to 3 weeks</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-5 rounded-2xl border border-gold/15 bg-white p-6 shadow-[0_24px_60px_-40px_rgba(23,18,10,0.35)] sm:flex-row md:p-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-ivory text-gold">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="text-xl font-medium mb-3">Wedding Party Glow Package</h3>
                  <p className="text-black-light mb-4">
                    Group rates for bridesmaids, groomsmen, and family members, with professional cleaning and whitening for the whole wedding party.
                  </p>
                  <div className="mt-auto text-sm text-black-light">
                    <span className="font-medium mr-2">Timeline:</span>
                    <span>Single appointment, 90 minutes per person</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-5 rounded-2xl border border-gold/15 bg-white p-6 shadow-[0_24px_60px_-40px_rgba(23,18,10,0.35)] sm:flex-row md:p-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-ivory text-gold">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="text-xl font-medium mb-3">Last-Minute Touch-Up</h3>
                  <p className="text-black-light mb-4">
                    Perfect for those final weeks before the wedding. Quick whitening treatments and cosmetic touch-ups to brighten your smile for the big day.
                  </p>
                  <div className="mt-auto text-sm text-black-light">
                    <span className="font-medium mr-2">Timeline:</span>
                    <span>Same-day treatment, 60 to 90 minutes</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-sans font-semibold text-black leading-tight mb-6">
                Why Choose <span className="text-gold">Dr. Aguil</span> for Your Wedding Smile?
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-4">
                  <Heart className="h-8 w-8 text-gold" />
                </div>
                <h3 className="text-xl font-medium mb-3">Personalized Care</h3>
                <p className="text-black-light">
                  Every bride and groom is unique. We create customized treatment plans that complement your natural features and wedding style.
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-8 w-8 text-gold" />
                </div>
                <h3 className="text-xl font-medium mb-3">Flexible Scheduling</h3>
                <p className="text-black-light">
                  We understand wedding planning is hectic. Our flexible scheduling ensures your treatments fit seamlessly into your timeline.
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-4">
                  <Star className="h-8 w-8 text-gold" />
                </div>
                <h3 className="text-xl font-medium mb-3">Focused on Your Goals</h3>
                <p className="text-black-light">
                  We plan each step around the result you&apos;re hoping for, and review your smile together before your wedding day.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Wedding Smile FAQ Section */}
        <section className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Wedding Smile Frequently Asked Questions
              </h2>
              <p className="text-lg text-gray-600">
                Everything you need to know about perfecting your smile for your wedding day
              </p>
            </div>
            
            <div className="space-y-6">
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  How far in advance should I start my wedding smile treatment?
                </h3>
                <p className="text-gray-600">
                  We recommend starting 6 to 12 months before your wedding for major treatments like veneers or orthodontics. For teeth whitening, 2 to 4 weeks is usually enough. We work with your wedding timeline to plan each step.
                </p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  What if I need emergency dental work before my wedding?
                </h3>
                <p className="text-gray-600">
                  Dr. Aguil offers priority scheduling for wedding emergencies. We understand the stress of last-minute dental issues and provide same-day solutions through our{' '}
                  <Link to="/emergency-dentist/" className="text-gold underline-offset-4 hover:underline">
                    emergency dentist
                  </Link>{' '}
                  team so your smile is ready for your special day.
                </p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  Do you work with couples planning destination weddings?
                </h3>
                <p className="text-gray-600">
                  Yes. Many of our Beverly Hills clients are planning weddings in Napa Valley, Big Sur, Hawaii, and international destinations. We coordinate treatment timelines to be completed well before your travel date.
                </p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  Can you coordinate treatment for both bride and groom?
                </h3>
                <p className="text-gray-600">
                  Yes. We offer couple packages and can schedule complementary appointments. Many grooms choose teeth whitening or minor cosmetic adjustments alongside their bride.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h2 className="text-3xl md:text-4xl font-sans font-semibold text-black leading-tight mb-4">
                Build Your Wedding Smile Plan
              </h2>
              <p className="text-lg text-black-light">
                Align your timeline with the right treatments so every detail feels intentional on the big day.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: 'Porcelain Veneers',
                  description: 'Refine shape, symmetry, and color for photo-ready smiles.',
                  href: '/veneers/'
                },
                {
                  title: 'Teeth Whitening',
                  description: 'Brighten enamel in time for engagement shoots and ceremonies.',
                  href: '/teeth-whitening/'
                },
                {
                  title: 'Invisalign',
                  description: 'Discreet alignment before veneers or whitening.',
                  href: '/invisalign/'
                },
                {
                  title: 'Dental Implants',
                  description: 'Replace missing teeth with stable, natural-looking restorations.',
                  href: '/dental-implants/'
                },
                {
                  title: 'Front Teeth Veneers',
                  description: 'Target 2 to 4 teeth for fast cosmetic updates.',
                  href: '/veneers/front-teeth-veneers-los-angeles/'
                },
                {
                  title: 'Emergency Dentist',
                  description: 'Same-day relief for chipped teeth or sudden pain.',
                  href: '/emergency-dentist/'
                }
              ].map((item) => (
                <Link
                  key={item.title}
                  to={item.href}
                  className="group rounded-2xl border border-border bg-white p-6 shadow-sm transition hover:border-gold/60 hover:shadow-md"
                >
                  <h3 className="text-lg font-semibold text-black group-hover:text-gold transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm text-black-light leading-relaxed">
                    {item.description}
                  </p>
                </Link>
              ))}
            </div>

            <InternalLinkingWidget
              context="wedding"
              variant="expanded"
              currentPage="/wedding/"
              className="mt-12"
            />
          </div>
        </section>

        <section className="py-12 md:py-16 bg-black">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-sans font-semibold text-white leading-tight mb-6">
                Say "I Do" with <span className="text-gold">Confidence</span>
              </h2>
              <p className="text-lg md:text-xl text-white/80 mb-8 md:mb-10 font-light">
                Book a wedding smile consultation, and walk down the aisle with a smile that feels like you.
              </p>
              <Button size="lg" asChild>
                <Link to={SCHEDULE_CONSULTATION_PATH}>Schedule Consultation</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Wedding;
