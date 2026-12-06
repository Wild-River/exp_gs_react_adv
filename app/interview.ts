// app/interview.ts
// 模擬面接の設定（質問の流れ・回答の上限・回答ごとの数値）。画面（/interview）とAPI（/api/interview）の両方から使う
// 流れは中途採用の面接でよくある順（自己紹介 → 転職理由 → 志望動機 → 深掘り → 逆質問）に固定する
// 記録はDBに保存しない（やりとりは画面が持ち、AIに聞くたびに全部送る）

export type InterviewStep = {
  label: string // 画面に出す名前（「質問2/6・転職理由」のように使う）
  question: string | null // 面接官の質問。null は、それまでの回答をもとにAIが深掘りの質問を作る
  limitSec: number // 答える時間の目安（秒）
}

export const INTERVIEW_STEPS: InterviewStep[] = [
  {
    label: '自己紹介',
    question: 'それでは、まず1分ほどで自己紹介をお願いします。',
    limitSec: 60,
  },
  {
    label: '転職理由',
    question: '今回、転職を考えた理由を教えてください。',
    limitSec: 60,
  },
  {
    label: '志望動機',
    question: '数ある会社の中で、当社を志望された理由を教えてください。',
    limitSec: 90,
  },
  { label: '深掘り', question: null, limitSec: 60 },
  { label: '深掘り', question: null, limitSec: 60 },
  {
    label: '逆質問',
    question: '最後に、あなたから何か質問はありますか？',
    limitSec: 90,
  },
]

// 1回の回答の文字数上限（志望動機を90秒話すと約450字。余裕を持たせる）
export const MAX_INTERVIEW_ANSWER_LENGTH = 1000
// AIが作った深掘りの質問を、画面から送り返すときの上限
export const MAX_INTERVIEW_QUESTION_LENGTH = 200

// 1問ぶんのやりとり。秒数と笑顔率は、録音して答えたときだけ入る（文字で入力したときは null）
export type InterviewTurn = {
  question: string
  answer: string
  durationSec: number | null
  smile: number | null // 録音中の笑顔率の平均（0〜100）
}

// 話す速さ（1分あたりの文字数）。録音していなければ null
// 面接で聞き取りやすいのは 1分≈300字 くらい
export function charsPerMinute(turn: InterviewTurn): number | null {
  if (turn.durationSec === null || turn.durationSec <= 0) return null
  return Math.round((turn.answer.length / turn.durationSec) * 60)
}
