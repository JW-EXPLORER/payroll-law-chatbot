import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { buildContext, searchRelevantChunks } from "@/lib/rag";
import { config } from "@/lib/env";

export const runtime = "nodejs";

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(request: Request) {
  try {
    const { messages } = (await request.json()) as {
      messages?: IncomingMessage[];
    };

    const userMessage = [...(messages || [])]
      .reverse()
      .find((message) => message.role === "user");

    if (!userMessage?.content.trim()) {
      return NextResponse.json(
        { error: "질문을 입력해주세요." },
        { status: 400 }
      );
    }

    const sources = isSupabaseConfigured()
      ? await searchRelevantChunks(userMessage.content, 5)
      : [];
    const context = buildContext(sources);

    const result = await generateText({
      model: openai(config.chatModel),
      system: [
        "너는 한국 급여, 원천세, 4대보험 실무를 돕는 사내 업무 챗봇이다.",
        "답변은 한국어로 작성한다.",
        "업로드된 문서 근거가 있으면 문장 끝에 [1], [2]처럼 출처 번호를 붙인다.",
        "문서 근거가 부족하면 확정적으로 말하지 말고 어떤 자료가 더 필요한지 말한다.",
        "법률·세무 판단이 필요한 사안은 담당 노무사, 세무사 또는 공단 확인이 필요하다고 안내한다."
      ].join("\n"),
      prompt: [
        `질문:\n${userMessage.content}`,
        `검색된 문서 근거:\n${context}`,
        "위 근거를 우선 사용해 실무자가 바로 이해할 수 있게 답변해줘."
      ].join("\n\n")
    });

    return NextResponse.json({
      answer: result.text,
      sources
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "답변 생성 실패" },
      { status: 500 }
    );
  }
}
