import { FaPlay, FaShieldAlt, FaChartLine, FaStar } from 'react-icons/fa';
import LazyVideo from '@/components/shared/LazyVideo';

const FeaturedVideo = () => {
  return (
    <section
      id="featured-video"
      className="py-16 sm:py-24 bg-transparent relative overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header Section */}
        <div className="text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold tracking-wider uppercase mb-6">
            <FaStar />
            Featured Work
          </div>

          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-light text-white mb-6">
            See Innovation <br className="sm:hidden" />
            <span className="text-emerald-400 font-medium">In Motion</span>
          </h2>

          <p className="text-white/70 max-w-2xl mx-auto text-lg">
            Experience the surgical precision of SynapStore's predictive inventory engine and
            intuitive pharmacist dashboard.
          </p>
        </div>

        {/* Video Container */}
        <div className="relative max-w-5xl mx-auto">
          {/* Main Video Wrapper */}
          <div className="relative rounded-2xl sm:rounded-[2rem] p-2 sm:p-4 bg-gradient-to-b from-white/10 to-transparent border border-white/10 backdrop-blur-sm shadow-2xl">
            <div className="rounded-xl sm:rounded-[1.5rem] overflow-hidden bg-black relative aspect-video border border-white/5">
              <LazyVideo
                src="https://res.cloudinary.com/ddrj7yzyl/video/upload/f_auto:video/SynapStore_-_Intelligent_Pharmacy_Management_System_-_3_January_2026_reqawv?_s=vp"
                className="w-full h-full"
              />
            </div>

            {/* Floating Badges */}
            {/* Left Badge */}
            <div className="absolute top-1/4 -left-4 sm:-left-12 bg-black/80 backdrop-blur-md border border-white/20 p-3 sm:p-4 rounded-xl shadow-xl flex items-center gap-3 z-20 animate-bounce-slow-1">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                <FaShieldAlt className="text-sm" />
              </div>
              <span className="text-sm font-medium text-white hidden sm:block">
                Secure Database
              </span>
            </div>

            {/* Right Badge */}
            <div className="absolute bottom-1/3 -right-4 sm:-right-12 bg-black/80 backdrop-blur-md border border-white/20 p-3 sm:p-4 rounded-xl shadow-xl flex items-center gap-3 z-20 animate-bounce-slow-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                <FaChartLine className="text-sm" />
              </div>
              <span className="text-sm font-medium text-white hidden sm:block">
                Real-time Analytics
              </span>
            </div>

            {/* Bottom Badge */}
            <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 bg-black border border-white/20 px-6 py-3 rounded-full shadow-2xl flex items-center gap-4 z-20 w-max max-w-[90vw]">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-sm font-medium text-white">Full Platform Walkthrough</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider text-white/50 bg-white/5 uppercase hidden sm:inline-block">
                  2026 Edition
                </span>
              </div>
              <div className="w-px h-4 bg-white/20 mx-2 hidden sm:block"></div>
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white cursor-pointer hover:scale-110 transition-transform">
                <FaPlay className="text-xs ml-0.5" />
              </div>
            </div>
          </div>

          {/* Background Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-emerald-500/10 blur-[120px] rounded-full -z-10 pointer-events-none"></div>
        </div>
      </div>
    </section>
  );
};

export default FeaturedVideo;
