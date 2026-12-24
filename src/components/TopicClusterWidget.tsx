import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Heart, Camera, Calendar, FileText, Sparkles } from 'lucide-react';
import { normalizeInternalHref } from '@/utils/normalizeInternalHref';

interface ClusterItem {
  title: string;
  href: string;
  description: string;
  type: 'service' | 'blog' | 'gallery' | 'testimonial' | 'consultation' | 'special';
  featured?: boolean;
}

interface TopicClusterWidgetProps {
  title: string;
  description: string;
  centralHub: ClusterItem;
  spokes: ClusterItem[];
  className?: string;
}

const TopicClusterWidget: React.FC<TopicClusterWidgetProps> = ({
  title,
  description,
  centralHub,
  spokes,
  className = ''
}) => {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'service':
        return <Star className="w-4 h-4 text-gold" />;
      case 'blog':
        return <FileText className="w-4 h-4 text-gold" />;
      case 'gallery':
        return <Camera className="w-4 h-4 text-gold" />;
      case 'testimonial':
        return <Heart className="w-4 h-4 text-gold" />;
      case 'consultation':
        return <Calendar className="w-4 h-4 text-gold" />;
      case 'special':
        return <Sparkles className="w-4 h-4 text-gold" />;
      default:
        return <ArrowRight className="w-4 h-4 text-gold" />;
    }
  };

  return (
    <div className={`rounded-2xl border border-gold/15 bg-ivory p-5 sm:p-6 ${className}`}>
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600 text-sm">{description}</p>
      </div>

      {/* Central Hub */}
      <div className="mb-6">
        <Link
          to={normalizeInternalHref(centralHub.href)}
          className="group block rounded-xl border border-gold/40 bg-white p-4 transition-all hover:border-gold hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              {getTypeIcon(centralHub.type)}
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 group-hover:text-gold transition-colors">
                {centralHub.title}
              </h4>
              <p className="text-sm text-gray-600 mt-1">
                {centralHub.description}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-gold shrink-0 group-hover:text-gold transition-colors" />
          </div>
        </Link>
      </div>

      {/* Spokes */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Related Resources</h4>
        {spokes.map((spoke, index) => (
          <Link
            key={index}
            to={normalizeInternalHref(spoke.href)}
            className="group block rounded-xl border border-gold/15 bg-white p-4 transition-all hover:border-gold/50 hover:shadow-sm"
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                {getTypeIcon(spoke.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h5 className="font-medium text-gray-900 group-hover:text-gold transition-colors text-sm">
                    {spoke.title}
                  </h5>
                  {spoke.featured && (
                    <span className="rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-gold-dark">
                      Featured
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  {spoke.description}
                </p>
              </div>
              <ArrowRight className="w-3 h-3 text-gold shrink-0 transition-colors mt-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default TopicClusterWidget;
