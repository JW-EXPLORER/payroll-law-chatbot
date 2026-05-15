import { NextResponse } from "next/server";
import { searchRelevantChunks } from "@/lib/rag";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { query } = (await request.json()) as { query?: string };

    if (!query?.trim()) {
      return NextResponse.json(
        { error: "검색어를 입력해주세요." },
        { status: 400 }
      );
    }

    const sources = await searchRelevantChunks(query.trim(), 8);

    return NextResponse.json({ sources });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "검색 실패" },
      { status: 500 }
    );
  }
}
