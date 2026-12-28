'use client';

import { useState, useEffect, useRef } from 'react';
import { Heart, Share2, Eye, Check } from 'lucide-react';
import { FaWhatsapp, FaLinkedin, FaXTwitter, FaLink } from 'react-icons/fa6';
import { motion, AnimatePresence } from 'framer-motion';

interface BlogStats {
  views: number;
  likes: number;
  shares: number;
}

export function BlogInteractions({ slug, title }: { slug: string; title?: string }) {
  const [stats, setStats] = useState<BlogStats>({ views: 0, likes: 0, shares: 0 });
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Click outside to close share menu
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowShareMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [slug]);

  useEffect(() => {
    let isMounted = true;
    const initStats = async () => {
      try {
        const res = await fetch(`/api/blog-stats?slug=${slug}`);
        if (!res.ok) throw new Error('Failed to fetch stats');
        const data = await res.json();

        if (isMounted) {
          setStats({
            views: data.views,
            likes: data.likes,
            shares: data.shares,
          });
          setLiked(data.hasLiked);
        }

        // Keep view counting unique per session
        const viewedKey = `viewed-${slug}`;
        if (!sessionStorage.getItem(viewedKey)) {
          sessionStorage.setItem(viewedKey, 'true');
          if (isMounted) setStats((prev) => ({ ...prev, views: prev.views + 1 }));

          await fetch('/api/blog-stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug, type: 'view' }),
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    initStats();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  const handleLike = async () => {
    // Optimistic UI update
    const previousLiked = liked;
    const previousLikesCount = stats.likes;

    setLiked(!previousLiked);
    setStats((prev) => ({
      ...prev,
      likes: previousLiked ? prev.likes - 1 : prev.likes + 1,
    }));

    try {
      const res = await fetch('/api/blog-stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, type: 'like' }),
      });

      if (!res.ok) throw new Error('Failed to update like');

      const data = await res.json();
      setStats({
        views: data.views,
        likes: data.likes,
        shares: data.shares,
      });
      setLiked(data.hasLiked);
    } catch (err) {
      console.error(err);
      // Revert on error
      setLiked(previousLiked);
      setStats((prev) => ({ ...prev, likes: previousLikesCount }));
    }
  };

  const trackShare = async () => {
    setStats((prev) => ({ ...prev, shares: prev.shares + 1 }));
    await fetch('/api/blog-stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, type: 'share' }),
    });
  };

  const handleShareClick = (platform: string) => {
    const url = window.location.href;
    const text = title || 'Check this out!';

    let shareUrl = '';

    switch (platform) {
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
        break;
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
        break;
      case 'x':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'copy':
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        trackShare();
        setShowShareMenu(false);
        return;
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank');
      trackShare();
      setShowShareMenu(false);
    }
  };

  if (loading) {
    return (
      <div className="flex gap-6 py-6 border-y border-zinc-800 my-8 animate-pulse">
        <div className="h-6 w-16 bg-zinc-800 rounded"></div>
        <div className="h-6 w-16 bg-zinc-800 rounded"></div>
        <div className="h-6 w-16 bg-zinc-800 rounded"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4 sm:gap-8 py-6 border-y border-[#2f2f2f] my-12 relative z-20">
      {/* Likes */}
      <button
        onClick={handleLike}
        className={`group flex items-center gap-2 text-sm font-medium transition-all px-4 py-2 rounded-full ${liked ? 'bg-[rgba(235,87,87,0.15)] text-[#eb5757]' : 'bg-[#202020] border border-[#2f2f2f] text-[rgba(255,255,255,0.81)] hover:bg-[#2a2a2a]'}`}
      >
        <motion.div
          whileTap={{ scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 400, damping: 10 }}
        >
          <Heart
            size={18}
            className={liked ? 'fill-current' : 'group-hover:scale-110 transition-transform'}
          />
        </motion.div>
        <span>{new Intl.NumberFormat('en-US', { notation: 'compact' }).format(stats.likes)}</span>
      </button>

      {/* Views */}
      <div className="flex items-center gap-2 text-sm font-medium text-[rgba(255,255,255,0.81)] px-4 py-2 bg-[#202020] rounded-full cursor-default border border-[#2f2f2f]">
        <Eye size={18} />
        <span>{new Intl.NumberFormat('en-US', { notation: 'compact' }).format(stats.views)}</span>
      </div>

      {/* Share Dropdown */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setShowShareMenu(!showShareMenu)}
          className="group flex items-center gap-2 text-sm font-medium text-[rgba(255,255,255,0.81)] hover:text-white transition-colors px-4 py-2 bg-[#202020] border border-[#2f2f2f] hover:bg-[#2a2a2a] rounded-full"
        >
          <Share2 size={18} className="group-hover:-rotate-12 transition-transform" />
          <span>
            {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(stats.shares)}
          </span>
        </button>

        <AnimatePresence>
          {showShareMenu && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute top-12 left-0 bg-[#202020] border border-[#2f2f2f] rounded-xl shadow-xl p-2 flex gap-1 z-50 min-w-[180px]"
            >
              <button
                onClick={() => handleShareClick('whatsapp')}
                className="p-2 hover:bg-[#2a2a2a] rounded-lg text-[rgba(255,255,255,0.81)] hover:text-white transition-colors"
                title="Share on WhatsApp"
              >
                <FaWhatsapp size={20} />
              </button>
              <button
                onClick={() => handleShareClick('linkedin')}
                className="p-2 hover:bg-[#2a2a2a] rounded-lg text-[rgba(255,255,255,0.81)] hover:text-white transition-colors"
                title="Share on LinkedIn"
              >
                <FaLinkedin size={20} />
              </button>
              <button
                onClick={() => handleShareClick('x')}
                className="p-2 hover:bg-[#2a2a2a] rounded-lg text-[rgba(255,255,255,0.81)] hover:text-white transition-colors"
                title="Share on X"
              >
                <FaXTwitter size={20} />
              </button>
              <div className="w-[1px] bg-[#2f2f2f] mx-1" />
              <button
                onClick={() => handleShareClick('copy')}
                className="flex items-center gap-2 px-2 hover:bg-[#2a2a2a] rounded-lg text-[rgba(255,255,255,0.81)] hover:text-white transition-colors w-full"
                title="Copy Link"
              >
                {copied ? <Check size={16} /> : <FaLink size={16} />}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Copied Toat (Separate from menu so it shows even if menu closes) */}
        <AnimatePresence>
          {copied && !showShareMenu && (
            <motion.div
              initial={{ opacity: 0, y: 10, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 10, x: '-50%' }}
              className="absolute -top-10 left-1/2 px-3 py-1 bg-white text-black text-xs font-bold uppercase tracking-wider rounded shadow-xl whitespace-nowrap z-50 pointer-events-none"
            >
              Link Copied!
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
