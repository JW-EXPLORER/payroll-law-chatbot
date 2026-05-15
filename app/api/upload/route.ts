import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { config } from "@/lib/env";
import { insertDocumentChunks } from "@/lib/rag";
import { createSupabaseAdmin } from "@/lib/supabaseAdmin";
import { normalizeText } from "@/lib/text";

export const runtime = "nodejs";

function safeFileName(name: string) {
  return name.replace(/[^\p{L}\p{N}(). _-]/gu, "_").slice(0, 120);
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "PDF 파일을 선택해주세요." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "PDF 파일만 업로드할 수 있습니다." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const parser = new PDFParse({ data: buffer });
    const parsed = await parser.getText();
    await parser.destroy();
    const text = normalizeText(parsed.text || "");

    if (!text) {
      return NextResponse.json(
        {
          error:
            "PDF에서 텍스트를 추출하지 못했습니다. 스캔본은 OCR 처리가 필요합니다."
        },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdmin();
    const cleanName = safeFileName(file.name);
    const storagePath = `${crypto.randomUUID()}-${cleanName}`;

    const { error: uploadError } = await supabase.storage
      .from(config.storageBucket)
      .upload(storagePath, buffer, {
        contentType: "application/pdf",
        upsert: false
      });

    if (uploadError) {
      throw new Error(`PDF 저장 실패: ${uploadError.message}`);
    }

    const { data: document, error: documentError } = await supabase
      .from("documents")
      .insert({
        file_name: cleanName,
        storage_path: storagePath
      })
      .select("id,file_name,created_at")
      .single();

    if (documentError || !document) {
      throw new Error(`문서 정보 저장 실패: ${documentError?.message}`);
    }

    const chunkCount = await insertDocumentChunks({
      documentId: document.id,
      text
    });

    return NextResponse.json({
      document,
      chunkCount
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "업로드 실패" },
      { status: 500 }
    );
  }
}
