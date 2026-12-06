// app/interview/page.tsx
// 模擬面接のページ。中身は録音やカメラを使うので Client Component（MockInterview）に任せる
import type { Metadata } from 'next'
import Breadcrumbs from '@/app/Breadcrumbs'
import MockInterview from './MockInterview'

export const metadata: Metadata = { title: '模擬面接' }

export default function InterviewPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[{ label: 'ホーム', href: '/' }, { label: '模擬面接' }]}
      />
      <div className="mb-8 border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          模擬面接
        </h1>
        <p className="mt-2 text-gray-500">
          面接官役のAIが、自己紹介から逆質問まで本番と同じ流れで質問します。最後に面接全体を講評します。記録には保存されません。
        </p>
      </div>
      <MockInterview />
    </main>
  )
}
