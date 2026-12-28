import dynamic from 'next/dynamic';
import Navbar from '../layout/Navbar';
import { FaComment } from 'react-icons/fa';
import { socialLinks, whatsappLink } from '@/lib/socials';

const GenerativeArtScene = dynamic(
  () => import('@/components/ui/anomalous-matter-hero').then((mod) => mod.GenerativeArtScene),
  {
    ssr: false,
    loading: () => <div className="w-full h-full bg-transparent" />,
  }
);

const Hero = () => {
  return (
    <section id="home" className="py-20 -mb-10 lg:mt-20">
      <Navbar />
      <div className="container mx-auto">
        <div className="flex flex-col items-center">
          {/* Generative Art Scene */}
          <div className="w-[24rem] lg:-mt-28 sm:w-[32rem] md:w-[36rem] lg:w-[40rem]">
            <div className="relative aspect-square rounded-full overflow-hidden bg-transparent">
              <GenerativeArtScene />
            </div>
          </div>

          {/* Text Content */}
          <div className="w-full text-center">
            <h1 className="text-3xl md:text-5xl sm:text-6xl font-extrabold text-black dark:text-white mb-5 tracking-tight leading-tight">
              Hi, I’m SreeCharan
            </h1>

            <p className="text-xl sm:text-2xl md:text-xl text-gray-600 dark:text-gray-300 mb-6 font-medium leading-relaxed">
              a <b>Full-stack engineer</b> specializing in <b>backend systems</b>, <b>API design</b>, and{' '}
              <b>scalable architectures</b>.
            </p>

            {/* Social Links */}
            <div className="flex gap-6 justify-center mb-6">
              {socialLinks.map((link, index) => (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white transition-colors duration-200"
                  aria-label={`Visit my ${link.name} profile`}
                >
                  <link.icon className="text-3xl sm:text-4xl" />
                </a>
              ))}
            </div>

            {/* Social Media Mention */}
            <p className="text-base sm:text-lg text-gray-500 dark:text-gray-400 mb-8">
              Follow me on{' '}
              <a
                href={socialLinks[2].url}
                className="text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white transition-colors duration-200 inline-flex items-center gap-1 underline underline-offset-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                𝕏
              </a>{' '}
              for insights and updates.
            </p>

            {/* WhatsApp CTA */}
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="relative inline-flex items-center gap-2 bg-white/90 dark:bg-black/90 text-black dark:text-white px-6 py-3 sm:px-7 sm:py-3.5 rounded-full font-semibold overflow-hidden border border-black/10 dark:border-white/20 hover:bg-white/70 dark:hover:bg-black/70 transition-all duration-300 shadow-md hover:shadow-lg"
              style={{
                boxShadow: '0 0 18px rgba(0, 0, 0, 0.05), 0 0 36px rgba(0, 0, 0, 0.02)',
              }}
              aria-label="Contact via WhatsApp"
            >
              <div
                className="absolute inset-0 rounded-full -z-10"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255, 255, 255, 0.3) 0%, rgba(210, 210, 230, 0.2) 100%)',
                  margin: '-1px',
                  opacity: 0.6,
                }}
              />
              <div
                className="absolute inset-0 rounded-full opacity-20"
                style={{
                  background:
                    'radial-gradient(circle at center, rgba(255, 255, 255, 0.15) 0%, transparent 70%)',
                }}
              />
              <span className="relative z-10 flex items-center gap-2">
                <FaComment className="text-xl sm:text-2xl" />
                <span className="text-base sm:text-lg">Let's talk</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
