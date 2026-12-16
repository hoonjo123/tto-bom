import Link from "next/link";
import { Tomi } from "@/components/mascot/Tomi";
import type { RabbitPose } from "@/components/mascot/Rabbit";
import button from "@/components/ui/button.module.css";
import styles from "./EmptyWords.module.css";

type Props = {
  pose: RabbitPose;
  title: string;
  description: string;
};

export function EmptyWords({ pose, title, description }: Props) {
  return (
    <div className={styles.empty}>
      <Tomi pose={pose} width={140} />
      <h2 className={styles.title}>{title}</h2>
      <p>{description}</p>
      <Link className={button.secondary} href="/" scroll={false}>
        산책길로 가기
      </Link>
    </div>
  );
}
