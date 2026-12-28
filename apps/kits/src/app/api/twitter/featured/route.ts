import { NextResponse } from "next/server";
import { getFeaturedTweet } from "@/lib/twitter";

export const revalidate = 3600;

export async function GET() {
  try {
    const content = await getFeaturedTweet();
    return NextResponse.json(content);
  } catch (error) {
    console.error("Twitter featured error:", error);
    return NextResponse.json(
      { error: "Failed to load featured tweet" },
      { status: 500 }
    );
  }
}
