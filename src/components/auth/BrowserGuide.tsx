import { useEffect, useRef, useState } from "react";
import button from "@/components/ui/button.module.css";
import { Dialog } from "@/components/ui/Dialog";
import { isAndroid, openInChrome } from "@/lib/inAppBrowser";
import styles from "./BrowserGuide.module.css";

type CopyState = "idle" | "copied" | "failed";

const COPY_LABELS: Record<CopyState, string> = {
  idle: "주소 복사하기",
  copied: "복사했어요",
  failed: "주소를 길게 눌러 복사해 주세요",
};

export function BrowserGuide({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  useEffect(() => dialogRef.current?.showModal(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  return (
    <Dialog ref={dialogRef} label="브라우저에서 열기" onClose={onClose}>
      <h2 className={styles.title}>크롬이나 사파리에서 열어 주세요</h2>
      <p>
        이 앱 안에서는 Google 로그인이 막혀 있어요. 아래 주소를 복사해서
        브라우저에 붙여넣으면 로그인할 수 있어요.
      </p>
      <p className={styles.address}>{window.location.origin}</p>
      {isAndroid() && (
        <button className={button.primary} onClick={openInChrome}>
          크롬으로 열기
        </button>
      )}
      <button
        className={isAndroid() ? button.secondary : button.primary}
        onClick={copy}
      >
        {COPY_LABELS[copyState]}
      </button>
      <form method="dialog">
        <button className={styles.close}>닫기</button>
      </form>
    </Dialog>
  );
}
