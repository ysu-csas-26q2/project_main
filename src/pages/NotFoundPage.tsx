import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { Logo } from '@/components/layout/Logo'
import './NotFoundPage.css'

export function NotFoundPage() {
  return (
    <main className="notfound">
      <Logo size="md" />
      <h1 className="notfound__title">길을 잘못 들었나 봐요</h1>
      <p className="notfound__desc">
        찾으시는 화면이 없어요. 여행 플래너로 돌아가 일정을 이어서 만들어 보세요.
      </p>
      <Link to="/planner">
        <Button size="lg">플래너로 돌아가기</Button>
      </Link>
    </main>
  )
}
