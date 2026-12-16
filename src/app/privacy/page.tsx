import type { Metadata } from "next";
import Link from "next/link";
import styles from "./page.module.css";

const CONTACT_EMAIL = "johoon030@gmail.com";

export const metadata: Metadata = {
  title: "개인정보처리방침 | 또봄",
};

export default function PrivacyPage() {
  return (
    <main className={styles.page}>
      <Link className={styles.back} href="/">
        또봄으로 돌아가기
      </Link>
      <h1 className={styles.title}>개인정보처리방침</h1>
      <p>
        또봄은 토익 단어를 외우는 무료 웹앱입니다.
        <br />
        로그인과 학습 기록 저장에 필요한 정보만 사용합니다.
      </p>

      <section className={styles.section}>
        <h2>저장하는 정보</h2>
        <ul>
          <li>
            Google 계정 정보: 이메일, 이름, 프로필 사진 주소, Google 계정 고유
            번호
          </li>
          <li>
            학습 기록: 외운 단어, 복습 날짜와 단계, 오답노트, 학습 모드와 플랜
          </li>
          <li>접속 기록: 로그인 시각, IP 주소, 브라우저 정보</li>
        </ul>
        <p>
          Google 비밀번호는 또봄에 전달되지 않습니다. Gmail, 연락처, 드라이브
          같은 다른 Google 정보에는 접근하지 않습니다.
        </p>
      </section>

      <section className={styles.section}>
        <h2>사용하는 목적</h2>
        <ul>
          <li>로그인한 사람을 구분하고 본인의 기록만 보여주기 위해</li>
          <li>여러 기기에서 학습 기록을 이어서 쓰기 위해</li>
          <li>오류를 확인하고 서비스를 안전하게 운영하기 위해</li>
        </ul>
        <p>광고나 판매 목적으로 쓰지 않고, 다른 사람에게 팔지 않습니다.</p>
      </section>

      <section className={styles.section}>
        <h2>정보를 맡기는 곳</h2>
        <ul>
          <li>
            Supabase: 로그인과 학습 기록 저장 (데이터베이스는 서울에 있습니다)
          </li>
          <li>Vercel: 웹사이트 제공과 접속 기록 처리 (미국 회사)</li>
          <li>Google: 로그인 확인 (미국 회사)</li>
        </ul>
        <p>
          이 서비스들을 이용하는 과정에서 일부 정보가 해외에서 처리될 수
          있습니다.
        </p>
      </section>

      <section className={styles.section}>
        <h2>기기에 저장하는 정보</h2>
        <p>
          로그인 상태, 학습 기록 사본, 발음과 배경음 설정을 브라우저 저장소에
          보관합니다. 브라우저에서 사이트 데이터를 지우면 함께 삭제됩니다.
        </p>
      </section>

      <section className={styles.section}>
        <h2>보관 기간과 삭제</h2>
        <p>
          계정 정보와 학습 기록은 삭제를 요청할 때까지 보관합니다. 아래
          이메일로 요청하면 계정과 모든 학습 기록을 지체 없이 삭제합니다.
          접속 기록은 Supabase와 Vercel이 정한 기간이 지나면 삭제됩니다.
        </p>
        <p>
          저장된 정보를 확인하거나 고치고 싶을 때도 같은 이메일로 요청할 수
          있습니다.
        </p>
      </section>

      <section className={styles.section}>
        <h2>문의</h2>
        <p>
          또봄 운영자:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
        <p>내용이 바뀌면 이 페이지에 알립니다.</p>
        <p>시행일: 2026년 12월 16일</p>
      </section>
    </main>
  );
}
