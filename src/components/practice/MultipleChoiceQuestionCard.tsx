import { useState } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import type { MultipleChoiceQuestion } from '../../types/grammar';
import type { PublicPkQuestion } from '../../types/pk';

interface MultipleChoiceQuestionCardProps {
  question: MultipleChoiceQuestion | Extract<PublicPkQuestion, { type: 'multiple-choice' }>;
  selectedChoiceId: string | null;
  isChecked: boolean;
  /** Optional server-revealed answer ID used in PK mode */
  revealedCorrectChoiceId?: string | null;
  onSelectChoice: (choiceId: string) => void;
}

export function MultipleChoiceQuestionCard({
  question,
  selectedChoiceId,
  isChecked,
  revealedCorrectChoiceId,
  onSelectChoice,
}: MultipleChoiceQuestionCardProps) {
  const [showFurigana, setShowFurigana] = useState(false);

  const effectiveCorrectChoiceId =
    revealedCorrectChoiceId !== undefined
      ? revealedCorrectChoiceId
      : 'correctChoiceId' in question
        ? question.correctChoiceId
        : null;

  const selectedChoice = question.choices.find((c) => c.id === selectedChoiceId);
  const isCorrect =
    effectiveCorrectChoiceId !== null && selectedChoiceId === effectiveCorrectChoiceId;

  // Split around Japanese fullwidth blank （　　　） if present
  const blankToken = '（　　　）';
  const promptText = question.promptParts.before + question.promptParts.after;
  const blankIdx = promptText.indexOf(blankToken);

  const renderPromptWithBlank = () => {
    if (blankIdx === -1) {
      return <span>{promptText}</span>;
    }
    const left = promptText.slice(0, blankIdx);
    const right = promptText.slice(blankIdx + blankToken.length);

    let blankClasses =
      'mx-1.5 inline-flex min-w-[5.5rem] items-center justify-center rounded-lg border-b-2 px-3 py-0.5 text-center font-semibold transition-all ';
    if (!selectedChoice) {
      blankClasses += 'border-stone-400 bg-stone-100 text-stone-400';
    } else if (!isChecked) {
      blankClasses += 'border-indigo-500 bg-indigo-50 text-indigo-800';
    } else if (isCorrect) {
      blankClasses += 'border-emerald-500 bg-emerald-50 text-emerald-800';
    } else {
      blankClasses += 'border-rose-500 bg-rose-50 text-rose-800';
    }

    return (
      <>
        <span>{left}</span>
        <span className={blankClasses}>
          {selectedChoice ? selectedChoice.text : '　　　'}
        </span>
        <span>{right}</span>
      </>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
          <span className="font-jp mr-1.5">文の文法1</span>· Trắc nghiệm chọn đáp án
        </span>

        {question.promptParts.furiganaPrompt && (
          <button
            type="button"
            onClick={() => setShowFurigana((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900 cursor-pointer"
          >
            {showFurigana ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span>Ẩn Furigana</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>Hiện Furigana</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Question Sentence */}
      <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-5 sm:p-6">
        <p className="font-jp text-xl leading-loose font-medium text-stone-900 sm:text-2xl sm:leading-relaxed">
          {renderPromptWithBlank()}
        </p>
        {showFurigana && question.promptParts.furiganaPrompt && (
          <p className="font-jp mt-3 border-t border-stone-200/80 pt-2.5 text-sm leading-relaxed text-stone-500">
            {question.promptParts.furiganaPrompt}
          </p>
        )}
      </div>

      {/* 4 Options */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {question.choices.map((choice) => {
          const isSelected = selectedChoiceId === choice.id;
          const isRightAnswer =
            effectiveCorrectChoiceId !== null && choice.id === effectiveCorrectChoiceId;

          let cardClass =
            'group flex items-center justify-between rounded-xl border p-4 text-left transition-all ';

          if (isChecked && effectiveCorrectChoiceId !== null) {
            if (isRightAnswer) {
              cardClass +=
                'border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-1 ring-emerald-500';
            } else if (isSelected && !isRightAnswer) {
              cardClass +=
                'border-rose-400 bg-rose-50/90 text-rose-950 ring-1 ring-rose-400';
            } else {
              cardClass += 'border-stone-200 bg-stone-50/70 text-stone-400 opacity-75';
            }
          } else if (isSelected) {
            cardClass +=
              'border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-2 ring-indigo-600/20 shadow-xs cursor-pointer';
          } else if (isChecked) {
            cardClass += 'border-stone-200 bg-stone-50/70 text-stone-500';
          } else {
            cardClass +=
              'border-stone-200 bg-white text-stone-800 hover:border-indigo-300 hover:bg-indigo-50/30 cursor-pointer';
          }

          return (
            <button
              key={choice.id}
              type="button"
              disabled={isChecked}
              onClick={() => onSelectChoice(choice.id)}
              className={cardClass}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                    isChecked && effectiveCorrectChoiceId !== null
                      ? isRightAnswer
                        ? 'bg-emerald-600 text-white'
                        : isSelected
                          ? 'bg-rose-600 text-white'
                          : 'bg-stone-200 text-stone-500'
                      : isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-stone-100 text-stone-600 group-hover:bg-indigo-100 group-hover:text-indigo-700'
                  }`}
                >
                  {choice.id}
                </span>
                <span className="font-jp text-base font-medium sm:text-lg">{choice.text}</span>
              </div>

              {isChecked && effectiveCorrectChoiceId !== null && isRightAnswer && (
                <Check className="h-5 w-5 shrink-0 text-emerald-600" />
              )}
              {isChecked && effectiveCorrectChoiceId !== null && isSelected && !isRightAnswer && (
                <X className="h-5 w-5 shrink-0 text-rose-600" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
