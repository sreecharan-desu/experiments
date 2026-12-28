'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function RedirectContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get('code');

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white border border-zinc-200 shadow-xl rounded-2xl p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-8 h-8 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Authorization Received</h1>
        <p className="text-zinc-500 mb-8">
          Please copy the code below and paste it back into your chat with Antigravity.
        </p>

        {code ? (
          <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-6">
            <code className="text-blue-600 font-mono text-lg break-all select-all font-bold">
              {code}
            </code>
          </div>
        ) : (
          <p className="text-red-500 mb-6">
            No code found in the URL. Please make sure you were redirected here by ORCID.
          </p>
        )}

        <button
          onClick={() => {
            if (code) {
              navigator.clipboard.writeText(code);
              alert('Code copied to clipboard!');
            }
          }}
          className="w-full bg-zinc-900 text-white font-semibold py-3 rounded-xl hover:bg-zinc-800 transition-colors active:scale-95"
        >
          Copy Code
        </button>
      </div>
    </div>
  );
}

export default function RedirectUriPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RedirectContent />
    </Suspense>
  );
}
