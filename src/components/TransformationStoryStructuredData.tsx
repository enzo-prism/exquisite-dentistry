import { hasPrerenderedSchema } from '@/utils/prerenderSchema';
import React from 'react';
import { createVideoObjectSchema } from '@/utils/centralizedSchemas';
import { Helmet } from 'react-helmet-async';
import type { TransformationStory } from '@/data/transformationStories';

interface TransformationStoryStructuredDataProps {
  transformationStory: TransformationStory;
  canonicalUrl: string;
}

const TransformationStoryStructuredData: React.FC<TransformationStoryStructuredDataProps> = ({
  transformationStory: caseStudy,
  canonicalUrl
}) => {
  if (hasPrerenderedSchema('VideoObject')) return null;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: caseStudy.title,
    description: caseStudy.shortDescription,
    url: canonicalUrl,
    about: {
      "@id": "https://exquisitedentistryla.com/#business"
    }
  };

  const videoStructuredData = {
    "@context": "https://schema.org",
    ...createVideoObjectSchema({
      name: caseStudy.title,
      description: caseStudy.shortDescription,
      url: new URL(canonicalUrl).pathname,
      thumbnailUrl: caseStudy.video.poster || caseStudy.thumbnailUrl,
      contentUrl: caseStudy.video.src,
      uploadDate: caseStudy.video.uploadDate,
      duration: caseStudy.video.duration,
    }),
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(structuredData)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(videoStructuredData)}
      </script>
    </Helmet>
  );
};

export default TransformationStoryStructuredData;
