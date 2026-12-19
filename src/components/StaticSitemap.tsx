import React from 'react';
import { Link } from 'react-router-dom';
import { directorySections } from '@/utils/siteDirectory';
import PageSEO from '@/components/seo/PageSEO';

const StaticSitemap = () => {
  return (
    <>
      <PageSEO
        title="Website Directory & Sitemap | Exquisite Dentistry LA"
        description="Explore every page of Exquisite Dentistry in Los Angeles. Jump to cosmetic dentistry services, patient resources, testimonials, and legal policies from one organized sitemap."
        path="/sitemap"
        keywords="Exquisite Dentistry sitemap, dental site map, Los Angeles cosmetic dentist pages, patient resources"
      />

      <div className="min-h-screen bg-gradient-subtle">
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto">
            <header className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl font-bold text-primary mb-4">
                Site Map
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Find a treatment, plan your visit, or browse patient stories and guides.
              </p>
            </header>

            <div className="space-y-8 mb-8">
              {directorySections.map(({ heading, links }) => (
                <section key={heading} className="bg-card p-6 rounded-lg shadow-sm border">
                  <h2 className="text-2xl font-semibold text-foreground mb-4">{heading}</h2>
                  <ul className="grid gap-x-8 sm:grid-cols-2">
                    {links.map(({ href, label }) => (
                      <li key={href} className="min-w-0">
                        <Link
                          to={href}
                          className="flex min-h-11 items-center py-2 text-gold-dark hover:underline underline-offset-4 [overflow-wrap:anywhere]"
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            {/* Additional Resources */}
            <section className="bg-gradient-to-r from-gold/10 to-primary/10 p-6 rounded-lg border">
              <h2 className="text-xl font-semibold text-primary mb-4">
                Additional Resources
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <a 
                  href="/sitemap.xml" 
                  className="flex items-center p-3 bg-card rounded border hover:border-gold transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="text-gold mr-2">🗺️</span>
                  <span>XML Sitemap</span>
                </a>
                <a 
                  href="/robots.txt" 
                  className="flex items-center p-3 bg-card rounded border hover:border-gold transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="text-gold mr-2">🤖</span>
                  <span>Robots.txt</span>
                </a>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
};

export default StaticSitemap;
