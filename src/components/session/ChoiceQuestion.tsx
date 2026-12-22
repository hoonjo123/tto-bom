import { useEffect, useState } from "react";
import type { Battle } from "@/components/battle/BattleScene";
import { Icon } from "@/components/ui/Icon";
import { Pronunciation } from "@/components/words/Pronunciation";
import type { ChoiceType, Option, Question, Sentence } from "@/lib/quiz";
import { speak } from "@/lib/speak";
import type { Word } from "@/lib/words";
import { getWordStyle } from "@/components/words/getWordStyle";
import { GradedQuestion } from "./GradedQuestion";
import { useCheck } from "./useCheck";
import question from "./question.module.css";
import styles from "./ChoiceQuestion.module.css";

type Props = {
  question: Extract<Question, { kind: "choice" }>;
  battle?: Battle;
  streak: number;
  onNext: (isCorrect: boolean) => void;
  onWrong: () => void;
  onStopListening: () => void;
};

const TITLES: Record<ChoiceType, string> = {
  meaning: "무슨 뜻일까요?",
  word: "영어로 무엇일까요?",
  listen: "들리는 단어의 뜻은?",
  blank: "빈칸에 들어갈 단어는?",
  form: "알맞은 형태를 고르세요",
};

function SentencePrompt({
  sentence: { parts, translation },
  isChecked,
  isCompact,
  picked,
}: {
  sentence: Sentence;
  isChecked: boolean;
  isCompact: boolean;
  picked: Option | null;
}) {
  const [before, answer, after] = parts;

  return (
    <div className={isCompact ? styles.compact : undefined}>
      <p className={styles.sentence} lang="en">
        {before}
        <span className={styles.blank}>
          {isChecked ? answer : (picked?.text ?? " ")}
        </span>
        {after}
      </p>
      {isChecked && <p className={styles.translation}>{translation}</p>}
    </div>
  );
}

function WordPrompt({ type, word }: { type: ChoiceType; word: Word }) {
  if (type === "word") {
    return <p className={question.korean}>{word.meaning}</p>;
  }
  if (type === "listen") {
    return (
      <button
        className={styles.listen}
        onClick={() => speak(word.word)}
        aria-label="다시 듣기"
      >
        <Icon name="sound" size={40} />
      </button>
    );
  }
  return (
    <div className={styles.wordRow}>
      <div>
        <p className={styles.word} style={getWordStyle(word)} lang="en">
          {word.word}
        </p>
        <Pronunciation wordId={word.id} />
      </div>
      <button
        className={question.sound}
        onClick={() => speak(word.word)}
        aria-label="단어 듣기"
      >
        <Icon name="sound" />
      </button>
    </div>
  );
}

export function ChoiceQuestion({
  question: { type, word, options, sentence, reason },
  battle,
  streak,
  onNext,
  onWrong,
  onStopListening,
}: Props) {
  const [picked, setPicked] = useState<Option | null>(null);
  const isCorrect = picked?.isAnswer ?? false;
  const isKorean = type === "meaning" || type === "listen";
  const { isChecked, check } = useCheck({
    isCorrect,
    streak,
    speech: sentence?.parts.join("") ?? word.word,
    onWrong,
  });

  useEffect(() => {
    if (type === "listen") {
      speak(word.word);
    }
  }, [type, word]);

  const pick = (option: Option) => {
    setPicked(option);
    if (!isKorean) {
      speak(option.text);
    }
  };

  const getResultClass = (option: Option) => {
    if (!isChecked) {
      return "";
    }
    if (option.isAnswer) {
      return styles.optionCorrect;
    }
    return option === picked ? styles.optionWrong : "";
  };

  return (
    <GradedQuestion
      title={TITLES[type]}
      prompt={
        sentence ? (
          <SentencePrompt
            sentence={sentence}
            isChecked={isChecked}
            isCompact={battle !== undefined}
            picked={picked}
          />
        ) : (
          <WordPrompt type={type} word={word} />
        )
      }
      word={word}
      battle={battle}
      streak={streak}
      reason={reason}
      isReady={picked !== null}
      isChecked={isChecked}
      isCorrect={isCorrect}
      onCheck={check}
      onNext={onNext}
    >
      <fieldset
        className={`${battle ? styles.options : styles.meanings} ${question.enter}`}
        disabled={isChecked}
        lang={isKorean ? undefined : "en"}
      >
        <legend className={question.legend}>보기</legend>
        {options.map((option) => (
          <button
            key={option.text}
            className={`${styles.option} ${getResultClass(option)}`}
            aria-pressed={option === picked}
            onClick={() => pick(option)}
          >
            {option.text}
          </button>
        ))}
      </fieldset>
      {type === "listen" && !isChecked && (
        <button className={question.textButton} onClick={onStopListening}>
          지금은 듣기 어려워요
        </button>
      )}
    </GradedQuestion>
  );
}
