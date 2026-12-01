import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "This endpoint has been retired. SceneCue now uses Google Authentication to automatically recognize and access your purchases.",
      retired: true,
    },
    { status: 410 }
  );
}
