import Link from 'next/link';
import { getAllBlogs } from '@/lib/blogs';
import { Metadata } from 'next';
import { BlogList } from '@/components/blog/BlogList';
import { ChevronLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Blogs | Sreecharan',
  description: 'Sharing my thoughts on technology, systems, and life.',
};

export default async function BlogsPage() {
  const blogs = await getAllBlogs();

  return (
    <main className="min-h-screen bg-[#191919] text-[rgba(255,255,255,0.81)] font-sans antialiased selection:bg-[rgba(45,170,219,0.3)] selection:text-white transition-colors duration-300">
      <Link
        href="/"
        className="fixed top-6 left-6 z-50 p-3 rounded-full bg-[#191919]/80 backdrop-blur border border-[#2f2f2f] shadow-sm hover:shadow-md transition-all hover:scale-105 active:scale-95 group"
        aria-label="Back to Home"
      >
        <ChevronLeft size={20} className="text-zinc-400 group-hover:text-white transition-colors" />
      </Link>

      <div className="max-w-[720px] mx-auto px-6 sm:px-12 py-12 lg:py-24">
        {/* Cover Image Placeholder (Optional - can be real if needed) */}
        {/* Cover Image Placeholder */}
        <div className="w-full h-[25vh] sm:h-[35vh] absolute top-0 left-0 z-0 opacity-40 pointer-events-none overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop"
            alt="Space Network Background"
            className="w-full h-full object-cover opacity-60"
          />
        </div>

        <div className="relative z-10 pt-[10vh]">
          <header className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
                blogs
              </h1>
            </div>
            <p className="text-lg text-zinc-400 max-w-2xl leading-relaxed">
              thoughts, tutorials, and stories about building software and exploring systems.
            </p>
          </header>

          <BlogList blogs={blogs} />
        </div>
      </div>
    </main>
  );
}
