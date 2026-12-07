
import React from 'react';
import PageSEO from '@/components/seo/PageSEO';
import PageHeader from '@/components/PageHeader';
import WebPageStructuredData from '@/components/WebPageStructuredData';
import MasterStructuredData from '@/components/seo/MasterStructuredData';
import { ADDRESS, EMAIL, PHONE_NUMBER_DISPLAY } from '@/constants/contact';
import OpenInMapsButton from '@/components/OpenInMapsButton';

const PrivacyPolicy: React.FC = () => {
  return (
    <>
      <MasterStructuredData includeBusiness={true} includeWebsite={true} />
      <WebPageStructuredData 
        title="Privacy Policy | Exquisite Dentistry Los Angeles"
        description="Read our privacy policy to understand how Exquisite Dentistry protects and handles your personal and health information in compliance with HIPAA regulations."
        url="https://exquisitedentistryla.com/privacy-policy"
        breadcrumbs={[{ name: 'Privacy Policy', url: 'https://exquisitedentistryla.com/privacy-policy' }]}
      />
      <PageSEO
        title="Privacy Policy | Exquisite Dentistry Los Angeles"
        description="Privacy Policy for Exquisite Dentistry Los Angeles. Learn how we protect and handle your personal and medical information in our Beverly Hills practice."
        keywords="dental privacy policy, HIPAA compliance, patient information protection, dental office privacy, health information security"
        path="/privacy-policy"
      />

      <PageHeader 
        title="Privacy Policy"
        subtitle="Your privacy is important to us. Learn how we protect and handle your personal information."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="prose prose-lg max-w-none">
          <p className="text-gray-600 mb-8">
            <strong>Last Updated:</strong> September 9, 2026
          </p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">1. Information We Collect</h2>
            <p className="text-gray-600 mb-4">
              We collect information you provide directly to us, such as when you schedule an appointment, 
              complete patient forms, or contact us. This may include:
            </p>
            <ul className="list-disc pl-6 text-gray-600 mb-4">
              <li>Personal identification information (name, address, phone number, email)</li>
              <li>Health information and medical history</li>
              <li>Insurance information</li>
              <li>Payment information</li>
              <li>Communication preferences</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">2. How We Use Your Information</h2>
            <p className="text-gray-600 mb-4">We use the information we collect to:</p>
            <ul className="list-disc pl-6 text-gray-600 mb-4">
              <li>Provide dental care and treatment</li>
              <li>Schedule and manage appointments</li>
              <li>Process payments and insurance claims</li>
              <li>Communicate with you about your care</li>
              <li>Send appointment reminders and follow-up care instructions</li>
              <li>Comply with legal and regulatory requirements</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">3. Information Sharing</h2>
            <p className="text-gray-600 mb-4">
              We do not sell, trade, or otherwise transfer your personal information to third parties 
              without your consent, except as described in this policy. We may share your information:
            </p>
            <ul className="list-disc pl-6 text-gray-600 mb-4">
              <li>With healthcare providers involved in your care</li>
              <li>With insurance companies for payment purposes</li>
              <li>As required by law or legal process</li>
              <li>With service providers who assist in our operations</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">4. Website Analytics and Your Choice</h2>
            <p className="text-gray-600 mb-4">
              We use Google Analytics, Vercel Web Analytics and Speed Insights to understand general website use and improve our
              marketing and visitor experience. Basic analytics can be on by default for U.S. visits to the general homepage and About page. We honor saved opt-outs, Global Privacy Control and Do Not Track. Other pages require you to choose
              &ldquo;Allow measurement.&rdquo; Advertising personalization remains off. We do not send your
              name, email address, phone number, insurance details, message, or other contact-form
              answers to Google Analytics.
            </p>
            <p className="text-gray-600 mb-4">
              We use Google&apos;s advanced consent mode. If you decline analytics, Google may receive
              limited cookieless measurement signals, while optional analytics storage remains off
              and optional Vercel analytics do not load. Google advertising storage, advertising user data, and advertising
              personalization remain off regardless of your choice.
            </p>
            <p className="text-gray-600 mb-4">
              When analytics is allowed, we may measure page views and broad actions such as clicking
              to call, schedule, or open financing information. Marketing campaign parameters may be
              retained for the browser session so a form request can be connected to its source. You
              can review or change your choice at any time using &ldquo;Privacy choices&rdquo; in the footer.
            </p>
            <p className="text-gray-600 mb-4">
              Our ChatGPT advertising landing page excludes Google Analytics, Vercel Web Analytics and Speed Insights. If you allow measurement, an isolated OpenAI Ads
              conversion tag on this website may record that our form provider accepted a new-patient
              consultation request. Test submissions and existing-patient or vendor messages are excluded. It may
              receive an ad click reference, a random event identifier, and basic browser and network
              information to measure the campaign. We do
              not provide OpenAI with the name, email address, phone number, consultation selection,
              or other answers submitted through the form.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">5. Online Consultation Requests</h2>
            <p className="text-gray-600 mb-4">
              Our online contact forms use Formspree to deliver requests to our team. Formspree may
              process the contact details and non-clinical consultation selection you choose to
              provide so that we can respond. Please do not use the initial advertising consultation
              form to send symptoms, medical history, insurance details, or other health information.
              Call the practice if you need to discuss care-specific or urgent information.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">6. Data Security</h2>
            <p className="text-gray-600 mb-4">
              We implement appropriate security measures to protect your personal information against 
              unauthorized access, alteration, disclosure, or destruction. This includes physical, 
              electronic, and administrative safeguards.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">7. Your Rights</h2>
            <p className="text-gray-600 mb-4">You have the right to:</p>
            <ul className="list-disc pl-6 text-gray-600 mb-4">
              <li>Access your personal information</li>
              <li>Request corrections to your information</li>
              <li>Request deletion of your information (subject to legal requirements)</li>
              <li>Opt-out of certain communications</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-black">8. Contact Us</h2>
            <p className="text-gray-600">
              If you have questions about this Privacy Policy, please contact us at:
            </p>
            <div className="mt-4 text-gray-600">
              <p>Exquisite Dentistry</p>
              <p>{ADDRESS}</p>
              <OpenInMapsButton source="privacy_policy_contact" className="my-2" />
              <p>Phone: {PHONE_NUMBER_DISPLAY}</p>
              <p>Email: {EMAIL}</p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
};

export default PrivacyPolicy;
