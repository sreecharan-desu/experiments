import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Award } from 'lucide-react';
import { certifications } from '@/lib/socials';
import { ZoomableImage } from '@/components/shared/ZoomableImage';

const CertificateCard = ({ cert, index }: { cert: any; index: number }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(cert.image || null);
  const [loading, setLoading] = useState(!cert.image && !!cert.link);

  useEffect(() => {
    if (imageUrl) {
      setLoading(false);
      return;
    }

    if (!cert.link || !cert.link.startsWith('http')) {
      setLoading(false);
      return;
    }

    const cacheKey = `cert_meta_${cert.link}`;
    const cachedData = localStorage.getItem(cacheKey);

    if (cachedData) {
      setImageUrl(cachedData);
      setLoading(false);
      return;
    }

    const fetchImage = async () => {
      try {
        const res = await fetch(`/api/certificate?url=${encodeURIComponent(cert.link)}`);
        const data = await res.json();
        if (data.image) {
          setImageUrl(data.image);
          localStorage.setItem(cacheKey, data.image);
        }
      } catch (e) {
      } finally {
        setLoading(false);
      }
    };

    fetchImage();
  }, [cert.link, imageUrl]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="group flex flex-col gap-3"
    >
      {/* Image Area - Premium Gallery Feel */}
      <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-zinc-900 border border-white/5 highlight-white/5 shadow-sm transition-all duration-500 hover:shadow-md hover:border-white/10">
        {imageUrl ? (
          <ZoomableImage
            src={imageUrl}
            alt={cert.title}
            className="w-full h-full object-cover rounded-none border-none"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/50">
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-zinc-600" />
            ) : (
              <Award className="w-10 h-10 text-zinc-800" strokeWidth={1} />
            )}
          </div>
        )}
      </div>

      {/* Minimal Meta Info */}
      <div className="flex flex-col gap-1 px-1">
        <div className="flex items-center justify-between text-[10px] tracking-wider uppercase text-zinc-500 font-medium">
          <span>{cert.issuer}</span>
          <span className="font-mono opacity-70">{cert.date}</span>
        </div>

        <h3 className="text-sm font-semibold text-zinc-300 leading-snug group-hover:text-white transition-colors line-clamp-2">
          {cert.link ? (
            <a
              href={cert.link}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline decoration-zinc-600 underline-offset-4"
            >
              {cert.title}
            </a>
          ) : (
            cert.title
          )}
        </h3>

        {cert.badge && (
          <div className="mt-1">
            {cert.badgeLink ? (
              <a
                href={cert.badgeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors border border-emerald-500/20"
              >
                {cert.badge}
              </a>
            ) : (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest text-emerald-500/80 border border-transparent">
                {cert.badge}
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

const Certifications = () => {
  const [showAll, setShowAll] = useState(false);
  const visibleCerts = showAll ? certifications : certifications.slice(0, 3);

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="container mx-auto px-6 max-w-7xl relative z-10">
        <div className="mb-20">
          <motion.h2
            className="text-4xl sm:text-5xl font-bold text-white mb-6 tracking-tight"
            initial={{ opacity: 0, y: -20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Certifications
          </motion.h2>
          <motion.div
            className="h-1 w-20 bg-white/20 rounded-full"
            initial={{ width: 0 }}
            whileInView={{ width: 80 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 mb-12">
          {visibleCerts.map((cert, idx) => (
            <CertificateCard key={`${cert.title}-${idx}`} cert={cert} index={idx} />
          ))}
        </div>

        {certifications.length > 3 && (
          <div className="flex justify-center">
            <button
              onClick={() => setShowAll(!showAll)}
              className="px-6 py-2.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-sm font-medium transition-all backdrop-blur-sm flex items-center gap-2"
            >
              {showAll ? 'Show Less' : 'Show More'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default Certifications;
