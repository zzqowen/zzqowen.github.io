import { useCallback, useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useI18n } from '../i18n/context'

// 滚动超过该阈值（px）时显示回到顶部按钮
const SHOW_THRESHOLD = 120

function getScrollContainer(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.tool-page')
}

export default function BackToTopButton() {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)

  const updateVisibility = useCallback(() => {
    const container = getScrollContainer()
    const scrollTop = container ? container.scrollTop : window.scrollY
    setVisible(scrollTop > SHOW_THRESHOLD)
  }, [])

  useEffect(() => {
    let container = getScrollContainer()
    let containerListener: EventListener | null = null

    // 对 window 的 scroll 监听（覆盖首页等非工具页滚动）
    const onWindowScroll: EventListener = () => updateVisibility()
    window.addEventListener('scroll', onWindowScroll, { passive: true })

    // 如果 .tool-page 已存在，附加其 scroll 监听
    if (container) {
      containerListener = () => updateVisibility()
      container!.addEventListener('scroll', containerListener, { passive: true })
    }

    // 用 MutationObserver 动态捕获 .tool-page 的出现/移除
    const observer = new MutationObserver(() => {
      const newContainer = getScrollContainer()
      // 容器被移除
      if (!newContainer && container) {
        if (containerListener) container.removeEventListener('scroll', containerListener)
        container = null
        containerListener = null
      }
      // 容器新出现
      if (newContainer && !container) {
        container = newContainer
        containerListener = () => updateVisibility()
        container!.addEventListener('scroll', containerListener, { passive: true })
        updateVisibility()
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })

    updateVisibility()

    return () => {
      window.removeEventListener('scroll', onWindowScroll)
      if (container && containerListener) container.removeEventListener('scroll', containerListener)
      observer.disconnect()
    }
  }, [updateVisibility])

  const scrollToTop = () => {
    const container = getScrollContainer()
    if (container && container.scrollTop > 0) {
      container.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <button
      type="button"
      className={`back-to-top${visible ? ' back-to-top-visible' : ''}`}
      aria-label={t('nav.backToTop')}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={scrollToTop}
    >
      <ArrowUp size={17} aria-hidden />
    </button>
  )
}
