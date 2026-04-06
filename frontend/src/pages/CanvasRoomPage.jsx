import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { buildAuthenticatedWebSocketUrl, fetchAiConfig, fetchStickers, sendAiMessage } from '../lib/api'
import { stickerAssetMap, stickerCategories } from '../lib/assets'
import { BrushIcon, ChatIcon, CrayonBrushIcon, DashedBrushIcon, EraserIcon, PaperIcon, PencilBrushIcon, RainbowBrushIcon, ResizeIcon, RotateIcon, SparkIcon, StickerIcon, TrashIcon, UsersIcon, WandIcon, WatercolorBrushIcon, NeonBrushIcon } from '../components/Icons'

const palette = ['#5b8def', '#f56f9c', '#ffc857', '#53c7a3', '#7d5cff', '#ff8c42', '#2fb7b3', '#5a4f6f']
const quickActions = ['我来画太阳', '你来画小路', '一起贴贴纸', '说说灵感']
const brushStyles = ['classic', 'crayon', 'watercolor', 'neon', 'dashed', 'rainbow']
const eraserPresets = [8, 18, 28]
const paperThemes = [
  { id: 'white', label: '纯白', color: '#fffdfd' },
  { id: 'cream', label: '奶油', color: '#fff9f0' },
  { id: 'mint', label: '薄荷', color: '#f4fff9' },
  { id: 'sky', label: '晴空', color: '#f3fbff' },
]

const dockItems = [
  { id: 'brush', label: '画笔', icon: BrushIcon, tone: 'bg-[#eef6ff] text-[#567ab1]' },
  { id: 'eraser', label: '橡皮', icon: EraserIcon, tone: 'bg-[#ffeaf1] text-[#bc597a]' },
  { id: 'stickers', label: '贴纸', icon: StickerIcon, tone: 'bg-[#fff3d8] text-[#9f7830]' },
  { id: 'paper', label: '纸张', icon: PaperIcon, tone: 'bg-[#f5f1ff] text-[#705ecf]' },
  { id: 'chat', label: '互动', icon: ChatIcon, tone: 'bg-[#effbf5] text-[#4c9b82]' },
]

const brushOptionMeta = {
  classic: { label: '基础描线', icon: PencilBrushIcon },
  crayon: { label: '蜡笔颗粒', icon: CrayonBrushIcon },
  watercolor: { label: '柔和晕染', icon: WatercolorBrushIcon },
  neon: { label: '发光装饰', icon: NeonBrushIcon },
  dashed: { label: '道路边框', icon: DashedBrushIcon },
  rainbow: { label: '彩虹轨迹', icon: RainbowBrushIcon },
}

const paperSurfaceMap = {
  white: {
    backgroundColor: '#fffdfd',
    backgroundImage: 'radial-gradient(circle at 18% 22%, rgba(255,210,222,0.24) 0, rgba(255,210,222,0.24) 2px, transparent 2px), radial-gradient(circle at 78% 12%, rgba(200,229,255,0.24) 0, rgba(200,229,255,0.24) 2px, transparent 2px), linear-gradient(180deg, rgba(255,255,255,0.96), rgba(255,251,249,0.96))',
    backgroundSize: '120px 120px, 140px 140px, 100% 100%',
  },
  cream: {
    backgroundColor: '#fff9f0',
    backgroundImage: 'radial-gradient(circle at 14% 18%, rgba(255,219,185,0.28) 0, rgba(255,219,185,0.28) 2px, transparent 2px), linear-gradient(180deg, rgba(255,255,255,0.55), rgba(255,243,219,0.6))',
    backgroundSize: '136px 136px, 100% 100%',
  },
  mint: {
    backgroundColor: '#f4fff9',
    backgroundImage: 'radial-gradient(circle at 20% 24%, rgba(169,236,210,0.26) 0, rgba(169,236,210,0.26) 2px, transparent 2px), linear-gradient(180deg, rgba(255,255,255,0.6), rgba(229,255,245,0.72))',
    backgroundSize: '132px 132px, 100% 100%',
  },
  sky: {
    backgroundColor: '#f3fbff',
    backgroundImage: 'radial-gradient(circle at 26% 18%, rgba(192,230,255,0.3) 0, rgba(192,230,255,0.3) 2px, transparent 2px), linear-gradient(180deg, rgba(255,255,255,0.66), rgba(228,247,255,0.72))',
    backgroundSize: '148px 148px, 100% 100%',
  },
}

function resolveUnit(value, size) {
  if (typeof value !== 'number') return 0
  if (value >= 0 && value <= 1) return value * size
  return value
}

function getRainbowColor(payload) {
  const hue = Math.abs(Math.round((resolveUnit(payload.x0, 1000) + resolveUnit(payload.x1, 1000) + resolveUnit(payload.y0, 1000) + resolveUnit(payload.y1, 1000)) * 0.22)) % 360
  return `hsl(${hue} 88% 58%)`
}

function applyBrushStyle(ctx, payload) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([])
  ctx.shadowBlur = 0
  ctx.shadowColor = 'transparent'
  ctx.globalAlpha = 1
  ctx.lineWidth = payload.size
  ctx.globalCompositeOperation = payload.mode === 'eraser' ? 'destination-out' : 'source-over'

  if (payload.mode === 'eraser') {
    ctx.strokeStyle = 'rgba(0,0,0,1)'
    return
  }

  const baseColor = payload.brushStyle === 'rainbow' ? getRainbowColor(payload) : payload.color
  ctx.strokeStyle = baseColor

  switch (payload.brushStyle) {
    case 'crayon':
      ctx.lineWidth = payload.size * 1.15
      ctx.globalAlpha = 0.8
      break
    case 'watercolor':
      ctx.lineWidth = payload.size * 1.7
      ctx.globalAlpha = 0.34
      ctx.shadowBlur = payload.size * 0.9
      ctx.shadowColor = baseColor
      break
    case 'neon':
      ctx.lineWidth = payload.size * 1.05
      ctx.shadowBlur = payload.size * 1.8
      ctx.shadowColor = baseColor
      break
    case 'dashed':
      ctx.setLineDash([payload.size * 1.6, payload.size * 1.1])
      break
    default:
      break
  }
}

function drawSegment(ctx, payload, width, height) {
  const x0 = resolveUnit(payload.x0, width)
  const y0 = resolveUnit(payload.y0, height)
  const x1 = resolveUnit(payload.x1, width)
  const y1 = resolveUnit(payload.y1, height)

  ctx.save()
  applyBrushStyle(ctx, payload)
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
  ctx.restore()
}

function renderCanvasBackground(ctx, width, height) {
  ctx.save()
  ctx.clearRect(0, 0, width, height)
  ctx.restore()
}

function upsertStickerItem(items, nextItem) {
  const targetId = nextItem.instanceId || nextItem.id
  const existingIndex = items.findIndex((item) => item.instanceId === targetId)
  if (existingIndex === -1) return [...items, nextItem]
  return items.map((item, index) => (index === existingIndex ? { ...item, ...nextItem } : item))
}

function createMessage(sender, text) {
  return {
    id: `local-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    sender,
    text,
  }
}

function createStickerInstance(sticker, index) {
  return {
    ...sticker,
    instanceId: `sticker-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    x: 0.18 + (index % 3) * 0.18,
    y: 0.16 + (Math.floor(index / 3) % 2) * 0.18,
    width: 0.14,
    height: 0.14,
    rotation: 0,
  }
}

function clampSticker(sticker) {
  const size = Math.min(0.4, Math.max(0.08, sticker.width || sticker.height || 0.14))
  return {
    ...sticker,
    width: size,
    height: size,
    x: Math.min(1 - size, Math.max(0, sticker.x || 0)),
    y: Math.min(1 - size, Math.max(0, sticker.y || 0)),
    rotation: sticker.rotation || 0,
  }
}

export function CanvasRoomPage() {
  const { roomId } = useParams()
  const [searchParams] = useSearchParams()
  const theme = searchParams.get('theme') || '一起画出家乡的美景'
  const { user, token } = useAuth()

  const canvasRef = useRef(null)
  const wrapperRef = useRef(null)
  const wsRef = useRef(null)
  const reconnectTimerRef = useRef(null)
  const resizeObserverRef = useRef(null)
  const activePointerIdRef = useRef(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef(null)
  const lastSentAtRef = useRef(0)
  const pendingSegmentsRef = useRef([])
  const segmentsRef = useRef([])
  const dragStickerRef = useRef(null)
  const lastStickerBroadcastAtRef = useRef(0)
  const stickerDropIndexRef = useRef(0)
  const stickerObjectsRef = useRef([])
  const eraserIndicatorRef = useRef(null)

  const [tool, setTool] = useState('brush')
  const [drawer, setDrawer] = useState('brush')
  const [brushStyle, setBrushStyle] = useState('classic')
  const [color, setColor] = useState(palette[0])
  const [brushSize, setBrushSize] = useState(6)
  const [eraserSize, setEraserSize] = useState(18)
  const [paperTheme, setPaperTheme] = useState('white')
  const [onlineCount, setOnlineCount] = useState(1)
  const [members, setMembers] = useState([])
  const [connectionStatus, setConnectionStatus] = useState('连接中')
  const [messages, setMessages] = useState(() => [createMessage('系统', `欢迎来到 ${roomId}`)])
  const [chatInput, setChatInput] = useState('')
  const [stickers, setStickers] = useState([])
  const [stickerCategory, setStickerCategory] = useState('全部')
  const [stickerObjects, setStickerObjects] = useState([])
  const [selectedStickerId, setSelectedStickerId] = useState('')
  const [showChatPanel, setShowChatPanel] = useState(false)
  const [aiHint, setAiHint] = useState('AI 小助手接口已预留。')
  const [boxSize, setBoxSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    stickerObjectsRef.current = stickerObjects
  }, [stickerObjects])

  const currentPaper = useMemo(
    () => paperThemes.find((item) => item.id === paperTheme) || paperThemes[0],
    [paperTheme],
  )
  const paperSurfaceStyle = useMemo(() => paperSurfaceMap[paperTheme] || paperSurfaceMap.white, [paperTheme])
  const isBrushMode = tool === 'brush'
  const isEraserMode = tool === 'eraser'
  const isStickerEditMode = tool === 'sticker'
  const isDrawingMode = isBrushMode || isEraserMode
  const currentDrawSize = isEraserMode ? eraserSize : brushSize
  const SelectedBrushIcon = brushOptionMeta[brushStyle].icon
  const filteredStickers = useMemo(() => {
    if (stickerCategory === '全部') return stickers
    return stickers.filter((item) => item.category === stickerCategory)
  }, [stickerCategory, stickers])
  const selectedSticker = useMemo(() => stickerObjects.find((item) => item.instanceId === selectedStickerId) || null, [selectedStickerId, stickerObjects])

  const getCanvasStage = useCallback(() => {
    const canvas = canvasRef.current
    const wrapper = wrapperRef.current
    if (!canvas || !wrapper) return null
    const rect = wrapper.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const ratio = window.devicePixelRatio || 1
    return { canvas, rect, ratio }
  }, [])

  const paintSegments = useCallback((segments) => {
    const stage = getCanvasStage()
    if (!stage) return
    const ctx = stage.canvas.getContext('2d')
    segments.forEach((segment) => drawSegment(ctx, segment, stage.rect.width, stage.rect.height))
  }, [getCanvasStage])

  const renderScene = useCallback(() => {
    const stage = getCanvasStage()
    if (!stage) return
    const { canvas, rect, ratio } = stage
    canvas.width = rect.width * ratio
    canvas.height = rect.height * ratio
    canvas.style.width = `${rect.width}px`
    canvas.style.height = `${rect.height}px`
    setBoxSize((prev) => (prev.width === rect.width && prev.height === rect.height ? prev : { width: rect.width, height: rect.height }))

    const ctx = canvas.getContext('2d')
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    renderCanvasBackground(ctx, rect.width, rect.height)
    segmentsRef.current.forEach((segment) => drawSegment(ctx, segment, rect.width, rect.height))
  }, [getCanvasStage])

  useEffect(() => {
    fetchStickers()
      .then((result) => {
        setStickers(result)
      })
      .catch(() => setStickers([]))
    fetchAiConfig().then((result) => setAiHint(result.placeholder)).catch(() => setAiHint('AI 小助手接口已预留。'))
  }, [])

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper || typeof ResizeObserver === 'undefined') return undefined
    renderScene()
    resizeObserverRef.current = new ResizeObserver(() => renderScene())
    resizeObserverRef.current.observe(wrapper)
    return () => resizeObserverRef.current?.disconnect()
  }, [renderScene])

  useEffect(() => {
    let cancelled = false

    const connect = () => {
      if (!token || cancelled) return
      setConnectionStatus('连接中')
      const ws = new WebSocket(buildAuthenticatedWebSocketUrl(roomId, token))
      wsRef.current = ws

      ws.onopen = () => {
        if (!cancelled) setConnectionStatus('已连接')
      }

      ws.onerror = () => {
        if (!cancelled) setConnectionStatus('连接异常')
      }

      ws.onclose = (event) => {
        if (cancelled) return
        if (event.code === 4401) {
          setConnectionStatus('登录失效')
          return
        }
        setConnectionStatus('重连中')
        reconnectTimerRef.current = window.setTimeout(connect, 1400)
      }

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data)

        if (data.type === 'state_sync') {
          segmentsRef.current = data.payload?.segments || []
          setStickerObjects((data.payload?.stickers || []).map(clampSticker))
          renderScene()
          return
        }

        if (data.type === 'draw') {
          segmentsRef.current = [...segmentsRef.current, data.payload]
          paintSegments([data.payload])
          return
        }

        if (data.type === 'draw_batch') {
          const incomingSegments = data.payload?.segments || []
          segmentsRef.current = [...segmentsRef.current, ...incomingSegments]
          paintSegments(incomingSegments)
          return
        }

        if (data.type === 'clear') {
          segmentsRef.current = []
          setStickerObjects([])
          setSelectedStickerId('')
          renderScene()
          return
        }

        if (data.type === 'chat') {
          setMessages((prev) => [...prev, data.payload])
          return
        }

        if (data.type === 'presence') {
          setOnlineCount(data.payload.count)
          setMembers(data.payload.members || [])
          return
        }

        if (data.type === 'sticker') {
          setStickerObjects((prev) => upsertStickerItem(prev, clampSticker(data.payload)))
          return
        }

        if (data.type === 'sticker_update') {
          setStickerObjects((prev) => upsertStickerItem(prev, clampSticker(data.payload)))
          return
        }

        if (data.type === 'sticker_remove') {
          const stickerId = data.payload?.instanceId
          setStickerObjects((prev) => prev.filter((item) => item.instanceId !== stickerId))
          setSelectedStickerId((prev) => (prev === stickerId ? '' : prev))
        }
      }
    }

    connect()
    return () => {
      cancelled = true
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [paintSegments, renderScene, roomId, token])

  useEffect(() => {
    if (!isDrawingMode) hideBrushIndicator()
  }, [brushSize, color, eraserSize, isDrawingMode])

  useEffect(() => {
    if (!isStickerEditMode && selectedStickerId) {
      setSelectedStickerId('')
    }
  }, [isStickerEditMode, selectedStickerId])

  useEffect(() => {
    const handlePointerMove = (event) => {
      if (!dragStickerRef.current || !boxSize.width || !boxSize.height) return
      const state = dragStickerRef.current
      const wrapperRect = wrapperRef.current?.getBoundingClientRect()
      if (!wrapperRect?.width || !wrapperRect?.height) return
      const pointerX = (event.clientX - wrapperRect.left) / wrapperRect.width
      const pointerY = (event.clientY - wrapperRect.top) / wrapperRect.height
      const latestSticker = stickerObjectsRef.current.find((item) => item.instanceId === state.stickerId)
      if (!latestSticker) return

      let updatedSticker = latestSticker

      if (state.mode === 'move') {
        const dx = (event.clientX - state.startClientX) / boxSize.width
        const dy = (event.clientY - state.startClientY) / boxSize.height
        updatedSticker = clampSticker({
          ...latestSticker,
          x: state.origin.x + dx,
          y: state.origin.y + dy,
        })
      }

      if (state.mode === 'resize') {
        const anchorX = state.anchor.x
        const anchorY = state.anchor.y
        const size = Math.min(0.4, Math.max(0.08, Math.max(Math.abs(pointerX - anchorX), Math.abs(pointerY - anchorY))))
        const nextSticker = {
          ...latestSticker,
          width: size,
          height: size,
        }

        if (state.corner === 'nw') {
          nextSticker.x = anchorX - size
          nextSticker.y = anchorY - size
        }
        if (state.corner === 'ne') {
          nextSticker.x = anchorX
          nextSticker.y = anchorY - size
        }
        if (state.corner === 'sw') {
          nextSticker.x = anchorX - size
          nextSticker.y = anchorY
        }
        if (state.corner === 'se') {
          nextSticker.x = anchorX
          nextSticker.y = anchorY
        }
        updatedSticker = clampSticker(nextSticker)
      }

      if (state.mode === 'rotate') {
        const centerX = state.center.x
        const centerY = state.center.y
        const angle = (Math.atan2(pointerY - centerY, pointerX - centerX) * 180) / Math.PI + 90
        updatedSticker = clampSticker({
          ...latestSticker,
          rotation: Math.round(angle),
        })
      }

      setStickerObjects((prev) => upsertStickerItem(prev, updatedSticker))
      stickerObjectsRef.current = upsertStickerItem(stickerObjectsRef.current, updatedSticker)
      if (performance.now() - lastStickerBroadcastAtRef.current > 32) {
        lastStickerBroadcastAtRef.current = performance.now()
        wsRef.current?.readyState === WebSocket.OPEN && wsRef.current.send(JSON.stringify({ type: 'sticker_update', payload: updatedSticker }))
      }
    }

    const handlePointerUp = () => {
      if (!dragStickerRef.current) return
      const finalSticker = stickerObjectsRef.current.find((item) => item.instanceId === dragStickerRef.current.stickerId)
      if (finalSticker && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'sticker_update', payload: finalSticker }))
      }
      dragStickerRef.current = null
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [boxSize.height, boxSize.width])

  const sendMessage = (message) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message))
    }
  }

  const hideBrushIndicator = () => {
    if (eraserIndicatorRef.current) {
      eraserIndicatorRef.current.style.opacity = '0'
    }
  }

  const updateBrushIndicator = (event) => {
    if (!isDrawingMode || !eraserIndicatorRef.current || !wrapperRef.current) {
      hideBrushIndicator()
      return
    }
    const rect = wrapperRef.current.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const size = currentDrawSize
    eraserIndicatorRef.current.style.opacity = '1'
    eraserIndicatorRef.current.style.width = `${size}px`
    eraserIndicatorRef.current.style.height = `${size}px`
    eraserIndicatorRef.current.style.borderColor = isEraserMode ? 'rgba(77,70,104,0.55)' : color
    eraserIndicatorRef.current.style.background = isEraserMode ? 'rgba(255,255,255,0.32)' : `${color}22`
    eraserIndicatorRef.current.style.boxShadow = isEraserMode
      ? '0 0 0 1px rgba(255,255,255,0.75)'
      : `0 0 0 1px ${color}55`
    eraserIndicatorRef.current.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`
  }

  const getNormalizedPoint = (event) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    }
  }

  const handlePointerDown = (event) => {
    if (!canvasRef.current) return
    event.preventDefault()
    if (!isDrawingMode) {
      setSelectedStickerId('')
      return
    }
    if (selectedStickerId) setSelectedStickerId('')
    updateBrushIndicator(event)
    activePointerIdRef.current = event.pointerId
    canvasRef.current.setPointerCapture(event.pointerId)
    drawingRef.current = true
    lastPointRef.current = getNormalizedPoint(event)
    lastSentAtRef.current = event.timeStamp
    pendingSegmentsRef.current = []
  }

  const handlePointerMove = (event) => {
    updateBrushIndicator(event)
    if (!drawingRef.current || !lastPointRef.current || activePointerIdRef.current !== event.pointerId) return
    const nextPoint = getNormalizedPoint(event)
    const payload = {
      x0: lastPointRef.current.x,
      y0: lastPointRef.current.y,
      x1: nextPoint.x,
      y1: nextPoint.y,
      color,
      size: currentDrawSize,
      mode: tool,
      brushStyle,
    }
    segmentsRef.current = [...segmentsRef.current, payload]
    pendingSegmentsRef.current.push(payload)
    paintSegments([payload])

    if (event.timeStamp - lastSentAtRef.current >= 18 && pendingSegmentsRef.current.length) {
      lastSentAtRef.current = event.timeStamp
      sendMessage({ type: 'draw_batch', payload: { segments: pendingSegmentsRef.current } })
      pendingSegmentsRef.current = []
    }

    lastPointRef.current = nextPoint
  }

  const endDrawing = (event) => {
    if (event && activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) return
    if (pendingSegmentsRef.current.length) {
      sendMessage({ type: 'draw_batch', payload: { segments: pendingSegmentsRef.current } })
      pendingSegmentsRef.current = []
    }
    if (canvasRef.current && activePointerIdRef.current !== null) {
      try {
        canvasRef.current.releasePointerCapture(activePointerIdRef.current)
      } catch {
        // ignore
      }
    }
    activePointerIdRef.current = null
    drawingRef.current = false
    lastPointRef.current = null
    if (isDrawingMode) hideBrushIndicator()
  }

  const handleClear = () => {
    segmentsRef.current = []
    setStickerObjects([])
    setSelectedStickerId('')
    renderScene()
    sendMessage({ type: 'clear', payload: { by: user.display_name } })
  }

  const handleSendChat = (text) => {
    if (!text.trim()) return
    const message = createMessage(user.display_name, text.trim())
    setMessages((prev) => [...prev, message])
    sendMessage({ type: 'chat', payload: { text: text.trim() } })
    setChatInput('')
  }

  const handleAiPrompt = async () => {
    if (!chatInput.trim()) return
    try {
      const result = await sendAiMessage(chatInput)
      setMessages((prev) => [...prev, createMessage('AI', result.reply)])
    } catch (error) {
      setMessages((prev) => [...prev, createMessage('系统', error.message)])
    }
  }

  const handleAddSticker = (sticker) => {
    const createdSticker = clampSticker(createStickerInstance(sticker, stickerDropIndexRef.current))
    stickerDropIndexRef.current += 1
    setTool('sticker')
    setStickerObjects((prev) => [...prev, createdSticker])
    setSelectedStickerId(createdSticker.instanceId)
    sendMessage({ type: 'sticker', payload: createdSticker })
    setDrawer(null)
  }

  const handleStickerPointerDown = (event, sticker) => {
    if (!isStickerEditMode) return
    event.preventDefault()
    event.stopPropagation()
    setSelectedStickerId(sticker.instanceId)
    dragStickerRef.current = {
      mode: 'move',
      stickerId: sticker.instanceId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origin: {
        x: sticker.x,
        y: sticker.y,
      },
    }
  }

  const handleStickerResizeStart = (event, sticker, corner) => {
    if (!isStickerEditMode) return
    event.preventDefault()
    event.stopPropagation()
    setSelectedStickerId(sticker.instanceId)
    const anchors = {
      nw: { x: sticker.x + sticker.width, y: sticker.y + sticker.height },
      ne: { x: sticker.x, y: sticker.y + sticker.height },
      sw: { x: sticker.x + sticker.width, y: sticker.y },
      se: { x: sticker.x, y: sticker.y },
    }
    dragStickerRef.current = {
      mode: 'resize',
      stickerId: sticker.instanceId,
      corner,
      anchor: anchors[corner],
    }
  }

  const handleStickerRotateStart = (event, sticker) => {
    if (!isStickerEditMode) return
    event.preventDefault()
    event.stopPropagation()
    setSelectedStickerId(sticker.instanceId)
    dragStickerRef.current = {
      mode: 'rotate',
      stickerId: sticker.instanceId,
      center: {
        x: sticker.x + sticker.width / 2,
        y: sticker.y + sticker.height / 2,
      },
    }
  }

  const handleRemoveSticker = () => {
    if (!selectedSticker) return
    setStickerObjects((prev) => prev.filter((item) => item.instanceId !== selectedSticker.instanceId))
    sendMessage({ type: 'sticker_remove', payload: { instanceId: selectedSticker.instanceId } })
    setSelectedStickerId('')
  }

  const toolButtonClass = (isActive) => `flex h-12 w-12 items-center justify-center rounded-[1.25rem] shadow-sm transition ${isActive ? 'bg-[#4e4783] text-white shadow-[0_14px_32px_rgba(100,87,170,0.24)]' : 'bg-white/92 text-[#6e658a] hover:bg-white'}`

  return (
    <div className="min-h-dvh overflow-hidden text-[#4d4668]">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-4">
        <header className="glass-panel rounded-[2rem] border border-white/70 px-4 py-4 md:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="text-xs font-black uppercase tracking-[0.18em] text-[#a089bf]">Room</div>
              <div className="mt-2 text-2xl font-black text-[#40375e] md:text-3xl">{roomId}</div>
              <div className="mt-1 text-sm text-[#857ca0]">{theme}</div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm font-black">
              <div className="icon-pill rounded-full bg-[#eefbf5] px-4 py-2 text-[#4c9b82]">
                <UsersIcon className="h-4 w-4" />
                <span>{onlineCount} 人</span>
              </div>
              <div className={`rounded-full px-4 py-2 ${connectionStatus === '已连接' ? 'bg-[#eff9f2] text-[#2d8b67]' : connectionStatus === '连接中' || connectionStatus === '重连中' ? 'bg-[#fff5dc] text-[#8b6d2f]' : 'bg-[#ffe7ef] text-[#b65876]'}`}>
                {connectionStatus}
              </div>
              <div className="rounded-full bg-[#f7f2ff] px-4 py-2 text-[#715fcf]">{user.display_name}</div>
              <Link to="/lobbies" className="rounded-full bg-[#fff0c8] px-5 py-3 text-[#6a5386]">离开</Link>
            </div>
          </div>
        </header>

        <section className="relative overflow-hidden rounded-[2.4rem] bg-white/86 p-3 shadow-[0_22px_60px_rgba(126,106,183,0.1)] backdrop-blur md:p-4">
          <div className="absolute -left-6 top-20 h-32 w-32 rounded-full bg-[#ffe4ee] blur-3xl" />
          <div className="absolute -right-4 top-8 h-24 w-24 rounded-full bg-[#e9f5ff] blur-3xl" />

          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[1.6rem] bg-[#fffaf5] px-4 py-3 text-sm text-[#7f7699] soft-ring">
            <div className="flex flex-wrap items-center gap-2">
              <span className="icon-pill rounded-full bg-white px-3 py-2 text-xs font-black text-[#6d5f92] shadow-sm">
                {tool === 'eraser' ? <EraserIcon className="h-4 w-4" /> : <SelectedBrushIcon className="h-4 w-4" />}
                <span>{tool === 'eraser' ? '橡皮' : brushOptionMeta[brushStyle].label}</span>
              </span>
              <span className="icon-pill rounded-full bg-white px-3 py-2 text-xs font-black text-[#6d5f92] shadow-sm">
                <PaperIcon className="h-4 w-4" />
                <span>{currentPaper.label} 纸</span>
              </span>
              {isStickerEditMode && selectedSticker ? <span className="icon-pill rounded-full bg-[#fff1cf] px-3 py-2 text-xs font-black text-[#8e6f32] shadow-sm"><StickerIcon className="h-4 w-4" /><span>贴纸已选中</span></span> : null}
            </div>
            <button onClick={() => setShowChatPanel((prev) => !prev)} className="icon-pill rounded-full bg-white px-4 py-2 text-sm font-black text-[#695d95] shadow-sm">
              <ChatIcon className="h-4 w-4" />
              <span>{showChatPanel ? '收起互动' : '展开互动'}</span>
            </button>
          </div>

          <div className="relative">
            <div ref={wrapperRef} className="relative aspect-[4/3] min-h-[320px] w-full max-h-[74dvh] overflow-hidden rounded-[2rem] soft-ring sm:min-h-[420px] xl:min-h-[520px]">
              <div className="absolute inset-0" style={paperSurfaceStyle} />
              <div className="pointer-events-none absolute inset-0 opacity-35 [background-image:linear-gradient(rgba(255,255,255,0.55)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.2)_1px,transparent_1px)] [background-size:36px_36px]" />
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 h-full w-full touch-none select-none ${isDrawingMode ? 'cursor-none' : 'cursor-default'}`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrawing}
                onPointerCancel={endDrawing}
                onPointerLeave={() => hideBrushIndicator()}
              />

              <div
                ref={eraserIndicatorRef}
                className="pointer-events-none absolute left-0 top-0 z-50 rounded-full border-2 border-[#4d4668]/55 bg-white/30 opacity-0 shadow-[0_0_0_1px_rgba(255,255,255,0.72)] transition-opacity duration-75"
              />

              <div className="pointer-events-none absolute inset-0 z-30">
                {stickerObjects.map((sticker, index) => {
                  const width = resolveUnit(sticker.width ?? 0.14, boxSize.width)
                  const height = resolveUnit(sticker.height ?? 0.14, boxSize.height)
                  const left = resolveUnit(sticker.x, boxSize.width)
                  const top = resolveUnit(sticker.y, boxSize.height)
                  const isSelected = isStickerEditMode && selectedStickerId === sticker.instanceId
                  const stickerInteractive = isStickerEditMode
                  return (
                    <div key={sticker.instanceId} className="absolute" style={{ left, top, width, height, zIndex: isSelected ? 30 : 10 + index }}>
                      <button
                        type="button"
                        onPointerDown={(event) => handleStickerPointerDown(event, sticker)}
                        onClick={(event) => {
                          if (!stickerInteractive) return
                          event.stopPropagation()
                          setSelectedStickerId(sticker.instanceId)
                        }}
                        className={`${stickerInteractive ? 'pointer-events-auto' : 'pointer-events-none'} absolute inset-0 flex items-center justify-center rounded-[1.4rem] transition`}
                        style={{ transform: `rotate(${sticker.rotation || 0}deg)` }}
                      >
                        <img src={stickerAssetMap[sticker.asset]} alt={sticker.label} className="h-full w-full object-contain drop-shadow-[0_14px_22px_rgba(103,88,160,0.16)]" draggable="false" />
                      </button>
                      {isSelected ? (
                        <div className="pointer-events-none absolute inset-0">
                          <div className="absolute inset-0 rounded-[1.4rem] border-[3px] border-[#bcaeff] bg-white/10" style={{ transform: `rotate(${sticker.rotation || 0}deg)` }} />
                          {[
                            { key: 'nw', className: '-left-2 -top-2 cursor-nwse-resize' },
                            { key: 'ne', className: '-right-2 -top-2 cursor-nesw-resize' },
                            { key: 'sw', className: '-bottom-2 -left-2 cursor-nesw-resize' },
                            { key: 'se', className: '-bottom-2 -right-2 cursor-nwse-resize' },
                          ].map((handle) => (
                            <button
                              key={handle.key}
                              type="button"
                              onPointerDown={(event) => handleStickerResizeStart(event, sticker, handle.key)}
                              className={`pointer-events-auto absolute h-5 w-5 rounded-full border-2 border-white bg-[#6f5cd6] shadow-[0_10px_20px_rgba(100,87,170,0.25)] ${handle.className}`}
                              aria-label="调整贴纸大小"
                            />
                          ))}
                          <button
                            type="button"
                            onPointerDown={(event) => handleStickerRotateStart(event, sticker)}
                            className="pointer-events-auto absolute -top-10 left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border-2 border-white bg-[#ffd36d] text-[#6d5f92] shadow-[0_10px_20px_rgba(255,211,109,0.32)]"
                            aria-label="旋转贴纸"
                          >
                            <RotateIcon className="h-4 w-4" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>

              {!segmentsRef.current.length && !stickerObjects.length ? (
                <div className="pointer-events-none absolute inset-x-0 top-8 mx-auto flex w-fit items-center gap-3 rounded-full bg-white/82 px-4 py-3 text-sm font-bold text-[#7b7395] shadow-[0_14px_30px_rgba(123,103,177,0.12)] backdrop-blur">
                  <SparkIcon className="h-4 w-4" />
                  <span>先画一笔，房间里的伙伴会自动看到。</span>
                </div>
              ) : null}
            </div>

            <div className="absolute left-3 top-3 z-20 flex gap-2 xl:bottom-4 xl:left-4 xl:top-auto xl:flex-col">
              {dockItems.map((item) => {
                const Icon = item.icon
                const isActive = drawer === item.id || (item.id === 'chat' && showChatPanel)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'chat') {
                        setShowChatPanel((prev) => !prev)
                        return
                      }
                      if (item.id === 'brush') {
                        setTool('brush')
                        setSelectedStickerId('')
                      }
                      if (item.id === 'eraser') {
                        setTool('eraser')
                        setSelectedStickerId('')
                      }
                      if (item.id === 'stickers') {
                        setTool('sticker')
                      }
                      setDrawer((prev) => (prev === item.id ? null : item.id))
                    }}
                    className={toolButtonClass(isActive)}
                    aria-label={item.label}
                  >
                    <Icon className="h-5 w-5" />
                  </button>
                )
              })}
              <button type="button" onClick={handleClear} className={`${toolButtonClass(false)} bg-[#fff0f0] text-[#c25a73]`} aria-label="清空画布">
                <TrashIcon className="h-5 w-5" />
              </button>
            </div>

            {drawer ? (
              <div className="fade-up absolute left-3 top-20 z-20 w-[min(320px,calc(100%-1.5rem))] rounded-[1.8rem] border border-white/80 bg-white/92 p-4 shadow-[0_24px_56px_rgba(120,100,178,0.14)] backdrop-blur xl:bottom-4 xl:left-20 xl:top-auto">
                {drawer === 'brush' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-black text-[#4b426b]">画笔盒</div>
                      <button onClick={() => setDrawer(null)} className="rounded-full bg-[#f7f2ff] px-3 py-1 text-xs font-bold text-[#7e769b]">收起</button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {brushStyles.map((item) => {
                        const ItemIcon = brushOptionMeta[item].icon
                        return (
                          <button key={item} onClick={() => { setTool('brush'); setBrushStyle(item) }} className={`rounded-[1rem] px-3 py-3 text-xs font-black transition ${tool === 'brush' && brushStyle === item ? 'bg-[#4f4783] text-white' : 'bg-[#faf7ff] text-[#7a7195]'}`}>
                            <ItemIcon className="mx-auto h-6 w-6" />
                            <span className="mt-2 block leading-4">{brushOptionMeta[item].label}</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {palette.map((item) => (
                        <button key={item} onClick={() => setColor(item)} className={`h-10 w-10 rounded-full ring-4 transition ${color === item ? 'ring-[#d8cdf8]' : 'ring-transparent'}`} style={{ background: item }} aria-label={item} />
                      ))}
                    </div>
                    <input type="range" min="2" max="28" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} className="w-full" />
                  </div>
                ) : null}

                {drawer === 'eraser' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-black text-[#4b426b]">橡皮盒</div>
                      <button onClick={() => setDrawer(null)} className="rounded-full bg-[#f7f2ff] px-3 py-1 text-xs font-bold text-[#7e769b]">收起</button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {eraserPresets.map((preset) => (
                        <button key={preset} onClick={() => { setTool('eraser'); setEraserSize(preset) }} className={`rounded-[1rem] px-3 py-3 text-xs font-black ${eraserSize === preset && tool === 'eraser' ? 'bg-[#ffdeea] text-[#b65777]' : 'bg-[#faf7ff] text-[#7a7195]'}`}>
                          {preset <= 8 ? '小' : preset <= 18 ? '中' : '大'}
                        </button>
                      ))}
                    </div>
                    <input type="range" min="6" max="42" value={eraserSize} onChange={(event) => setEraserSize(Number(event.target.value))} className="w-full" />
                  </div>
                ) : null}

                {drawer === 'paper' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-black text-[#4b426b]">纸张盒</div>
                      <button onClick={() => setDrawer(null)} className="rounded-full bg-[#f7f2ff] px-3 py-1 text-xs font-bold text-[#7e769b]">收起</button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {paperThemes.map((item) => (
                        <button key={item.id} onClick={() => { setPaperTheme(item.id); requestAnimationFrame(renderScene) }} className={`rounded-[1.1rem] px-3 py-3 text-sm font-black ${paperTheme === item.id ? 'bg-[#dff7f1] text-[#327b66]' : 'bg-[#faf7ff] text-[#7d7498]'}`}>
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {drawer === 'stickers' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-black text-[#4b426b]">贴纸盒</div>
                      <button onClick={() => setDrawer(null)} className="rounded-full bg-[#f7f2ff] px-3 py-1 text-xs font-bold text-[#7e769b]">收起</button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['全部', ...stickerCategories].map((item) => (
                        <button key={item} onClick={() => setStickerCategory(item)} className={`rounded-full px-3 py-2 text-xs font-black ${stickerCategory === item ? 'bg-[#fff0cb] text-[#8b6c33]' : 'bg-[#faf7ff] text-[#7d7498]'}`}>
                          {item}
                        </button>
                      ))}
                    </div>
                    <div className="grid max-h-64 grid-cols-3 gap-2 overflow-auto pr-1">
                      {filteredStickers.map((item) => (
                        <button key={item.id} onClick={() => handleAddSticker(item)} className="hover-lift rounded-[1.2rem] bg-[#fffaf1] p-3 text-center text-xs font-black text-[#6b6185]">
                          <img src={stickerAssetMap[item.asset]} alt={item.label} className="mx-auto h-12 w-12 object-contain" />
                          <span className="mt-2 block">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {isStickerEditMode && selectedSticker ? (
              <div className="fade-up absolute bottom-4 left-1/2 z-20 flex w-[min(420px,calc(100%-1.5rem))] -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-[1.8rem] border border-white/80 bg-white/92 px-4 py-3 shadow-[0_20px_52px_rgba(120,101,178,0.16)] backdrop-blur">
                <div className="flex items-center gap-3 text-xs font-black text-[#7a7195]">
                  <span className="icon-pill rounded-full bg-[#f7f2ff] px-3 py-2"><ResizeIcon className="h-4 w-4" /><span>拖拽角点缩放</span></span>
                  <span className="icon-pill rounded-full bg-[#fff4d8] px-3 py-2"><RotateIcon className="h-4 w-4" /><span>拖拽上方旋转</span></span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setSelectedStickerId('')} className="rounded-full bg-[#f7f2ff] px-4 py-2 text-xs font-black text-[#7e769b]">完成</button>
                  <button onClick={handleRemoveSticker} className="icon-pill justify-center rounded-full bg-[#ffe8ef] px-4 py-2 text-sm font-black text-[#b45977]">
                    <TrashIcon className="h-4 w-4" />
                    <span>删除</span>
                  </button>
                </div>
              </div>
            ) : null}

            {showChatPanel ? (
              <div className="fade-up absolute right-3 top-3 z-20 flex h-[min(78dvh,720px)] w-[min(380px,calc(100%-1.5rem))] flex-col overflow-hidden rounded-[1.9rem] border border-white/80 bg-white/92 p-4 shadow-[0_24px_56px_rgba(120,101,178,0.16)] backdrop-blur xl:right-4 xl:top-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-[#4a4269]">互动盒</div>
                    <div className="mt-1 text-xs text-[#8c84a7]">{members.length ? members.join(' · ') : '等待伙伴加入'}</div>
                  </div>
                  <button onClick={() => setShowChatPanel(false)} className="rounded-full bg-[#f7f2ff] px-3 py-1 text-xs font-bold text-[#7d7498]">
                    收起
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {quickActions.map((item) => (
                    <button key={item} onClick={() => handleSendChat(item)} className="rounded-full bg-[#f7f2ff] px-3 py-2 text-xs font-black text-[#6d60a7]">
                      {item}
                    </button>
                  ))}
                </div>
                <div className="mt-4 min-h-0 flex-1 overflow-hidden rounded-[1.5rem] bg-[#fffdfa] p-3 ring-1 ring-[#f2ebfb]">
                  <div className="h-full space-y-3 overflow-auto pr-1">
                    {messages.map((item) => (
                      <div key={item.id} className="rounded-[1.2rem] bg-white px-4 py-3 ring-1 ring-[#f2ebfb]">
                        <div className="mb-1 text-xs font-black text-[#938aad]">{item.sender}</div>
                        <div className="text-sm leading-6 text-[#5d5578]">{item.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-4 shrink-0 space-y-3 border-t border-[#f1e9fb] bg-white/94 pt-4 backdrop-blur">
                  <textarea
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    rows={3}
                    placeholder="说一句鼓励、灵感或故事…"
                    className="w-full rounded-[1.3rem] border-none bg-[#f8f5ff] px-4 py-3 text-sm outline-none"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => handleSendChat(chatInput)} className="icon-pill justify-center rounded-full bg-[#ffd36d] px-4 py-3 text-sm font-black text-[#624e7d]">
                      <ChatIcon className="h-4 w-4" />
                      <span>发送</span>
                    </button>
                    <button onClick={handleAiPrompt} className="icon-pill justify-center rounded-full bg-[#f6f1ff] px-4 py-3 text-sm font-black text-[#6d5fd0]">
                      <WandIcon className="h-4 w-4" />
                      <span>AI</span>
                    </button>
                  </div>
                  <div className="rounded-[1.2rem] bg-[#fff8ea] px-4 py-3 text-xs leading-6 text-[#7e6b47]">{aiHint}</div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
