import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  try {
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch URL' }, { status: response.status });
    }

    const html = await response.text();

    // 1. Try to find the specific LinkedIn certificate image class provided by user
    // <img src="..." ... class="... certificate-body__certificate-image ...">
    let imageMatch = html.match(
      /<img[^>]+src="([^"]+)"[^>]+class="[^"]*certificate-body__certificate-image[^"]*"[^>]*>/i
    );
    // Also try checking class before src
    if (!imageMatch) {
      imageMatch = html.match(
        /<img[^>]+class="[^"]*certificate-body__certificate-image[^"]*"[^>]+src="([^"]+)"[^>]*>/i
      );
    }

    // 2. Fallback to Open Graph image (og:image)
    if (!imageMatch) {
      imageMatch = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
    }

    // 3. Fallback to twitter image
    if (!imageMatch) {
      imageMatch = html.match(/<meta[^>]+name="twitter:image"[^>]+content="([^"]+)"/i);
    }

    // 4. Fallback to generic image if needed (maybe first img?) -> unsafe.

    if (imageMatch && imageMatch[1]) {
      // Decode HTML entities if necessary (usually src is straightforward but &amp; happens)
      let imageUrl = imageMatch[1].replace(/&amp;/g, '&');
      return NextResponse.json({ image: imageUrl });
    }

    return NextResponse.json({ error: 'No image found' }, { status: 404 });
  } catch (error) {
    console.error('Error fetching certificate:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
