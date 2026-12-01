import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "This endpoint has been retired. All purchases matching your verified Google email are automatically recognized and linked upon sign-in.",
      retired: true,
    },
    { status: 410 }
  );
}
