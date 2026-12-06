// app/CoachVoiceControls.tsx
// 講評の音声まわりの見た目だけの部品。練習画面と詳細ページで同じ見た目にするために使う
// 音声の状態は親の useCoachVoice が持つ
// 並び：1段目 CoachVoicePlayer（再生）／2段目の先頭 VoiceDownloadButton（その右にメールなど）

// 音声の段。音声は自動では作らず、ボタンを押したときだけ作る（音声合成サービスの回数の制限にかからないように）
// - まだ作っていない／失敗した：「コーチの声で聞く」ボタン（押すと作る）
// - 作成中：準備中の表示（押せるものではないので、ボタンにはしない）
// - できた：再生プレーヤー。ボタンを押して作ったので、できたらそのまま再生する
export function CoachVoicePlayer({
  audioSrc,
  generating,
  disabled = false,
  onSpeak,
}: {
  audioSrc: string | null
  generating: boolean
  disabled?: boolean // 親の都合で出さないとき（練習画面で講評を作り直している途中など）
  onSpeak: () => void
}) {
  if (audioSrc) {
    // 標準メニューのダウンロードは data: URL だとファイル名を指定できず「ダウンロード」になるので消し、
    // ファイル名を付けられる「音声をダウンロード」ボタンに一本化する
    // autoPlay：ボタンを押してから作った音声なので、もう一度再生を押さなくても聞けるようにする
    // （音声を作るのはボタンを押したときだけなので、勝手に流れることはない）
    return <audio src={audioSrc} controls controlsList="nodownload" autoPlay />
  }
  if (generating) {
    return (
      <p role="status" className="flex items-center gap-2 text-gray-500">
        <span className="loading loading-sm loading-spinner" aria-hidden />
        コーチの声を準備中…
      </p>
    )
  }
  if (disabled) return null
  return (
    <button onClick={onSpeak} className="btn btn-primary">
      コーチの声で聞く
    </button>
  )
}

// 「音声をダウンロード」ボタン。音声ができてから出す
export function VoiceDownloadButton({
  audioSrc,
  onDownload,
}: {
  audioSrc: string | null
  onDownload: () => void
}) {
  if (!audioSrc) return null
  return (
    // 色は「録音する」ボタンとそろえて黄色（warning）
    <button onClick={onDownload} className="btn btn-warning">
      音声をダウンロード
    </button>
  )
}
