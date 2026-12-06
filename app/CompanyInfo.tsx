'use client'
// app/CompanyInfo.tsx
// 応募先の情報（任意）。練習画面と模擬面接で同じ内容を使えるよう、レイアウトの Context に持つ
// DBにもブラウザの保存領域にも保存しない（ページを移っても残るが、読み込み直すと消える）

import { createContext, use, useState } from 'react'
import { MAX_COMPANY_INFO_LENGTH } from './practice'

const CompanyInfoContext = createContext<{
  companyInfo: string
  setCompanyInfo: (value: string) => void
} | null>(null)

export function CompanyInfoProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [companyInfo, setCompanyInfo] = useState('')
  return (
    <CompanyInfoContext value={{ companyInfo, setCompanyInfo }}>
      {children}
    </CompanyInfoContext>
  )
}

export function useCompanyInfo() {
  const value = use(CompanyInfoContext)
  if (!value)
    throw new Error(
      'useCompanyInfo は CompanyInfoProvider の中で使ってください',
    )
  return value
}

// 入力欄（開閉式）。入力があれば、閉じていても「入力あり」と出す
export function CompanyInfoField({
  disabled = false,
}: {
  disabled?: boolean // 講評や質問を作っている途中に変えると、前提の会社がぶれるため
}) {
  const { companyInfo, setCompanyInfo } = useCompanyInfo()
  return (
    <details className="collapse-arrow collapse border border-base-300 bg-base-100">
      <summary className="collapse-title font-semibold">
        応募先の情報（任意）
        {companyInfo.trim() && (
          <span className="ml-2 badge badge-sm badge-primary">入力あり</span>
        )}
      </summary>
      <div className="collapse-content space-y-1">
        <textarea
          value={companyInfo}
          onChange={(e) => setCompanyInfo(e.target.value)}
          maxLength={MAX_COMPANY_INFO_LENGTH}
          disabled={disabled}
          rows={8}
          placeholder={
            '例：\n【会社】事業・強み・目指すところ\n【求人】職種・仕事内容・使う技術・求める人物像\n【面接】面接官（人事／エンジニア／代表など）、聞かれそうなこと'
          }
          className="textarea w-full"
        />
        <div className="flex justify-between gap-4 text-sm text-gray-500">
          <p>
            講評と質問を作るときにAIに送ります。記録には保存されず、ページを読み込み直すと消えます（練習画面と模擬面接で共通）。
          </p>
          <span className="shrink-0">
            {companyInfo.length} / {MAX_COMPANY_INFO_LENGTH}文字
          </span>
        </div>
      </div>
    </details>
  )
}
