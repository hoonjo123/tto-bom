import styles from "./CarrotCount.module.css";

export function CarrotCount({ count }: { count: number }) {
  return (
    <p className={styles.count} aria-label={`모은 당근 ${count}개`}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M14.5 9.5C13 6.5 14 3.5 15.8 2.2c.5 1.7.4 3 0 4.3C17 5 19 4.3 20.8 4.8c-.8 2-3 3.9-6.3 4.7z"
          fill="#58b368"
        />
        <path
          d="M10.3 9.1c1.7-1.2 3.8-.9 4.9.3s1.3 3.3 0 4.9C12.5 17.5 7.5 20.5 3.7 21.3c-.7.1-1.1-.4-1-1C3.7 16.6 7 11.5 10.3 9.1z"
          fill="#f5893f"
        />
        <path
          d="M9 12.5l2.2 2M6.6 16l1.7 1.5"
          stroke="#d96b25"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span key={count} className={styles.number}>
        {count}
      </span>
    </p>
  );
}
