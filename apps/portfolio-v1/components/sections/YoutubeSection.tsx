'use client';

import { useState, useRef } from 'react';
import { FaYoutube, FaPlay } from 'react-icons/fa6';

interface VideoData {
  id: string;
  title: string;
  description: string;
  embedUrl: string;
}

const VideoCard = ({ video }: { video: VideoData }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const thumbnailUrl = `https://img.youtube.com/vi/${video.id}/maxresdefault.jpg`;

  const handlePlay = () => {
    if (iframeRef.current) {
      iframeRef.current.classList.remove('hidden');
      iframeRef.current.src = `${video.embedUrl}&autoplay=1`;
    }
    setIsPlaying(true);
  };

  return (
    <article className="flex flex-col bg-zinc-950/60 border border-white/10 rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 hover:border-white/20 hover:shadow-red-500/5 hover:-translate-y-1">
      {/* Facade / Video Player Area */}
      <div className="relative aspect-video w-full bg-black overflow-hidden">
        <iframe
          ref={iframeRef}
          title={video.title}
          className={`w-full h-full border-none absolute inset-0 ${isPlaying ? 'block' : 'hidden'}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        ></iframe>

        {!isPlaying && (
          <div
            className="absolute inset-0 w-full h-full cursor-pointer group"
            onClick={handlePlay}
            role="button"
            aria-label={`Play video: ${video.title}`}
          >
            {/* YouTube Thumbnail */}
            <img
              src={thumbnailUrl}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 group-hover:brightness-90"
              loading="lazy"
            />
            {/* Subtle Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent pointer-events-none" />

            {/* Premium Custom Play Button Overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-red-600/90 border border-white/20 flex items-center justify-center text-white shadow-xl shadow-red-600/30 transform transition-all duration-300 group-hover:scale-110 group-hover:bg-red-500 group-hover:shadow-red-500/50">
                <FaPlay className="text-xl ml-1 animate-pulse" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video Content Text */}
      <div className="p-6 flex flex-col justify-between flex-1">
        <div>
          <h3 className="text-lg sm:text-xl font-semibold text-white mb-3 line-clamp-2 leading-snug hover:text-red-400 transition-colors">
            {video.title}
          </h3>
          <p className="text-zinc-400 text-sm leading-relaxed line-clamp-3 mb-4">
            {video.description}
          </p>
        </div>
        <div className="flex items-center gap-2 mt-2 pt-4 border-t border-white/10">
          <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest text-red-400 bg-red-500/10 border border-red-500/20">
            Video Guide
          </span>
          <span className="text-zinc-500 text-xs font-mono">• 2026</span>
        </div>
      </div>
    </article>
  );
};

const YouTubeSection = () => {
  const videos: VideoData[] = [
    {
      id: 'EE9Q8NBRvRw',
      title: 'We built SANCHARA - Smart Travel Data Collection Platform for NATPAC',
      description:
        "Team Singularity's solution for Smart India Hackathon 2025 (PS 25082) - a modern mobile-first platform developed for the National Transportation Planning and Research Centre (NATPAC) in Kerala.",
      embedUrl: 'https://www.youtube.com/embed/EE9Q8NBRvRw?si=4ceV6dMs9LKaIamU&controls=0',
    },
    {
      id: 'bcs258s7ZHs',
      title: 'I Built My Own College Management System – UniZ',
      description:
        'An integrated governance suite for students, faculty, and admin. Empowering university management with unified gradebooks, real-time attendance, and automated event calendars.',
      embedUrl: 'https://www.youtube.com/embed/bcs258s7ZHs?si=8cy8XVO1COEaCibd&controls=0',
    },
    {
      id: 'NNn5tE7j47Y',
      title: 'We built VisionixAI - An automatic Zone detection system powered by AI',
      description:
        'VisionixAI is a smart, zone-based computer-vision automation platform. Turn any standard CCTV camera into a smart sensor to track, monitor, and analyze zone occupancy in real-time.',
      embedUrl: 'https://www.youtube.com/embed/NNn5tE7j47Y?si=yk9oVRbiNkOa0bUK&controls=0',
    },
  ];

  return (
    <section id="youtube" className="py-20 bg-transparent relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold tracking-wider uppercase mb-6">
            <FaYoutube />
            My YouTube Channel
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-light text-white mb-6">
            Curation of <span className="text-red-500 font-medium">My Content</span>
          </h2>
          <p className="text-white/70 max-w-2xl mx-auto text-lg">
            Deep dives into tech stacks, quantum protocols, and hands-on system designs.
          </p>
        </div>

        {/* Videos Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>

        {/* Call to Action Footer */}
        <div className="text-center mt-16 pt-8 border-t border-white/10">
          <a
            href="https://www.youtube.com/@mrsreecharan"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-6 py-3 rounded-full border border-white/10 bg-white/5 hover:bg-red-600 hover:border-red-600 text-zinc-300 hover:text-white font-medium transition-all duration-300"
          >
            <FaYoutube className="text-xl" />
            <span>Subscribe to @mrsreecharan now</span>
          </a>
        </div>
      </div>

      {/* Subtle Glow Background Accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] bg-red-500/5 blur-[150px] rounded-full -z-10 pointer-events-none"></div>
    </section>
  );
};

export default YouTubeSection;
