import Link from "next/link";
import styles from "./Credit.module.css";

export function Credit() {
  return (
    <p className={styles.credit}>
      단어 목록 일부는 Browne, Culligan의{" "}
      <a href="https://www.newgeneralservicelist.com/toeic-service-list">
        TOEIC Service List 1.2
      </a>
      에 한글 뜻과 예문을 더한 것이며,{" "}
      <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ko">
        CC BY-SA 4.0
      </a>
      을 따릅니다.
      <br />
      TOEIC은 ETS의 등록상표이고, 이 서비스는 ETS와 관련이
      없습니다.
      <br />
      <Link href="/privacy">개인정보처리방침</Link>
    </p>
  );
}
