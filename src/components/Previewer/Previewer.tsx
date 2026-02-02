import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { renderMermaid } from 'beautiful-mermaid'

interface PreviewerProps {
  code: string
  onError?: (errorMessage: string) => void
  theme?: 'dark' | 'light'
}

const DARK_THEME_COLORS = {
  bg: '#1e1e2e',
  fg: '#cdd6f4',
  line: '#89b4fa',
  accent: '#f5c2e7',
  muted: '#6c7086',
  surface: '#313244',
  border: '#45475a'
}

const LIGHT_THEME_COLORS = {
  bg: '#ffffff',
  fg: '#1e1e2e',
  line: '#1e66f5',
  accent: '#dc8aee',
  muted: '#8c92a4',
  surface: '#e5e5e5',
  border: '#ccd0d6'
}

interface ZoomToolbarProps {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
}

function ZoomToolbar({ zoom, onZoomIn, onZoomOut, onReset }: ZoomToolbarProps) {
  return (
    <div className="zoom-toolbar">
      <button
        className="zoom-button"
        onClick={onZoomOut}
        title="Zoom Out (-)"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35M8 11h6" />
        </svg>
      </button>
      <button
        className="zoom-reset-button"
        onClick={onReset}
        title="Reset (Ctrl+0)"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        className="zoom-button"
        onClick={onZoomIn}
        title="Zoom In (+)"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
        </svg>
      </button>
    </div>
  )
}

function Previewer({ code, onError, theme = 'dark' }: PreviewerProps) {
  const [svg, setSvg] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timeoutRef = useRef<number | null>(null)

  const themeColors = theme === 'dark' ? DARK_THEME_COLORS : LIGHT_THEME_COLORS

  const [zoom, setZoom] = useState(1)
  const [panX, setPanX] = useState(0)
  const [panY, setPanY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const containerRef = useRef<HTMLDivElement>(null)

  const transformStyle = useMemo(() => ({
    transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
    transformOrigin: 'center center',
    willChange: 'transform'
  }), [zoom, panX, panY])

  const MIN_ZOOM = 0.25
  const MAX_ZOOM = 4

  const resetView = useCallback(() => {
    setZoom(1)
    setPanX(0)
    setPanY(0)
  }, [])

  const handleZoomIn = useCallback(() => {
    setZoom(prev => Math.min(prev * 1.2, MAX_ZOOM))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom(prev => Math.max(prev / 1.2, MIN_ZOOM))
  }, [])

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()

    const delta = e.deltaY > 0 ? 0.9 : 1.1
    const newZoom = Math.min(Math.max(zoom * delta, MIN_ZOOM), MAX_ZOOM)

    if (e.ctrlKey || e.metaKey) {
      setZoom(newZoom)
    } else {
      const rect = containerRef.current?.getBoundingClientRect()
      if (rect) {
        const centerX = rect.width / 2
        const centerY = rect.height / 2

        setPanX(prev => prev + (centerX - panX) * (1 - newZoom / zoom))
        setPanY(prev => prev + (centerY - panY) * (1 - newZoom / zoom))
        setZoom(newZoom)
      }
    }
  }, [zoom, panX, panY])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true)
      setDragStart({ x: e.clientX - panX, y: e.clientY - panY })
    }
  }, [panX, panY])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      setPanX(e.clientX - dragStart.x)
      setPanY(e.clientY - dragStart.y)
    }
  }, [isDragging, dragStart])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0]
      setIsDragging(true)
      setDragStart({ x: touch.clientX - panX, y: touch.clientY - panY })
    }
  }, [panX, panY])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault()

    if (e.touches.length === 1 && isDragging) {
      const touch = e.touches[0]
      setPanX(touch.clientX - dragStart.x)
      setPanY(touch.clientY - dragStart.y)
    } else if (e.touches.length === 2) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]

      const currentDistance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      )

      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2

        const zoomFactor = currentDistance / 400
        const newZoom = Math.min(Math.max(zoomFactor, MIN_ZOOM), MAX_ZOOM)

        setPanX(prev => centerX - (centerX - prev) * (newZoom / zoom))
        setPanY(prev => centerY - (centerY - prev) * (newZoom / zoom))
        setZoom(newZoom)
      }
    }
  }, [isDragging, dragStart, zoom])

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target.isContentEditable ||
        target.closest('.monaco-editor')
      ) {
        return
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key === '0') {
          e.preventDefault()
          resetView()
        }
      } else {
        const panSpeed = 50
        switch (e.key) {
          case 'ArrowUp':
            e.preventDefault()
            setPanY(prev => prev + panSpeed)
            break
          case 'ArrowDown':
            e.preventDefault()
            setPanY(prev => prev - panSpeed)
            break
          case 'ArrowLeft':
            e.preventDefault()
            setPanX(prev => prev + panSpeed)
            break
          case 'ArrowRight':
            e.preventDefault()
            setPanX(prev => prev - panSpeed)
            break
          case '+':
          case '=':
            e.preventDefault()
            handleZoomIn()
            break
          case '-':
            e.preventDefault()
            handleZoomOut()
            break
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [resetView, handleZoomIn, handleZoomOut])

  useEffect(() => {
    const renderDiagram = async () => {
      if (!code.trim()) {
        setSvg('')
        setError(null)
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        const renderedSvg = await renderMermaid(code, {
          bg: themeColors.bg,
          fg: themeColors.fg,
          line: themeColors.line,
          accent: themeColors.accent,
          muted: themeColors.muted,
          surface: themeColors.surface,
          border: themeColors.border,
          font: 'Inter, system-ui, sans-serif',
          padding: 40,
          nodeSpacing: 24,
          layerSpacing: 40
        })
        setSvg(renderedSvg)
      } catch (err: unknown) {
        console.error('Mermaid render error:', err)
        setError('Syntax error in diagram')
        if (onError) {
          onError('Syntax error in diagram')
        }
      } finally {
        setIsLoading(false)
      }
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = window.setTimeout(() => {
      renderDiagram()
    }, 300)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [code, theme, onError])

  useEffect(() => {
    const container = containerRef.current
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false })
    }
    return () => {
      if (container) {
        container.removeEventListener('wheel', handleWheel)
      }
    }
  }, [handleWheel])

  return (
    <div className="previewer-container">
      <ZoomToolbar
        zoom={zoom}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onReset={resetView}
      />
      <div
        ref={containerRef}
        className={`previewer-interaction ${isDragging ? 'is-dragging' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {isLoading && (
          <div className="previewer-loading">
            <div className="loading-spinner"></div>
            <span>Rendering...</span>
          </div>
        )}
        {error && (
          <div className="previewer-error">
            <p>Render Error: {error}</p>
          </div>
        )}
        {svg && !error && (
          <div
            className="previewer-svg"
            style={transformStyle}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
        {!svg && !isLoading && !error && (
          <div className="previewer-empty">
            <p>Enter Mermaid code to see the preview</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Previewer