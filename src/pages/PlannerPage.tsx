import { useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { ChatPanel } from '@/components/planner/ChatPanel'
import { PlannerToolbar } from '@/components/planner/PlannerToolbar'
import { RouteView } from '@/components/planner/RouteView'
import { TimelineView } from '@/components/planner/TimelineView'
import { MapView } from '@/components/map/MapView'
import { SaveImageModal } from '@/components/modals/SaveImageModal'
import { ShareModal } from '@/components/modals/ShareModal'
import { useTrip } from '@/context/TripContext'
import './PlannerPage.css'

/** 아직 열려 있는 여행이 없을 때 우측 패널에 보여주는 안내 */
function PlannerEmpty({ loading }: { loading: boolean }) {
  if (loading) {
    return (
      <div className="planner__empty" role="status" aria-busy="true">
        <p className="planner__empty-title">여행을 불러오고 있어요…</p>
      </div>
    )
  }
  return (
    <div className="planner__empty" role="status">
      <p className="planner__empty-title">아직 만들어진 여행이 없어요</p>
      <p className="planner__empty-desc">
        왼쪽 AI 플래너에 가고 싶은 곳과 일정을 말해 주세요.
        <br />
        일정이 만들어지면 타임라인 · 지도 · 동선을 여기에서 볼 수 있어요.
      </p>
    </div>
  )
}

/** AI 여행 플래너 메인 화면 */
export function PlannerPage() {
  const { trip, view, isLoadingTrip } = useTrip()
  const [shareOpen, setShareOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)

  return (
    <AppShell>
      <div className="planner">
        <ChatPanel variant={view === 'timeline' ? 'default' : 'map'} />

        <div className="planner__content">
          {trip && !isLoadingTrip ? (
            <>
              <PlannerToolbar
                onShare={() => setShareOpen(true)}
                onSaveImage={() => setSaveOpen(true)}
              />

              <div className="planner__scroll scroll-y">
                {view === 'timeline' && <TimelineView />}
                {view === 'map' && <MapView />}
                {view === 'route' && <RouteView />}
              </div>
            </>
          ) : (
            <PlannerEmpty loading={isLoadingTrip} />
          )}
        </div>
      </div>

      {trip && (
        <>
          <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
          <SaveImageModal open={saveOpen} onClose={() => setSaveOpen(false)} />
        </>
      )}
    </AppShell>
  )
}
