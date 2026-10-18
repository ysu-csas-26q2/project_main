import { useState } from 'react'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import { Button, ChipGroup, SettingRow } from '@/components/ui'
import { AddressSearchModal } from '@/components/map/AddressSearchModal'
import { PlaceSearchField } from '@/components/map/PlaceSearchField'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { STATION_PLACE_TYPES } from '@/hooks/usePlaceAutocomplete'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import { isApiError } from '@/lib/api'
import { formatPostcodeResult, type PostcodeResult } from '@/lib/kakaoPostcode'
import { settingsApi } from '@/lib/settingsApi'
import type { TransportMode } from '@/types'
import './DeparturePage.css'

const TRANSPORT_OPTIONS: { value: TransportMode; label: string }[] = [
  { value: 'KTX', label: 'KTX' },
  { value: '고속버스', label: '고속버스' },
  { value: '지하철', label: '지하철' },
  { value: '항공', label: '항공' },
]

/** 설정 · 기본 출발지 및 교통 */
export function DeparturePage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('departure')
  const { token } = useAuth()
  const { showToast } = useToast()
  const [editingOrigin, setEditingOrigin] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  /* 키가 없거나 로드 전이면 null — 그때는 좌표 없이 주소만 저장한다 */
  const geocoding = useMapsLibrary('geocoding')

  /** 출발지는 서버에도 저장해 AI 가 일정을 만들 때 참고하게 한다. 서버 저장이 실패하면 로컬에도 저장하지 않는다. */
  const onSave = async () => {
    if (token) {
      try {
        await settingsApi.saveDeparture(token, {
          origin: draft.origin.trim(),
          originLocation: draft.originLocation,
        })
      } catch (err) {
        showToast(isApiError(err) ? err.message : '출발지를 저장하지 못했어요.', 'danger')
        return
      }
    }
    save()
    setEditingOrigin(false)
  }

  const onSelectAddress = async (data: PostcodeResult) => {
    setSearchOpen(false)
    const { name, address } = formatPostcodeResult(data)
    const location = { placeId: `kakao:${data.zonecode}`, name, address, zonecode: data.zonecode }
    update({ origin: name, originLocation: location })

    if (!geocoding) return
    try {
      const { results } = await new geocoding.Geocoder().geocode({
        address: data.roadAddress || data.jibunAddress,
        region: 'kr',
      })
      const loc = results[0]?.geometry.location
      if (loc) update({ originLocation: { ...location, lat: loc.lat(), lng: loc.lng() } })
    } catch (err) {
      console.warn('[maps] 출발지 좌표 조회 실패:', err)
    }
  }

  return (
    <SettingsPanel
      eyebrow="설정 · 기본 출발지 및 교통"
      title="기본 출발지 및 교통"
      description="자주 출발하는 곳과 선호 교통을 저장하면 여행 계획을 더 빠르게 시작할 수 있어요."
      actions={{
        dirty,
        onSave: () => void onSave(),
        onCancel: () => {
          cancel()
          setEditingOrigin(false)
        },
      }}
    >
      <div className="panel-card">
        <SettingRow
          label="기본 출발지"
          description="여행 일정의 출발 기준이 되는 장소예요."
          control={
            editingOrigin ? (
              <Button size="sm" variant="secondary" onClick={() => setEditingOrigin(false)}>
                완료
              </Button>
            ) : (
              <>
                <span className="setting-value" title={draft.originLocation?.address}>
                  {draft.origin}
                </span>
                <Button size="sm" variant="outline" onClick={() => setEditingOrigin(true)}>
                  변경
                </Button>
              </>
            )
          }
        />

        {editingOrigin && (
          <SettingRow
            stacked
            label="출발지 입력"
            description="역·터미널·공항 이름을 입력해 제안 목록에서 골라 주세요. 집 등 다른 장소는 주소 검색을 이용해 주세요."
            control={
              <div className="departure-origin">
                <PlaceSearchField
                  autoFocus
                  placeholder="예: 강남역, 서울역, 김포공항"
                  value={draft.origin}
                  selected={draft.originLocation}
                  placeTypes={STATION_PLACE_TYPES}
                  /* 직접 타이핑하면 이전에 고른 장소는 더 이상 맞지 않으므로 비운다 */
                  onChangeText={(text) => update({ origin: text, originLocation: undefined })}
                  onSelectPlace={(place) => update({ origin: place.name, originLocation: place })}
                />
                <Button size="sm" variant="outline" onClick={() => setSearchOpen(true)}>
                  주소 검색
                </Button>
              </div>
            }
          />
        )}

        <SettingRow
          stacked
          label="선호 교통 (복수 선택)"
          description="선택한 교통수단을 우선해서 코스를 구성해요."
          control={
            <ChipGroup
              ariaLabel="선호 교통"
              options={TRANSPORT_OPTIONS}
              value={draft.preferredTransport}
              onChange={(value) => update({ preferredTransport: value })}
            />
          }
        />
      </div>

      <AddressSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onComplete={(data) => void onSelectAddress(data)}
      />
    </SettingsPanel>
  )
}
