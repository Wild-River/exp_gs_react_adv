'use client'
// app/interview/MockInterview.tsx
// 模擬面接の本体。決まった流れ（INTERVIEW_STEPS）で1問ずつ質問し、最後にまとめて講評する
// やりとりはこの画面が持ち、深掘りの質問と総評を作るときだけ、全部を /api/interview に送る（DBには保存しない）

import { useCallback, useEffect, useRef, useState } from 'react'
import { Show, SignInButton } from '@clerk/nextjs'
import FaceMeter from '../FaceMeter'
import Recorder, { type RecorderPhase } from '../Recorder'
import RecordingTimer from '../RecordingTimer'
import CoachFeedbackText from '../CoachFeedbackText'
import { Bubble } from '../JudgeChat'
import { useToast } from '../Toast'
import { CompanyInfoField, useCompanyInfo } from '../CompanyInfo'
import { useCoachVoice } from '../useCoachVoice'
import { CoachVoicePlayer, VoiceDownloadButton } from '../CoachVoiceControls'
import {
  STRICTNESS_LEVELS,
  coachAudioFileName,
  formatSeconds,
} from '../practice'
import {
  INTERVIEW_STEPS,
  MAX_INTERVIEW_ANSWER_LENGTH,
  charsPerMinute,
  type InterviewTurn,
} from '../interview'

// 画面の段階
// setup：始める前／answering：質問に答える番／thinking：面接官が質問か総評を作っている／retry：作れなかった／done：終わり
type Phase = 'setup' | 'answering' | 'thinking' | 'retry' | 'done'

// 回答ごとの数値の表で、話す速さの目安（1分≈300字）から外れているかを一言で出す
function speedNote(cpm: number) {
  if (cpm > 360) return '速め'
  if (cpm < 240) return 'ゆっくり'
  return 'ちょうど良い'
}

export default function MockInterview() {
  const showToast = useToast()
  const { companyInfo } = useCompanyInfo()
  const [strictness, setStrictness] = useState('普通')
  const [phase, setPhase] = useState<Phase>('setup')
  const [turns, setTurns] = useState<InterviewTurn[]>([])
  const [question, setQuestion] = useState('') // いま答える質問
  const [summary, setSummary] = useState<string | null>(null)
  // 始めた時点の応募先の情報。途中で欄を書き換えても、質問と総評の前提がずれないように
  const [startedCompanyInfo, setStartedCompanyInfo] = useState('')

  // 回答の録音まわり（練習画面と同じ測り方）
  const [draft, setDraft] = useState('')
  const [recorderPhase, setRecorderPhase] = useState<RecorderPhase>('idle')
  const [isRecording, setIsRecording] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [durationSec, setDurationSec] = useState<number | null>(null) // 録音して答えたときだけ入る
  const [smileAvg, setSmileAvg] = useState<number | null>(null)
  const startedAtRef = useRef<number | null>(null)
  const recordingRef = useRef(false)
  const samplesRef = useRef<number[]>([])

  const { audioSrc, generating, speak, downloadVoice, resetVoice } =
    useCoachVoice()

  const stepIndex = turns.length // いま答えている質問の番号（0から）
  const step = INTERVIEW_STEPS[stepIndex]
  const recording = recorderPhase !== 'idle'

  // 録音中だけ経過時間を更新する（練習画面と同じく、毎回「今 − 開始時刻」で計算し直す）
  useEffect(() => {
    if (!isRecording) return
    const timer = setInterval(() => {
      if (startedAtRef.current === null) return
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000))
    }, 250)
    return () => clearInterval(timer)
  }, [isRecording])

  const handleScore = useCallback((n: number) => {
    if (recordingRef.current) samplesRef.current.push(n) // 録音中だけ貯める
  }, [])

  // 次の質問に答える準備（回答欄と測った数値を空にする）
  function resetAnswer() {
    setDraft('')
    setElapsedSec(0)
    setDurationSec(null)
    setSmileAvg(null)
  }

  // 次へ進む：決まった質問ならそのまま出し、深掘りの質問か総評ならAIに作ってもらう
  async function goTo(nextTurns: InterviewTurn[], info: string) {
    const next = INTERVIEW_STEPS[nextTurns.length]
    if (next && next.question !== null) {
      setQuestion(next.question)
      resetAnswer()
      setPhase('answering')
      return
    }

    setPhase('thinking')
    try {
      const res = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strictness,
          companyInfo: info,
          turns: nextTurns,
        }),
      })
      const data = await res.json().catch(() => null) // 本文がJSONでないケースに備える
      if (!res.ok) throw new Error(data?.error ?? `interview ${res.status}`)
      if (typeof data?.summary === 'string') {
        setSummary(data.summary)
        setPhase('done')
      } else if (typeof data?.question === 'string') {
        setQuestion(data.question)
        resetAnswer()
        setPhase('answering')
      } else {
        throw new Error('面接官の返事を読み取れませんでした。')
      }
    } catch (e) {
      console.error(e)
      setPhase('retry')
      showToast(
        e instanceof Error
          ? e.message
          : '面接官と通信できませんでした。もう一度お試しください。',
        'error',
      )
    }
  }

  function start() {
    setTurns([])
    setSummary(null)
    resetVoice()
    setStartedCompanyInfo(companyInfo)
    goTo([], companyInfo)
  }

  function submitAnswer() {
    const nextTurns = [
      ...turns,
      { question, answer: draft.trim(), durationSec, smile: smileAvg },
    ]
    setTurns(nextTurns)
    goTo(nextTurns, startedCompanyInfo)
  }

  function handleStart() {
    samplesRef.current = []
    recordingRef.current = true
    startedAtRef.current = Date.now()
    setElapsedSec(0)
    setDurationSec(null)
    setIsRecording(true)
  }

  function handleStop() {
    recordingRef.current = false
    const sec =
      startedAtRef.current === null
        ? 0
        : Math.floor((Date.now() - startedAtRef.current) / 1000)
    startedAtRef.current = null
    setElapsedSec(sec)
    setDurationSec(sec)
    setIsRecording(false)
    const samples = samplesRef.current
    setSmileAvg(
      samples.length
        ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length)
        : null,
    )
  }

  const total = INTERVIEW_STEPS.length

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
      {/* ── 左：面接のやりとり ── */}
      <section className="space-y-6 lg:col-span-7">
        {phase === 'setup' ? (
          <div className="space-y-5 rounded-xl border border-base-300 p-8">
            <ol className="list-inside list-decimal space-y-1 text-gray-700">
              {INTERVIEW_STEPS.map((s, i) => (
                <li key={i}>
                  {s.label}（目安 {formatSeconds(s.limitSec)}）
                  {s.question === null &&
                    ' … それまでの回答から面接官が質問します'}
                </li>
              ))}
            </ol>
            <label className="block">
              面接官の厳しさ：
              <select
                value={strictness}
                onChange={(e) => setStrictness(e.target.value)}
                className="select ml-2 w-auto"
              >
                {STRICTNESS_LEVELS.map((s) => (
                  <option key={s.label} value={s.label}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <CompanyInfoField />
            <Show when="signed-in">
              <button onClick={start} className="btn btn-primary">
                模擬面接を始める
              </button>
            </Show>
            <Show when="signed-out">
              <SignInButton>
                <button className="btn btn-primary">ログインして始める</button>
              </SignInButton>
            </Show>
          </div>
        ) : (
          <div className="space-y-5 border-8 border-teal-600/30 px-8 py-8 text-lg">
            {/* これまでの質問と回答 */}
            {turns.map((t, i) => (
              <div key={i} className="space-y-5">
                <Bubble
                  side="left"
                  label={`面接官・質問${i + 1}/${total}（${INTERVIEW_STEPS[i].label}）`}
                  text={t.question}
                />
                <Bubble side="right" label="あなた" text={t.answer} />
              </div>
            ))}

            {/* いまの質問と、回答の録音・入力 */}
            {phase === 'answering' && step && (
              <>
                <Bubble
                  side="left"
                  label={`面接官・質問${stepIndex + 1}/${total}（${step.label}）`}
                  text={question}
                />
                <div className="space-y-3 pt-2">
                  <RecordingTimer
                    elapsedSec={elapsedSec}
                    limitSec={step.limitSec}
                    phase={
                      isRecording
                        ? 'recording'
                        : durationSec !== null
                          ? 'done'
                          : 'idle'
                    }
                  />
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    // 録音・文字起こしの途中に書いても、文字起こしの結果で上書きされるので入力させない
                    disabled={recording}
                    maxLength={MAX_INTERVIEW_ANSWER_LENGTH}
                    rows={5}
                    placeholder={
                      step.label === '逆質問'
                        ? '面接官にしたい質問を、録音するか入力（いくつあってもよい）'
                        : '録音するか、ここに回答を入力'
                    }
                    className="textarea w-full"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Recorder
                      onText={(t) => setDraft(t)}
                      onStart={handleStart}
                      onStop={handleStop}
                      onError={(msg) => showToast(msg, 'error')}
                      onPhaseChange={setRecorderPhase}
                    />
                    <button
                      onClick={submitAnswer}
                      disabled={recording || !draft.trim()}
                      className="btn btn-primary"
                    >
                      {stepIndex + 1 === total
                        ? '回答して面接を終える'
                        : '回答する'}
                    </button>
                  </div>
                </div>
              </>
            )}

            {phase === 'thinking' && (
              <p
                role="status"
                className="flex items-center gap-2 text-gray-500"
              >
                <span
                  className="loading loading-sm loading-spinner"
                  aria-hidden
                />
                {turns.length === total
                  ? '面接官が講評をまとめています…'
                  : '面接官が次の質問を考えています…'}
              </p>
            )}

            {phase === 'retry' && (
              <button
                onClick={() => goTo(turns, startedCompanyInfo)}
                className="btn btn-primary"
              >
                もう一度試す
              </button>
            )}

            {/* 終わり：総評と、回答ごとの数値 */}
            {phase === 'done' && summary && (
              <div className="space-y-8 pt-4">
                <div className="rounded-lg bg-teal-50 px-10 pt-8 pb-5 leading-10">
                  <CoachFeedbackText>{summary}</CoachFeedbackText>
                </div>
                <div className="space-y-2">
                  <CoachVoicePlayer
                    audioSrc={audioSrc}
                    generating={generating}
                    onSpeak={() => speak(summary)}
                  />
                  <VoiceDownloadButton
                    audioSrc={audioSrc}
                    onDownload={() =>
                      downloadVoice(
                        summary,
                        coachAudioFileName('模擬面接', new Date(), '総評'),
                      )
                    }
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="table text-base">
                    <thead>
                      <tr>
                        <th>質問</th>
                        <th>話した時間（目安）</th>
                        <th>話す速さ（目安 300字/分）</th>
                        <th>笑顔率</th>
                      </tr>
                    </thead>
                    <tbody>
                      {turns.map((t, i) => {
                        const cpm = charsPerMinute(t)
                        return (
                          <tr key={i}>
                            <td>
                              {i + 1}. {INTERVIEW_STEPS[i].label}
                            </td>
                            <td>
                              {t.durationSec === null
                                ? '入力'
                                : `${formatSeconds(t.durationSec)}（${formatSeconds(INTERVIEW_STEPS[i].limitSec)}）`}
                            </td>
                            <td>
                              {cpm === null
                                ? '－'
                                : `${cpm}字/分・${speedNote(cpm)}`}
                            </td>
                            <td>{t.smile === null ? '－' : `${t.smile}%`}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={() => setPhase('setup')}
                  className="btn btn-outline btn-primary"
                >
                  もう一度最初から
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ── 右：カメラと表情 ── */}
      <aside className="lg:sticky lg:top-8 lg:col-span-5 lg:self-start">
        <FaceMeter onScore={handleScore} />
      </aside>
    </div>
  )
}
