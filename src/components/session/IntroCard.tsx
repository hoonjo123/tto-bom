import { useEffect } from "react";
import button from "@/components/ui/button.module.css";
import { WordCard } from "@/components/words/WordCard";
import { speak } from "@/lib/speak";
import type { Word } from "@/lib/words";
import { QuestionTitle } from "./QuestionTitle";
import question from "./question.module.css";

type Props = {
  word: Word;
  onNext: () => void;
  onKnown?: () => void;
};

export function IntroCard({ word, onNext, onKnown }: Props) {
  useEffect(() => speak(word.word), [word]);

  return (
    <>
      <div className={question.body}>
        <QuestionTitle>새로운 단어예요</QuestionTitle>
        <WordCard word={word} className={question.enter} />
      </div>
      <footer className={question.footer}>
        <div className={question.footerInner}>
          {onKnown && (
            <button className={question.textButton} onClick={onKnown}>
              이미 아는 단어라 안 볼래요
            </button>
          )}
          <button className={button.primary} onClick={onNext}>
            다음
          </button>
        </div>
      </footer>
    </>
  );
}
