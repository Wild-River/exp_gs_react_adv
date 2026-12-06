'use client'
// app/FeedbackActions.tsx
// 保存済みの記録の講評の下に並べるボタン（再生・音声のダウンロード・メール＋ページごとのボタン）
// 質疑応答をした記録では、コーチの講評ではなく総評の下に置き、総評を読み上げる（feedback に総評を渡す）
// 並びは練習画面とそろえる：1段目 再生／2段目 音声のダウンロード・メール＋ページごとのボタン（children）

import { useCoachVoice } from './useCoachVoice'
import { CoachVoicePlayer, VoiceDownloadButton } from './CoachVoiceControls'
import MailButton from './MailButton'

export default function FeedbackActions({
  id,
  feedback,
  downloadName,
  children,
}: {
  id: number
  feedback: string | null // 読み上げる講評（質疑応答をした記録では総評）。無ければ音声の段を出さない
  downloadName: string // 音声を保存するときのファイル名（例: coach_自己紹介を1分で_9-26.mp3）
  children?: React.ReactNode // 2段目のメールの右に置くボタン（詳細ページでは共有ボタン）
}) {
  // 音声は「コーチの声で聞く」を押したときだけ作る（音声合成サービスの回数の制限にかからないように）
  const { audioSrc, generating, speak, downloadVoice } = useCoachVoice()

  return (
    <div className="mt-8 space-y-4">
      {feedback && (
        <CoachVoicePlayer
          audioSrc={audioSrc}
          generating={generating}
          onSpeak={() => speak(feedback)}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {feedback && (
          <>
            <VoiceDownloadButton
              audioSrc={audioSrc}
              onDownload={() => downloadVoice(feedback, downloadName)}
            />
            <MailButton sessionId={id} />
          </>
        )}
        {children}
      </div>
    </div>
  )
}
