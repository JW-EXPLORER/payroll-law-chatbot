# 급여·4대보험 실무 챗봇 MVP

PDF를 업로드하면 OpenAI 임베딩으로 문서를 검색하고, GPT가 출처와 함께 답변하는 Next.js MVP입니다.

## 1. 준비물

- Node.js 20 이상
- OpenAI API Key
- Supabase 프로젝트

## 2. Supabase 설정

1. Supabase 대시보드에서 새 프로젝트를 만듭니다.
2. `Storage`에서 `payroll-pdfs` 버킷을 만듭니다. Public 설정은 꺼도 됩니다.
3. `SQL Editor`에서 [supabase/schema.sql](./supabase/schema.sql)을 복사해 실행합니다.
4. `Project Settings > API`에서 아래 값을 확인합니다.
   - Project URL
   - service_role key

## 3. 환경 변수

`.env.example` 파일을 `.env.local`로 복사한 뒤 값을 채웁니다.

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

macOS/Linux:

```bash
cp .env.example .env.local
```

```bash
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_CHAT_MODEL=gpt-5-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small

NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_STORAGE_BUCKET=payroll-pdfs
```

`SUPABASE_SERVICE_ROLE_KEY`는 서버에서만 사용합니다. 브라우저 코드에 넣지 마세요.

## 4. 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 열면 됩니다.

## 5. 사용 방법

1. 오른쪽 `PDF 업로드`에서 급여·4대보험 관련 PDF를 올립니다.
2. `업로드 문서 검색`에서 키워드를 넣어 문단 검색이 되는지 확인합니다.
3. 왼쪽 챗 영역에 질문을 입력합니다.
4. 답변 아래 `[1]`, `[2]` 출처 카드가 표시됩니다.

## 6. Vercel 배포

1. GitHub에 프로젝트를 올립니다.
2. Vercel에서 Import Project를 선택합니다.
3. Vercel Project Settings의 Environment Variables에 `.env.local` 값을 동일하게 등록합니다.
4. Deploy를 누릅니다.

## 참고한 공식 문서

- OpenAI 모델 문서: https://platform.openai.com/docs/models
- OpenAI 임베딩 문서: https://platform.openai.com/docs/guides/embeddings
- Vercel AI SDK `generateText`: https://ai-sdk.dev/docs/reference/ai-sdk-core/generate-text
- Supabase JavaScript 클라이언트: https://supabase.com/docs/reference/javascript
