import styles from "./PlanPicker.module.css";

export function FreeModeInfo({ wordCount }: { wordCount: number }) {
  return (
    <section className={styles.info}>
      <h2 className={styles.infoTitle}>모든 레슨이 열려 있어요</h2>
      <ul className={styles.infoList}>
        <li>남은 단어 {wordCount}개를 하루에 다 봐도 돼요.</li>
        <li>순서와 상관없이 원하는 레슨부터 골라요.</li>
        <li>하루 분량과 도착일이 없어요.</li>
        <li>복습은 똑같이 1일, 3일, 7일, 14일 뒤에 나와요.</li>
      </ul>
    </section>
  );
}
