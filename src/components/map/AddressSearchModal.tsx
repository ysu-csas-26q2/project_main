import { useEffect, useRef, useState } from 'react'
import { Modal } from '@/components/ui'
import { loadPostcodeScript, type PostcodeResult } from '@/lib/kakaoPostcode'
import './AddressSearchModal.css'

export interface AddressSearchModalProps {
  open: boolean
  onClose: () => void
  /** 주소를 골랐을 때. 모달은 호출하는 쪽에서 닫는다. */
  onComplete: (data: PostcodeResult) => void
}

/** 카카오 우편번호 검색 화면을 모달 안에 끼워 넣는다 (브라우저 팝업 차단을 피하려고 embed 방식). */
export function AddressSearchModal({ open, onClose, onComplete }: AddressSearchModalProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')

  /* oncomplete 는 embed 시점에 고정되므로 최신 콜백을 ref 로 들고 있는다 */
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setStatus('loading')

    loadPostcodeScript()
      .then(() => {
        const container = containerRef.current
        if (cancelled || !container || !window.daum) return
        container.innerHTML = ''
        new window.daum.Postcode({
          width: '100%',
          height: '100%',
          oncomplete: (data) => onCompleteRef.current(data),
        }).embed(container, { autoClose: false })
        setStatus('ready')
      })
      .catch((err) => {
        console.warn('[postcode]', err)
        if (!cancelled) setStatus('failed')
      })

    return () => {
      cancelled = true
    }
  }, [open])

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="주소 검색"
      description="도로명, 건물명, 지번으로 검색한 뒤 결과를 선택해 주세요."
      size="lg"
    >
      <div className="address-search">
        {status === 'loading' && <p className="address-search__status">불러오는 중…</p>}
        {status === 'failed' && (
          <p className="address-search__status">
            주소 검색을 불러오지 못했어요. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.
          </p>
        )}
        <div ref={containerRef} className="address-search__frame" hidden={status === 'failed'} />
      </div>
    </Modal>
  )
}
