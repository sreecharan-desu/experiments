import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const runtime = 'nodejs';

export const alt = 'blogs | sreecharan desu.';
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default async function Image() {
  const iconPath = join(process.cwd(), 'public', 'android-chrome-192x192.png');
  const iconData = await readFile(iconPath);
  const iconSrc = `data:image/png;base64,${iconData.toString('base64')}`;

  const hues = [210, 260, 160, 30, 340];
  const hue = hues[Math.floor(Math.random() * hues.length)];
  const secondaryHue = (hue + 40) % 360;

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
          <div
            style={{
              fontSize: 120,
              marginBottom: 20,
            }}
          >
            ✍️
          </div>

          <div
            style={{
              fontSize: 90,
              fontWeight: 900,
              color: '#ffffff',
              letterSpacing: '-0.03em',
              lineHeight: 1,
              textShadow: '0 10px 30px rgba(0,0,0,0.5)',
            }}
          >
            blogs
          </div>

          <div
            style={{
              fontSize: 36,
              color: '#d4d4d4',
              maxWidth: '80%',
              lineHeight: 1.5,
              marginTop: 10,
            }}
          >
            Thoughts, tutorials, and stories about building software and exploring systems.
          </div>
        </div>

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

          <div style={{ fontSize: 20, color: '#737373', letterSpacing: '2px', fontWeight: 'bold' }}>
            BLOGS
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
