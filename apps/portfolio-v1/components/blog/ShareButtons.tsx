'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { FaXTwitter, FaLinkedin, FaWhatsapp, FaRedditAlien, FaTelegram } from 'react-icons/fa6';

interface ShareButtonsProps {
  title: string;
  slug: string;
}

export function ShareButtons({ title, slug }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const url = `https://sreecharandesu.in/blogs/${slug}`;
  const encodedTitle = encodeURIComponent(title);
  const encodedUrl = encodeURIComponent(url);

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-4 mt-8 pt-8 border-t border-[#efefef] dark:border-[#2f2f2f]">
      <span className="text-sm font-medium text-[#787774] dark:text-[#9b9b9b]">
        Share this post:
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={handleCopy}
          className="p-2 rounded-full bg-[#f0f0f0] dark:bg-[#2f2f2f] text-[#37352f] dark:text-[#d4d4d4] hover:bg-[#e0e0e0] dark:hover:bg-[#3f3f3f] transition-colors"
          title="Copy Link"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>

        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-full bg-[#f0f0f0] dark:bg-[#2f2f2f] text-[#37352f] dark:text-[#d4d4d4] hover:bg-[#e0e0e0] dark:hover:bg-[#3f3f3f] hover:text-black dark:hover:text-white transition-colors"
          title="Share on X (Twitter)"
        >
          <FaXTwitter size={16} />
        </a>

        <a
          href={`https://www.linkedin.com/shareArticle?mini=true&url=${encodedUrl}&title=${encodedTitle}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-full bg-[#f0f0f0] dark:bg-[#2f2f2f] text-[#37352f] dark:text-[#d4d4d4] hover:bg-[#e0e0e0] dark:hover:bg-[#3f3f3f] hover:text-[#0077b5] dark:hover:text-[#0a66c2] transition-colors"
          title="Share on LinkedIn"
        >
          <FaLinkedin size={16} />
        </a>

        <a
          href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-full bg-[#f0f0f0] dark:bg-[#2f2f2f] text-[#37352f] dark:text-[#d4d4d4] hover:bg-[#e0e0e0] dark:hover:bg-[#3f3f3f] hover:text-[#25D366] transition-colors"
          title="Share on WhatsApp"
        >
          <FaWhatsapp size={16} />
        </a>

        <a
          href={`https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-full bg-[#f0f0f0] dark:bg-[#2f2f2f] text-[#37352f] dark:text-[#d4d4d4] hover:bg-[#e0e0e0] dark:hover:bg-[#3f3f3f] hover:text-[#FF4500] transition-colors"
          title="Share on Reddit"
        >
          <FaRedditAlien size={16} />
        </a>

        <a
          href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-full bg-[#f0f0f0] dark:bg-[#2f2f2f] text-[#37352f] dark:text-[#d4d4d4] hover:bg-[#e0e0e0] dark:hover:bg-[#3f3f3f] hover:text-[#0088cc] transition-colors"
          title="Share on Telegram"
        >
          <FaTelegram size={16} />
        </a>
      </div>
    </div>
  );
}
