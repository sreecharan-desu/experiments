import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import mongoose from 'mongoose';

// Define the Views schema
const ViewSchema = new mongoose.Schema({
  count: { type: Number, default: 0 },
});

// Avoid recompiling model
const View = mongoose.models.View || mongoose.model('View', ViewSchema);

async function getViews() {
  await dbConnect();
  let viewDoc = await View.findOne();
  if (!viewDoc) {
    viewDoc = await View.create({ count: 0 });
  }
  return viewDoc.count;
}

async function incrementViews() {
  await dbConnect();
  let viewDoc = await View.findOne();
  if (!viewDoc) {
    viewDoc = await View.create({ count: 1 });
  } else {
    viewDoc.count += 1;
    await viewDoc.save();
  }
  return viewDoc.count;
}

export async function GET() {
  try {
    const views = await getViews();
    return NextResponse.json({ views });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ views: 0 }, { status: 500 });
  }
}

export async function POST() {
  try {
    const views = await incrementViews();
    return NextResponse.json({ views });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ views: 0 }, { status: 500 });
  }
}
