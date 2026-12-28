import { ImageResponse } from 'next/og';
import { getBlogBySlug } from '@/lib/blogs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const runtime = 'nodejs';

export const alt = 'Blog Post';
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const blog = getBlogBySlug(slug);

  // Load the user icon
  const iconPath = join(process.cwd(), 'public', 'android-chrome-192x192.png');
  const iconData = await readFile(iconPath);
  const iconSrc = `data:image/png;base64,${iconData.toString('base64')}`;

  // Generate random accents for uniqueness
  const hues = [210, 260, 160, 30, 340]; // Blue, Purple, Green, Orange, Pink
  const hue = hues[Math.floor(Math.random() * hues.length)];
  const secondaryHue = (hue + 40) % 360;

  if (!blog) {
    return new ImageResponse(
      (
        <div
          style={{
            fontSize: 48,
            background: '#050505',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontFamily: 'sans-serif',
          }}
        >
          Post Not Found
        </div>
      ),
      { ...size }
    );
  }

  const { title, description, date } = blog.frontmatter;

  return new ImageResponse(
    (
      <div
        style={{
          background: '#050505',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 80,
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Generative Background Elements */}
        <div
          style={{
            position: 'absolute',
            top: '-20%',
            right: '-10%',
            width: '800px',
            height: '800px',
            background: 'transparent',
            borderRadius: '50%',
            boxShadow: `0 0 300px 100px hsl(${hue}, 80%, 60%)`,
            opacity: 0.15,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-10%',
            left: '-10%',
            width: '600px',
            height: '600px',
            background: 'transparent',
            borderRadius: '50%',
            boxShadow: `0 0 300px 100px hsl(${secondaryHue}, 80%, 60%)`,
            opacity: 0.1,
          }}
        />

        {/* Content Container */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            position: 'relative',
            zIndex: 10,
            flex: 1,
            justifyContent: 'center',
          }}
        >
          {/* Date Pill */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 10,
            }}
          >
            <div
              style={{
                padding: '6px 16px',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.15)',
                color: '#a1a1aa',
                fontSize: 20,
                background: 'rgba(255,255,255,0.03)',
              }}
            >
              {new Date(date).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          </div>

          <div
            style={{
              fontSize: 72,
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              textShadow: '0 10px 30px rgba(0,0,0,0.5)',
            }}
          >
            {title}
          </div>

          <div
            style={{
              fontSize: 32,
              color: '#d4d4d4',
              maxWidth: '85%',
              lineHeight: 1.5,
              marginTop: 10,
            }}
          >
            {description}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: 40,
            position: 'relative',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {/* User Icon */}
            <img
              src={iconSrc}
              width="64"
              height="64"
              style={{ borderRadius: '50%', border: '2px solid rgba(255,255,255,0.1)' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: 28, fontWeight: 'bold', color: '#fff' }}>Sreecharan Desu</div>
              <div style={{ fontSize: 20, color: '#a1a1aa' }}>sreecharandesu.in</div>
            </div>
          </div>

          {/* Generative Decoration in Footer */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: i === 0 ? `hsl(${hue}, 80%, 60%)` : 'rgba(255,255,255,0.2)',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
