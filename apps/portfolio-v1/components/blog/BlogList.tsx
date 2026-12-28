'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Calendar, ChevronRight } from 'lucide-react';
import { BlogPost } from '@/lib/blogs';

export function BlogList({ blogs }: { blogs: BlogPost[] }) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBlogs = blogs.filter(
    (blog) =>
      blog.frontmatter.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      blog.frontmatter.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div>
      {/* Search Bar */}
      <div className="relative mb-16 group max-w-lg mx-auto md:mx-0">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 group-focus-within:text-zinc-600 dark:group-focus-within:text-zinc-300 transition-colors" />
        <input
          type="text"
          placeholder="Search articles..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-[#202020] border border-[#2f2f2f] rounded-full pl-10 pr-4 py-2.5 text-sm text-[rgba(255,255,255,0.81)] placeholder-[#787774] focus:outline-none focus:ring-2 focus:ring-[#5a5a5a] transition-all shadow-sm"
        />
      </div>

      {/* Blog List */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredBlogs.length > 0 ? (
            filteredBlogs.map((blog, index) => (
              <motion.div
                key={blog.slug}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <Link
                  href={`/blogs/${blog.slug}`}
                  className="group block bg-[#202020] border border-[#2f2f2f] rounded-2xl p-6 hover:shadow-lg hover:border-[#5a5a5a] transition-all duration-300 relative overflow-hidden"
                >
                  <div className="flex flex-col md:flex-row md:items-start gap-6 relative z-10">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 text-xs font-medium text-zinc-400 mb-2">
                        <Calendar size={12} />
                        <span>
                          {new Date(blog.frontmatter.date).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <h2 className="text-xl font-bold text-white mb-2 group-hover:text-white transition-colors">
                        {blog.frontmatter.title}
                      </h2>

                      <p className="text-sm text-zinc-400 leading-relaxed line-clamp-2 md:line-clamp-none">
                        {blog.frontmatter.description}
                      </p>
                    </div>

                    <div className="hidden md:flex items-center justify-center w-8 h-8 rounded-full bg-zinc-900 text-zinc-400 group-hover:bg-white group-hover:text-black transition-all self-center transform translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100">
                      <ChevronRight size={16} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <div className="inline-block p-4 rounded-full bg-zinc-900 mb-4">
                <Search size={24} className="text-zinc-400" />
              </div>
              <p className="text-zinc-400">No articles found for "{searchQuery}".</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
