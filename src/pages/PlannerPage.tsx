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

/** AI 여행 플래너 메인 화면 */
export function PlannerPage() {
  const { view } = useTrip()
  const [shareOpen, setShareOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)

  return (
    <AppShell>
      <div className="planner">
        <ChatPanel variant={view === 'timeline' ? 'default' : 'map'} />

        <div className="planner__content">
          <PlannerToolbar
            onShare={() => setShareOpen(true)}
            onSaveImage={() => setSaveOpen(true)}
          />

          <div className="planner__scroll scroll-y">
            {view === 'timeline' && <TimelineView />}
            {view === 'map' && <MapView />}
            {view === 'route' && <RouteView />}
          </div>
        </div>
      </div>

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
      <SaveImageModal open={saveOpen} onClose={() => setSaveOpen(false)} />
    </AppShell>
  )
}
