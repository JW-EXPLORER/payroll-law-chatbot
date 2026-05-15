"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { ChatMessage, Source } from "@/lib/types";

type DocumentRow = {
  id: string;
  file_name: string;
  created_at: string;
};

function makeId() {
  return Math.random().toString(36).slice(2);
}

async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "요청 처리 중 오류가 발생했습니다.");
  }

  return data;
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Source[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function loadDocuments() {
    try {
      const data = await readJson<{ documents: DocumentRow[] }>(
        await fetch("/api/documents")
      );
      setDocuments(data.documents);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "문서 목록 조회 실패");
    }
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];

    if (!file) {
      setUploadNotice("업로드할 PDF를 선택해주세요.");
      return;
    }

    setIsUploading(true);
    setUploadNotice("PDF를 읽고 임베딩을 만드는 중입니다. 문서가 크면 잠시 걸립니다.");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const data = await readJson<{
        document: DocumentRow;
        chunkCount: number;
      }>(
        await fetch("/api/upload", {
          method: "POST",
          body: formData
        })
      );

      setUploadNotice(
        `${data.document.file_name} 업로드 완료. ${data.chunkCount}개 문단으로 검색 준비가 끝났습니다.`
      );
      if (fileRef.current) fileRef.current.value = "";
      await loadDocuments();
    } catch (error) {
      setUploadNotice(error instanceof Error ? error.message : "업로드 실패");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setNotice("");

    try {
      const data = await readJson<{ sources: Source[] }>(
        await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: searchQuery })
        })
      );
      setSearchResults(data.sources);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "검색 실패");
    } finally {
      setIsSearching(false);
    }
  }

  async function handleAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isAsking) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { id: makeId(), role: "user", content: trimmed }
    ];

    setMessages(nextMessages);
    setQuestion("");
    setIsAsking(true);
    setNotice("");

    try {
      const data = await readJson<{ answer: string; sources: Source[] }>(
        await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: nextMessages.map(({ role, content }) => ({
              role,
              content
            }))
          })
        })
      );

      setMessages([
        ...nextMessages,
        {
          id: makeId(),
          role: "assistant",
          content: data.answer,
          sources: data.sources
        }
      ]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "답변 생성 실패");
      setMessages(nextMessages);
    } finally {
      setIsAsking(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Next.js + OpenAI API + Supabase + Vercel AI SDK</p>
          <h1>급여·4대보험 실무 챗봇 MVP</h1>
          <p className="header-copy">
            사내 PDF 자료를 업로드하면 문서에서 관련 문단을 찾아 답변하고,
            답변 아래에 출처를 표시합니다.
          </p>
        </div>
        <div className="status-card">
          <strong>현재 문서 {documents.length}개</strong>
          <span>
            Supabase Storage와 pgvector 테이블을 연결하면 업로드한 PDF가 검색
            대상이 됩니다.
          </span>
        </div>
      </header>

      <section className="workspace">
        <section className="chat-panel" aria-label="챗봇">
          <div className="messages">
            {messages.length === 0 ? (
              <div className="empty-state">
                예: “2026년 4대보험 취득 신고는 언제까지 해야 하나요?”
                <br />
                PDF를 먼저 업로드하면 답변에 문서 출처가 붙습니다.
              </div>
            ) : (
              messages.map((message) => (
                <article
                  className={`message ${message.role}`}
                  key={message.id}
                >
                  {message.content}
                  {message.sources && message.sources.length > 0 ? (
                    <div className="source-list">
                      {message.sources.map((source) => (
                        <div className="source-card" key={source.id}>
                          <strong>
                            [{source.id}] {source.fileName}
                          </strong>
                          {source.content}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))
            )}
          </div>

          <form className="composer" onSubmit={handleAsk}>
            {notice ? <div className="notice">{notice}</div> : null}
            <textarea
              aria-label="질문"
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="급여, 원천세, 4대보험 실무 질문을 입력하세요."
              value={question}
            />
            <div className="actions">
              <span className="help-text">
                문서 근거가 부족하면 답변이 보수적으로 표시됩니다.
              </span>
              <button
                className="primary-button"
                disabled={isAsking || !question.trim()}
                type="submit"
              >
                {isAsking ? "답변 생성 중" : "질문하기"}
              </button>
            </div>
          </form>
        </section>

        <aside className="side-panel" aria-label="문서 도구">
          <section className="side-section">
            <h2>PDF 업로드</h2>
            <p className="help-text">
              텍스트가 들어있는 PDF를 업로드하세요. 스캔본은 OCR 후 업로드해야
              검색됩니다.
            </p>
            <form className="stack" onSubmit={handleUpload}>
              <input
                accept="application/pdf"
                className="file-input"
                ref={fileRef}
                type="file"
              />
              <button
                className="primary-button"
                disabled={isUploading}
                type="submit"
              >
                {isUploading ? "업로드 중" : "PDF 업로드"}
              </button>
            </form>
            {uploadNotice ? <p className="notice">{uploadNotice}</p> : null}
          </section>

          <section className="side-section">
            <h2>업로드 문서 검색</h2>
            <form className="stack" onSubmit={handleSearch}>
              <input
                className="search-input"
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="예: 보수월액 변경 신고"
                value={searchQuery}
              />
              <button
                className="secondary-button"
                disabled={isSearching || !searchQuery.trim()}
                type="submit"
              >
                {isSearching ? "검색 중" : "문서 검색"}
              </button>
            </form>
            <div className="result-list">
              {searchResults.map((source) => (
                <article className="result-item" key={source.id}>
                  <strong>
                    [{source.id}] {source.fileName}
                  </strong>
                  <p>{source.content}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="side-section">
            <h2>문서 목록</h2>
            <div className="doc-list">
              {documents.length === 0 ? (
                <p className="help-text">아직 업로드된 문서가 없습니다.</p>
              ) : (
                documents.map((document) => (
                  <article className="doc-item" key={document.id}>
                    <strong>{document.file_name}</strong>
                    <p>{new Date(document.created_at).toLocaleString("ko-KR")}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        </aside>
      </section>
    </main>
  );
}
