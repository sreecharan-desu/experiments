'use client';

import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';

export function ViewCounter() {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    const hasVisited = sessionStorage.getItem('visited');

    const fetchViews = async () => {
      try {
        if (!hasVisited) {
          const res = await fetch('/api/views', { method: 'POST' });
          const data = await res.json();
          setViews(data.views);
          sessionStorage.setItem('visited', 'true');
        } else {
          const res = await fetch('/api/views');
          const data = await res.json();
          setViews(data.views);
        }
      } catch (error) {
        console.error('Failed to fetch views', error);
      }
    };

    fetchViews();
  }, []);

  if (views === null) return null;

  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-xs font-bold text-zinc-500">
      <Eye size={12} className="text-zinc-400" />
      <span>{new Intl.NumberFormat('en-US').format(views)} views</span>
    </div>
  );
}
