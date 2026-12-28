import Link from 'next/link';
import { getBlogBySlug, getAllBlogs } from '@/lib/blogs';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { notFound } from 'next/navigation';
import { ExternalLink, ChevronLeft } from 'lucide-react';
import { ZoomableImage } from '@/components/shared/ZoomableImage';

// Custom components with Notion-like styling for Light and Dark modes
const components = {
  a: (props: any) => (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 text-white underline decoration-zinc-600 underline-offset-4 hover:decoration-white transition-all cursor-pointer font-medium"
    >
      {props.children}
      <ExternalLink size={16} className="text-zinc-400 mb-0.5 ml-0.5" />
    </a>
  ),
  pre: (props: any) => (
    <pre
      {...props}
      className="bg-[#202020] border border-[#2f2f2f] rounded-xl p-6 overflow-x-auto text-[15px] leading-7 text-[rgba(255,255,255,0.81)] font-mono my-10 shadow-sm"
    />
  ),
  code: (props: any) => (
    <code
      {...props}
      className="bg-[rgba(235,87,87,0.15)] text-[#eb5757] px-1.5 py-0.5 rounded text-[90%] font-mono font-medium"
    />
  ),
  img: (props: any) => (
    <span className="my-12 w-full block">
      <ZoomableImage {...props} className="shadow-sm opacity-100 transition-opacity" />
    </span>
  ),
  blockquote: (props: any) => (
    <blockquote
      {...props}
      className="border-l-[3px] border-[rgba(255,255,255,0.81)] pl-6 py-2 my-10 text-[rgba(255,255,255,0.81)] text-xl leading-relaxed italic bg-[#202020] rounded-r-xl"
    />
  ),
  h1: (props: any) => (
    <h1
      {...props}
      className="text-4xl sm:text-5xl font-extrabold mt-16 mb-8 text-white tracking-tight leading-tight"
    />
  ),
  h2: (props: any) => (
    <div className="mt-14 mb-6">
      <h2
        {...props}
        className="inline-block bg-[rgba(235,87,87,0.15)] text-[#eb5757] px-1.5 py-0.5 rounded text-xl font-bold tracking-tight"
      />
    </div>
  ),
  h3: (props: any) => (
    <h3 {...props} className="text-2xl sm:text-3xl font-semibold mt-12 mb-4 text-white" />
  ),
  ul: (props: any) => (
    <ul
      {...props}
      className="list-disc list-outside ml-6 space-y-4 mb-10 text-[rgba(255,255,255,0.81)] text-[19px] sm:text-[21px] leading-[32px] sm:leading-[36px]"
    />
  ),
  ol: (props: any) => (
    <ol
      {...props}
      className="list-decimal list-outside ml-6 space-y-4 mb-10 text-[rgba(255,255,255,0.81)] text-[19px] sm:text-[21px] leading-[32px] sm:leading-[36px]"
    />
  ),
  li: (props: any) => <li {...props} className="pl-2" />,
  p: (props: any) => (
    <p
      {...props}
      className="mb-8 leading-[34px] sm:leading-[38px] text-[rgba(255,255,255,0.81)] text-[19px] sm:text-[21px] font-normal"
    />
  ),
  hr: (props: any) => <hr {...props} className="my-14 border-zinc-800" />,
};

export async function generateStaticParams() {
  const blogs = getAllBlogs();
  return blogs.map((blog) => ({
    slug: blog.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const blog = getBlogBySlug(slug);

  if (!blog) return { title: 'Post Not Found' };

  return {
    title: `${blog.frontmatter.title} | Sreecharan`,
    description: blog.frontmatter.description,
    openGraph: {
      title: blog.frontmatter.title,
      description: blog.frontmatter.description,
      type: 'article',
      url: `https://sreecharandesu.in/blogs/${slug}`,
      publishedTime: blog.frontmatter.date,
      authors: ['Sreecharan Desu'],
    },
    twitter: {
      card: 'summary_large_image',
      title: blog.frontmatter.title,
      description: blog.frontmatter.description,
    },
    alternates: {
      canonical: `/blogs/${slug}`,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

function calculateReadingTime(content: string) {
  const wordsPerMinute = 200;
  const words = content.trim().split(/\s+/).length;
  const time = Math.ceil(words / wordsPerMinute);
  return time;
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const blog = getBlogBySlug(slug);

  if (!blog) notFound();

  const readTime = calculateReadingTime(blog.content);
  const allBlogs = getAllBlogs();

  // Get 3 random blogs for suggestions (excluding current)
  const suggestedBlogs = allBlogs
    .filter((b: any) => b.slug !== slug)
    .sort(() => 0.5 - Math.random())
    .slice(0, 3);

  return (
    <main className="min-h-screen bg-[#191919] text-[rgba(255,255,255,0.81)] font-sans antialiased selection:bg-[rgba(45,170,219,0.3)] selection:text-white transition-colors duration-300">
      {/* Fixed Back Button */}
      <Link
        href="/blogs"
        className="fixed top-6 left-6 z-50 p-3 rounded-full bg-[#191919]/80 backdrop-blur border border-[#2f2f2f] shadow-sm hover:shadow-md transition-all hover:scale-105 active:scale-95 group"
        aria-label="Back to Blogs"
      >
        <ChevronLeft size={20} className="text-zinc-400 group-hover:text-white transition-colors" />
      </Link>

      {/* Full Width Cover Image */}
      {blog.frontmatter.coverImage && (
        <div className="w-full h-[40vh] md:h-[45vh] relative overflow-hidden group">
          <img
            src={blog.frontmatter.coverImage}
            alt={blog.frontmatter.title}
            className="w-full h-full object-cover object-center"
          />
        </div>
      )}

      <div className="max-w-[900px] mx-auto px-6 sm:px-12 pb-24 relative">
        <div className={blog.frontmatter.coverImage ? 'pt-8 md:-mt-20 relative z-10' : 'pt-12'}>
          {/* Title */}
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white mb-8 leading-[1.2] max-w-5xl">
            {blog.frontmatter.title}
          </h1>



          {/* Content */}
          <article className="min-w-full">
            <MDXRemote source={blog.content} components={components} />
          </article>

          {/* Date at the very end */}
          <div className="mt-16 pt-8 border-t border-[#2f2f2f] text-right">
            <div className="inline-block text-sm font-medium text-[#787774] italic">
              Published on {new Date(blog.frontmatter.date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
