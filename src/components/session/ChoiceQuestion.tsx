import { useEffect, useState } from "react";
import { BattleScene, type Battle } from "@/components/battle/BattleScene";
import { Tomi } from "@/components/mascot/Tomi";
import { NoteButton } from "@/components/notes/NoteButton";
import button from "@/components/ui/button.module.css";
import { Icon } from "@/components/ui/Icon";
import { Pronunciation } from "@/components/words/Pronunciation";
import { playCorrectSound, playWrongSound } from "@/lib/effects";
import { MONSTER_NAMES } from "@/lib/monster";
import type { ChoiceType, Question } from "@/lib/quiz";
import { speak } from "@/lib/speak";
import { getShortMeaning, splitExample, type Word } from "@/lib/words";
import { QuestionTitle } from "./QuestionTitle";
import { ResultBadge } from "./ResultBadge";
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

const SPEAK_DELAY_MS = 480;
const MIN_SHOWN_STREAK = 3;

const TITLES: Record<ChoiceType, string> = {
  meaning: "무슨 뜻일까요?",
  word: "영어로 무엇일까요?",
  blank: "빈칸에 들어갈 단어는?",
  listen: "들리는 단어를 고르세요",
};

function getResultTitle(isCorrect: boolean, battle: Battle | undefined) {
  if (battle) {
    const name = MONSTER_NAMES[battle.monster];
    if (isCorrect) {
      return `맞았어요! ${name}에게 명중!`;
    }
    return battle.tomiHp <= 1 ? "또미가 쓰러졌어요" : `앗, ${name}의 공격!`;
  }
  return isCorrect ? "맞았어요!" : "괜찮아요, 또 봐요";
}

function Blank({ word, isChecked, picked }: {
  word: Word;
  isChecked: boolean;
  picked: Word | null;
}) {
  const [before, target, after] = splitExample(word);

  return (
    <>
      <p className={styles.sentence} lang="en">
        {before}
        <span className={styles.blank}>
          {isChecked ? target : (picked?.word ?? " ")}
        </span>
        {after}
      </p>
      <p className={styles.translation}>{word.exampleKo}</p>
    </>
  );
}

function Prompt({ type, word, isChecked, picked }: {
  type: ChoiceType;
  word: Word;
  isChecked: boolean;
  picked: Word | null;
}) {
  switch (type) {
    case "meaning":
      return (
        <div className={styles.wordRow}>
          <div>
            <p className={styles.word} lang="en">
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
    case "word":
      return <p className={styles.korean}>{word.meaning}</p>;
    case "blank":
      return <Blank word={word} isChecked={isChecked} picked={picked} />;
    case "listen":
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
}

export function ChoiceQuestion({
  question: { type, word, options },
  battle,
  streak,
  onNext,
  onWrong,
  onStopListening,
}: Props) {
  const [picked, setPicked] = useState<Word | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const isCorrect = picked?.id === word.id;
  const isKorean = type === "meaning";
  const nextStreak = streak + 1;

  useEffect(() => {
    if (type === "listen") {
      speak(word.word);
    }
  }, [type, word]);

  useEffect(() => {
    if (!isChecked || type === "listen") {
      return;
    }
    const timer = setTimeout(
      () => speak(type === "blank" ? word.example : word.word),
      SPEAK_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [isChecked, type, word]);

  const pick = (option: Word) => {
    setPicked(option);
    if (type === "word" || type === "blank") {
      speak(option.word);
    }
  };

  const check = () => {
    setIsChecked(true);
    if (isCorrect) {
      playCorrectSound(nextStreak);
    } else {
      playWrongSound();
      onWrong();
    }
  };

  const getResultClass = (option: Word) => {
    if (!isChecked) {
      return "";
    }
    if (option.id === word.id) {
      return styles.optionCorrect;
    }
    return option === picked ? styles.optionWrong : "";
  };

  return (
    <>
      <div className={question.body}>
        {battle && (
          <BattleScene
            battle={battle}
            result={isChecked ? (isCorrect ? "hit" : "missed") : "none"}
          />
        )}
        <QuestionTitle>{TITLES[type]}</QuestionTitle>
        <div className={`${styles.prompt} ${question.enter}`}>
          {!battle && (
            <Tomi pose="read" width={104} className={styles.rabbit} />
          )}
          <div className={`${styles.bubble} ${battle ? styles.plain : ""}`}>
            <Prompt
              type={type}
              word={word}
              isChecked={isChecked}
              picked={picked}
            />
          </div>
        </div>
        <fieldset
          className={`${isKorean && !battle ? styles.meanings : styles.options} ${question.enter}`}
          disabled={isChecked}
          lang={isKorean ? undefined : "en"}
        >
          <legend className={styles.legend}>보기</legend>
          {options.map((option) => (
            <button
              key={option.id}
              className={`${styles.option} ${getResultClass(option)}`}
              aria-pressed={option === picked}
              onClick={() => pick(option)}
            >
              {isKorean ? getShortMeaning(option) : option.word}
            </button>
          ))}
        </fieldset>
        {type === "listen" && !isChecked && (
          <button className={question.textButton} onClick={onStopListening}>
            지금은 듣기 어려워요
          </button>
        )}
      </div>
      <footer
        className={`${question.footer} ${isChecked ? (isCorrect ? question.correct : question.wrong) : ""}`}
      >
        <div className={question.footerInner}>
          <div role="status">
            {isChecked && (
              <div className={`${styles.result} ${battle ? styles.compact : ""}`}>
                {!battle && (
                  <Tomi
                    pose={isCorrect ? "happy" : "comfort"}
                    width={84}
                    className={isCorrect ? styles.jumping : ""}
                  />
                )}
                <div className={styles.resultText}>
                  <strong className={styles.resultTitle}>
                    <ResultBadge isCorrect={isCorrect} />
                    {getResultTitle(isCorrect, battle)}
                  </strong>
                  {isCorrect && nextStreak >= MIN_SHOWN_STREAK && (
                    <span className={styles.streak}>
                      {nextStreak}번 연속 정답!
                    </span>
                  )}
                  <p>
                    <b lang="en">{word.word}</b> {word.meaning}
                  </p>
                  {!battle && <NoteButton wordId={word.id} />}
                </div>
                {battle && <NoteButton wordId={word.id} />}
              </div>
            )}
          </div>
          <button
            className={button.primary}
            disabled={!picked}
            onClick={isChecked ? () => onNext(isCorrect) : check}
          >
            {isChecked ? "다음" : "확인"}
          </button>
        </div>
      </footer>
    </>
  );
}
