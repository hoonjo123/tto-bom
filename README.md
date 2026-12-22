<p align="center">
  <img src="docs/images/cover.webp" alt="또봄, 저절로 외워지는 토익 단어" width="720">
</p>

<p align="center">
  기간만 고르면 하루 분량을 정해 주고, 문제를 풀면서 외우는 토익 단어 웹앱
</p>

<p align="center">
  <a href="https://tto-bom.vercel.app"><b>또봄 써 보기</b></a>
</p>

---

토익 단어 1,315개를 하루에 조금씩 외웁니다. Google 계정으로 로그인하면 무료로 쓸 수 있고, 휴대폰과 PC에서 기록이 이어집니다. 휴대폰 화면에 맞춰 만들었습니다.

## 화면

| 산책길 | 새 단어 | 문제 |
| :---: | :---: | :---: |
| <img src="docs/images/trail.webp" alt="레슨이 이어진 산책길과 토끼 또미" width="240"> | <img src="docs/images/word.webp" alt="단어, 발음 기호, 뜻, 예문이 있는 새 단어 화면" width="240"> | <img src="docs/images/question.webp" alt="문장에 맞는 형태를 고르고 이유를 확인한 화면" width="240"> |
| **복습 대결** | **단어장** | **마이** |
| <img src="docs/images/battle.webp" alt="복습 문제를 맞혀 늑대를 공격하는 화면" width="240"> | <img src="docs/images/words.webp" alt="외운 단어를 검색하는 단어장" width="240"> | <img src="docs/images/my.webp" alt="또미의 성장 단계와 학습 달력" width="240"> |

## 기능

### 학습

- **플랜 모드**: 15, 30, 45, 60, 90일 중에서 고르면 하루에 외울 단어 수가 정해집니다. 하루를 빼먹으면 남은 날에 나눠 줍니다.
- **일반 모드**: 모든 레슨이 열려 있습니다. 순서와 분량을 마음대로 정합니다.
- **레슨**: 단어 5개 안팎을 카드로 본 뒤 뜻 고르기, 짝 맞추기, 빈칸 넣기, 듣고 뜻 고르기, 형태 고르기, 영어 단어 고르기로 풉니다. 틀린 문제는 레슨 끝에 다시 나옵니다.
- **문법까지 확인**: 형태 고르기에서는 시제, 복수형, 품사를 묻고 답인 이유를 한 문장으로 알려 줍니다.
- **발음**: 단어와 예문을 모두 들을 수 있습니다. 미국, 영국, 호주 발음 중 기기에 있는 것을 고릅니다.

### 복습

- 외운 날부터 1일, 3일, 7일, 14일 뒤에 다시 나옵니다. 네 번 모두 맞히면 완전히 외운 단어가 됩니다.
- 복습은 여우, 늑대, 호랑이와의 대결입니다. 맞히면 공격하고, 많이 틀리면 처음부터 다시 싸웁니다.
- 틀린 단어는 오답노트에 저절로 담깁니다. 오답노트에서 무작위로 10개를 뽑아 다시 풀 수 있습니다.

### 또미 키우기

단어를 외우고 복습할수록 토끼 또미가 아기, 꼬마, 청소년, 어른, 박사로 자랍니다.

### 3D 공원 산책

| 호수 | 날기 | 단어 줍기 |
| :---: | :---: | :---: |
| <img src="docs/images/lake.webp" alt="벚꽃이 핀 호수를 바라보는 또미" width="240"> | <img src="docs/images/fly.webp" alt="날개를 펴고 벚나무 위를 나는 또미" width="240"> | <img src="docs/images/talk.webp" alt="공원에서 만난 토끼가 단어를 물어보는 화면" width="240"> |

공부하다 쉬고 싶을 때 들르는 벚꽃 공원입니다.

- 걷기, 달리기, 점프, 자전거 타기, 날개 펴고 날기
- 오리배, 달토끼 기구, 분수에 소원 빌기, 카페에서 커피 마시기
- 물음표가 뜬 토끼에게 말을 걸면 외운 단어를 물어봅니다. 맞히면 당근을 받습니다.
- 낮, 노을, 밤 중에서 고르는 시간대와 배경음 다섯 가지

## 기술

| 구분 | 사용한 것 |
| --- | --- |
| 화면 | Next.js 16 (App Router), React 19, TypeScript, CSS Modules |
| 로그인, 데이터 | Supabase (Google 로그인, PostgreSQL, Row Level Security) |
| 3D 공원 | WebGL2 |
| 소리 | Web Speech API, Web Audio API |
| 배포 | Vercel |

- **3D 공원은 라이브러리 없이 만들었습니다.** 그림자, 물에 비친 풍경, 또미의 털을 셰이더로 직접 그립니다. 화질은 세 단계이고, 느린 기기에서는 저절로 낮춥니다.
- **기록은 기기에 먼저 저장하고 서버로 올립니다.** 인터넷이 잠깐 끊겨도 학습이 이어집니다. 서버와 기록이 다르면 더 최근 것을 씁니다.
- **다른 사람의 기록은 볼 수 없습니다.** 모든 테이블에 본인 기록만 읽고 쓰는 규칙(RLS)을 걸었습니다.
- **발음은 기기에 있는 음성으로 읽습니다.** 별도 음성 API를 쓰지 않습니다.

## 실행하기

Node.js 20.9 이상과 [Supabase](https://supabase.com) 프로젝트가 필요합니다.

1. 저장소를 받고 패키지를 설치합니다.

   ```bash
   git clone https://github.com/hoonjo123/tto-bom.git
   cd tto-bom
   npm install
   ```

2. Supabase의 SQL Editor에서 `supabase` 폴더의 파일을 순서대로 실행합니다.

   ```text
   schema.sql
   02_plan.sql
   03_notes.sql
   04_mode.sql
   05_long_plan.sql
   ```

3. Supabase의 Authentication에서 Google 로그인을 켜고, Redirect URLs에 `http://localhost:3000/`을 추가합니다. Google OAuth 클라이언트를 만드는 방법은 [Supabase 문서](https://supabase.com/docs/guides/auth/social-login/auth-google)에 있습니다.

4. 프로젝트 폴더에 `.env.local` 파일을 만듭니다. Secret key는 넣지 않습니다.

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://프로젝트-ID.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

5. 개발 서버를 켜고 http://localhost:3000 을 엽니다.

   ```bash
   npm run dev
   ```

## 폴더

```text
src/
  app/          페이지
  components/   화면별 컴포넌트
  data/         단어, 예문, 문제, 발음 기호
  lib/          플랜, 복습, 문제 만들기, 저장
    park/       3D 공원
public/         그림, 소리, 공원 재질
supabase/       테이블과 권한 SQL
docs/           기획서와 README 그림
```

기능별 규칙은 [기획서](docs/기획서.md)에 정리했습니다.

## 단어 자료

단어 1,315개는 직접 고른 100개와 Browne, Culligan의 [TOEIC Service List 1.2](https://www.newgeneralservicelist.com/toeic-service-list)를 합친 것입니다. 한글 뜻, 예문, 문제를 더했고 단어 자료는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ko)을 따릅니다.

TOEIC은 ETS의 등록상표이고, 이 서비스는 ETS와 관련이 없습니다.
