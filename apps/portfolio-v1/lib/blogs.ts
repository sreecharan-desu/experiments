import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const contentDirectory = path.join(process.cwd(), 'content/blogs');

export interface BlogPost {
  slug: string;
  frontmatter: {
    [key: string]: any;
  };
  content: string;
}

export function getAllBlogs(): BlogPost[] {
  // Ensure directory exists
  if (!fs.existsSync(contentDirectory)) {
    return [];
  }

  const files = fs.readdirSync(contentDirectory);

  const posts = files.map((filename) => {
    const slug = filename.replace('.mdx', '').replace('.md', '');
    const markdownWithMeta = fs.readFileSync(path.join(contentDirectory, filename), 'utf-8');
    const { data: frontmatter, content } = matter(markdownWithMeta);

    return {
      slug,
      frontmatter,
      content,
    };
  });

  return posts.sort((a, b) => {
    return new Date(b.frontmatter.date).valueOf() - new Date(a.frontmatter.date).valueOf();
  });
}

export function getBlogBySlug(slug: string): BlogPost | null {
  try {
    const fullPath = path.join(contentDirectory, `${slug}.mdx`);
    const fileContents = fs.readFileSync(fullPath, 'utf8');
    const { data: frontmatter, content } = matter(fileContents);
    return { slug, frontmatter, content };
  } catch (err) {
    try {
      // Fallback to .md
      const fullPath = path.join(contentDirectory, `${slug}.md`);
      const fileContents = fs.readFileSync(fullPath, 'utf8');
      const { data: frontmatter, content } = matter(fileContents);
      return { slug, frontmatter, content };
    } catch (e) {
      return null;
    }
  }
}
