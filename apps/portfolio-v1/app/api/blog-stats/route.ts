import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import mongoose from 'mongoose';

// Define the BlogStats schema
// Define the BlogStat schema
const BlogStatSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  shares: { type: Number, default: 0 },
});

// Define BlogLike schema to track individual likes
const BlogLikeSchema = new mongoose.Schema({
  slug: { type: String, required: true },
  ip: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
// Compound index to ensure one like per IP per slug
BlogLikeSchema.index({ slug: 1, ip: 1 }, { unique: true });

// Avoid recompiling models
const BlogStat = mongoose.models.BlogStat || mongoose.model('BlogStat', BlogStatSchema);
const BlogLike = mongoose.models.BlogLike || mongoose.model('BlogLike', BlogLikeSchema);

async function getIp(request: Request): Promise<string> {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  return 'unknown';
}

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');
    const ip = await getIp(request);

    if (!slug) {
      return NextResponse.json({ error: 'Slug is required' }, { status: 400 });
    }

    let stats = await BlogStat.findOne({ slug });

    if (!stats) {
      stats = await BlogStat.create({ slug, views: 0, likes: 0, shares: 0 });
    }

    // Check if this IP has liked this post
    const distinctLike = await BlogLike.findOne({ slug, ip });

    return NextResponse.json({
      views: stats.views,
      likes: stats.likes,
      shares: stats.shares,
      hasLiked: !!distinctLike,
    });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { slug, type } = body;
    const ip = await getIp(request);

    if (!slug || !['view', 'like', 'share'].includes(type)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    let stats = await BlogStat.findOne({ slug });

    if (!stats) {
      stats = await BlogStat.create({ slug, views: 0, likes: 0, shares: 0 });
    }

    if (type === 'view') {
      stats.views += 1;
    }

    if (type === 'share') {
      stats.shares += 1;
    }

    let hasLiked = false;
    if (type === 'like') {
      const existingLike = await BlogLike.findOne({ slug, ip });
      if (existingLike) {
        // Unlike: remove record and decrement count
        await BlogLike.deleteOne({ _id: existingLike._id });
        stats.likes = Math.max(0, stats.likes - 1);
        hasLiked = false;
      } else {
        // Like: create record and increment count
        await BlogLike.create({ slug, ip });
        stats.likes += 1;
        hasLiked = true;
      }
    } else {
      // For non-like events, just check status
      const existingLike = await BlogLike.findOne({ slug, ip });
      hasLiked = !!existingLike;
    }

    await stats.save();

    return NextResponse.json({
      views: stats.views,
      likes: stats.likes,
      shares: stats.shares,
      hasLiked,
    });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
