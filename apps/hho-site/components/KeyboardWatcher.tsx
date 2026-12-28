'use client';
import { useEffect, useState } from 'react';
import { appendKey, matchesAdminShortcut } from '@/lib/site';

export default function KeyboardWatcher() {
  const [typed, setTyped] = useState('');

  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      setTyped(prev => appendKey(prev, e.key));
    };

    document.addEventListener('keydown', handleKeydown);
    return () => document.removeEventListener('keydown', handleKeydown);
  }, []);

  useEffect(() => {
    if (matchesAdminShortcut(typed)) {
      window.location.href = 'https://hhoadmin.sreecharandesu.in';
    }
  }, [typed]);

  return null;
}
