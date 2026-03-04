"use client"

import { useCallback, useRef, useEffect, useState } from "react"
import { useAppContext } from "@/lib/app-context"
import type { VisualSettings } from "@/lib/types"
import {
  Type,
  Palette,
  ImageIcon,
  Upload,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ArrowUp,
  Minus,
  ArrowDown,
  Eye,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Download,
  Loader2,
} from "lucide-react"
import { formatTime } from "@/lib/lrc-parser"
import { useVideoExport } from "@/lib/use-video-export"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ScrollArea } from "@/components/ui/scroll-area"
import { PexelsSearchDialog } from "@/components/pexels-search-dialog"

const BACKGROUND_PRESETS: {
  label: string
  type: VisualSettings["backgroundType"]
  gradient?: string[]
  color?: string
}[] = [
  {
    label: "Midnight",
    type: "animated-gradient",
    gradient: ["#0f172a", "#1e1b4b", "#0c4a6e"],
  },
  {
    label: "Sunset",
    type: "animated-gradient",
    gradient: ["#7c2d12", "#9a3412", "#c2410c"],
  },
  {
    label: "Forest",
    type: "animated-gradient",
    gradient: ["#052e16", "#14532d", "#064e3b"],
  },
  {
    label: "Ocean",
    type: "animated-gradient",
    gradient: ["#0c4a6e", "#155e75", "#164e63"],
  },
  {
    label: "Solid Black",
    type: "solid",
    color: "#000000",
  },
  {
    label: "Particles",
    type: "particles",
    gradient: ["#0a0a1a", "#1a1a2e"],
  },
  {
    label: "Wave",
    type: "wave",
    gradient: ["#0f172a", "#0ea5e9"],
  },
]

const FONT_OPTIONS = [
  { label: "Sans Serif", value: "sans" },
  { label: "Monospace", value: "mono" },
  { label: "Serif", value: "serif" },
]

export function ScreenVisualEffects() {
  const {
    visualSettings,
    updateVisualSettings,
    lyrics,
    currentTime,
    isPlaying,
    togglePlayback,
    seekTo,
    audioDuration,
    audioRef,
    setCurrentTime,
    audioFile,
  } = useAppContext()
  const { exportVideo, isExporting, exportProgress, exportStatus, isLoadingFFmpeg } = useVideoExport()
  const bgUploadRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number>(0)
  const frameRef = useRef(0)
  const customBgImageRef = useRef<HTMLImageElement | null>(null)
  const customBgVideoRef = useRef<HTMLVideoElement | null>(null)
  const customBgLoadedRef = useRef(false)
  const [customBgReady, setCustomBgReady] = useState(false)

  // Use refs for values that change every frame so the animation loop stays stable
  const currentTimeRef = useRef(currentTime)
  const lyricsRef = useRef(lyrics)
  const settingsRef = useRef(visualSettings)
  const isPlayingRef = useRef(isPlaying)

  useEffect(() => { currentTimeRef.current = currentTime }, [currentTime])
  useEffect(() => { lyricsRef.current = lyrics }, [lyrics])
  useEffect(() => { settingsRef.current = visualSettings }, [visualSettings])
  useEffect(() => {
    isPlayingRef.current = isPlaying
    // Sync video background with audio playback state
    const video = customBgVideoRef.current
    if (video) {
      if (isPlaying) {
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    }
  }, [isPlaying])

  // Keep time synced when on this screen
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime)
    audio.addEventListener("timeupdate", handleTimeUpdate)
    return () => audio.removeEventListener("timeupdate", handleTimeUpdate)
  }, [audioRef, setCurrentTime])

  const progressPercentage = audioDuration ? (currentTime / audioDuration) * 100 : 0

  const handleSkipBack = useCallback(() => {
    seekTo(Math.max(0, currentTime - 5))
  }, [currentTime, seekTo])

  const handleSkipForward = useCallback(() => {
    seekTo(Math.min(audioDuration, currentTime + 5))
  }, [currentTime, audioDuration, seekTo])

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect()
      const x = e.clientX - rect.left
      const percentage = x / rect.width
      seekTo(percentage * audioDuration)
    },
    [audioDuration, seekTo]
  )

  // Pre-load custom background image or video when URL changes
  useEffect(() => {
    if (!visualSettings.customBackgroundUrl) {
      customBgImageRef.current = null
      customBgVideoRef.current = null
      customBgLoadedRef.current = false
      setCustomBgReady(false)
      return
    }
    customBgLoadedRef.current = false
    setCustomBgReady(false)
    
    const isExternalUrl = visualSettings.customBackgroundUrl.startsWith("http")
    
    if (visualSettings.customBackgroundIsVideo) {
      // Load video
      const video = document.createElement("video")
      video.muted = true
      video.loop = true
      video.playsInline = true
      if (isExternalUrl) {
        video.crossOrigin = "anonymous"
      }
      video.onloadeddata = () => {
        customBgVideoRef.current = video
        customBgImageRef.current = null
        customBgLoadedRef.current = true
        setCustomBgReady(true)
        // Only auto-play if audio is playing
        if (isPlayingRef.current) {
          video.play().catch(() => {})
        }
      }
      video.onerror = () => {
        customBgVideoRef.current = null
        customBgLoadedRef.current = false
        setCustomBgReady(false)
      }
      video.src = visualSettings.customBackgroundUrl
      return () => {
        video.onloadeddata = null
        video.onerror = null
        video.pause()
      }
    } else {
      // Load image
      const img = new Image()
      if (isExternalUrl) {
        img.crossOrigin = "anonymous"
      }
      img.onload = () => {
        customBgImageRef.current = img
        customBgVideoRef.current = null
        customBgLoadedRef.current = true
        setCustomBgReady(true)
      }
      img.onerror = () => {
        customBgImageRef.current = null
        customBgLoadedRef.current = false
        setCustomBgReady(false)
      }
      img.src = visualSettings.customBackgroundUrl
      return () => {
        img.onload = null
        img.onerror = null
      }
    }
  }, [visualSettings.customBackgroundUrl, visualSettings.customBackgroundIsVideo])

  // Force re-render when custom bg becomes ready
  const customBgReadyRef = useRef(customBgReady)
  useEffect(() => {
    customBgReadyRef.current = customBgReady
  }, [customBgReady])

  // Single stable animation loop -- only restarts when canvas mounts/unmounts
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height

    const draw = () => {
      // Only increment frame when playing so animations pause with audio
      if (isPlayingRef.current) {
        frameRef.current++
      }
      const frame = frameRef.current
      const vs = settingsRef.current
      const time = currentTimeRef.current
      const lyr = lyricsRef.current

      // Clear canvas first
      ctx.globalAlpha = 1
      ctx.shadowBlur = 0

      // Draw background
      if ((vs.backgroundType === "custom" || vs.backgroundType === "video") && vs.customBackgroundUrl) {
        if (customBgLoadedRef.current) {
          if (vs.customBackgroundIsVideo && customBgVideoRef.current) {
            ctx.drawImage(customBgVideoRef.current, 0, 0, w, h)
          } else if (customBgImageRef.current) {
            ctx.drawImage(customBgImageRef.current, 0, 0, w, h)
          }
        } else {
          // Show a loading indicator while media loads
          ctx.fillStyle = "#1a1a2e"
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = "rgba(255,255,255,0.3)"
          ctx.font = "14px sans-serif"
          ctx.textAlign = "center"
          ctx.fillText("Loading background...", w / 2, h / 2 + 50)
        }
      } else if (vs.backgroundType === "animated-gradient") {
        const gradient = ctx.createLinearGradient(0, 0, w, h)
        const shift = (Math.sin(frame * 0.01) + 1) / 2
        const colors = vs.backgroundGradient
        colors.forEach((c, i) => {
          gradient.addColorStop(
            Math.min(1, (i / (colors.length - 1) + shift * 0.3) % 1.01),
            c
          )
        })
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, w, h)
      } else if (vs.backgroundType === "particles") {
        ctx.fillStyle = vs.backgroundGradient[0] || "#0a0a1a"
        ctx.fillRect(0, 0, w, h)
        for (let i = 0; i < 50; i++) {
          const px = ((Math.sin(frame * 0.005 + i * 2.5) + 1) / 2) * w
          const py = ((Math.cos(frame * 0.003 + i * 1.7) + 1) / 2) * h
          const r = 1.5 + Math.sin(frame * 0.01 + i) * 1
          ctx.beginPath()
          ctx.arc(px, py, r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + Math.sin(frame * 0.02 + i) * 0.12})`
          ctx.fill()
        }
      } else if (vs.backgroundType === "wave") {
        ctx.fillStyle = vs.backgroundGradient[0] || "#0f172a"
        ctx.fillRect(0, 0, w, h)
        // Draw multiple wave layers
        for (let layer = 0; layer < 3; layer++) {
          const baseY = h * (0.6 + layer * 0.08)
          const speed = 0.02 + layer * 0.01
          const amplitude = 20 - layer * 4
          ctx.beginPath()
          ctx.moveTo(0, baseY)
          for (let px = 0; px <= w; px++) {
            const py =
              baseY +
              Math.sin(px * 0.015 + frame * speed) * amplitude +
              Math.sin(px * 0.008 + frame * speed * 0.7) * (amplitude * 0.6)
            ctx.lineTo(px, py)
          }
          ctx.lineTo(w, h)
          ctx.lineTo(0, h)
          ctx.closePath()
          ctx.fillStyle = vs.backgroundGradient[1] || "#0ea5e9"
          ctx.globalAlpha = 0.07 + layer * 0.03
          ctx.fill()
          ctx.globalAlpha = 1
        }
      } else {
        ctx.fillStyle = vs.backgroundColor
        ctx.fillRect(0, 0, w, h)
      }

      // Find current lyric
      const activeLyric = lyr.find(
        (l) =>
          time >= l.timestamp &&
          (l.endTimestamp ? time < l.endTimestamp : true)
      )

      // Draw text
      const fontFamily =
        vs.fontFamily === "mono"
          ? "'Space Mono', monospace"
          : vs.fontFamily === "serif"
            ? "Georgia, serif"
            : "'Inter', sans-serif"

      const scaledFontSize = (vs.fontSize / 48) * 24

      ctx.font = `bold ${scaledFontSize}px ${fontFamily}`
      ctx.fillStyle = vs.textColor
      ctx.textAlign = vs.textAlign as CanvasTextAlign

      const textX =
        vs.textAlign === "left"
          ? 20
          : vs.textAlign === "right"
            ? w - 20
            : w / 2

      const textY =
        vs.textPosition === "top"
          ? h * 0.25
          : vs.textPosition === "bottom"
            ? h * 0.75
            : h / 2

      if (activeLyric) {
        ctx.shadowColor = "rgba(0, 0, 0, 0.5)"
        ctx.shadowBlur = 8
        // Wrap text every 6 words
        const words = activeLyric.text.split(/\s+/)
        const lines: string[] = []
        for (let i = 0; i < words.length; i += 6) {
          lines.push(words.slice(i, i + 6).join(" "))
        }
        const lineHeight = scaledFontSize * 1.3
        const totalHeight = lines.length * lineHeight
        const startY = textY - (totalHeight / 2) + (lineHeight / 2)
        lines.forEach((line, i) => {
          ctx.fillText(line, textX, startY + i * lineHeight)
        })
        ctx.shadowBlur = 0
      } else if (lyr.length === 0) {
        // Only show placeholder when no lyrics have been added
        ctx.globalAlpha = 0.3
        ctx.fillText("Your lyrics here...", textX, textY)
        ctx.globalAlpha = 1
      }

      // Song info
      if (vs.showSongInfo && (vs.songTitle || vs.artistName)) {
        ctx.font = `12px ${fontFamily}`
        ctx.textAlign = "center"
        ctx.fillStyle = "rgba(255,255,255,0.6)"
        ctx.shadowBlur = 0
        const infoY = h - 20
        const infoText = [vs.songTitle, vs.artistName]
          .filter(Boolean)
          .join(" - ")
        ctx.fillText(infoText, w / 2, infoY)
      }

      animFrameRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(animFrameRef.current)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleExportVideo = useCallback(async () => {
    if (!audioFile || !audioDuration) return

    try {
      await exportVideo({
        lyrics,
        visualSettings,
        audioDuration,
        audioFile,
        customBgImage: customBgImageRef.current,
        customBgVideo: customBgVideoRef.current,
        customBgLoaded: customBgLoadedRef.current,
      })
    } catch (error) {
      console.error("Export failed:", error)
    }
  }, [audioDuration, audioFile, exportVideo, lyrics, visualSettings])

  const handleBgUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const url = URL.createObjectURL(file)
      const isVideo = file.type.startsWith("video/")
      updateVisualSettings({
        backgroundType: isVideo ? "video" : "custom",
        customBackgroundUrl: url,
        customBackgroundIsVideo: isVideo,
      })
    },
    [updateVisualSettings]
  )

  const handlePexelsSelect = useCallback(
    (url: string, isVideo: boolean = false) => {
      updateVisualSettings({
        backgroundType: isVideo ? "video" : "custom",
        customBackgroundUrl: url,
        customBackgroundIsVideo: isVideo,
      })
    },
    [updateVisualSettings]
  )

  return (
    <div className="flex h-full flex-col lg:flex-row">
      {/* Preview */}
      <div className="flex items-center justify-center border-b border-border bg-card/30 p-6 lg:flex-1 lg:border-b-0 lg:border-r">
        <div className="relative w-full max-w-lg">
          <div className="mb-3 flex items-center gap-2">
            <Eye className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Live Preview
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-border shadow-2xl">
            <canvas
              ref={canvasRef}
              width={640}
              height={360}
              className="block w-full"
            />
          </div>

          {/* Playback controls */}
          <div className="mt-4 space-y-3">
            {/* Progress bar */}
            <div
              className="relative h-2 w-full cursor-pointer rounded-full bg-secondary overflow-hidden"
              onClick={handleProgressClick}
              role="slider"
              aria-label="Playback progress"
              aria-valuenow={currentTime}
              aria-valuemin={0}
              aria-valuemax={audioDuration}
              tabIndex={0}
            >
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-100"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            {/* Controls row */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground w-20">
                {formatTime(currentTime)}
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleSkipBack}
                  title="Skip back 5s"
                >
                  <SkipBack className="h-4 w-4" />
                </Button>
                <Button
                  variant="default"
                  size="icon"
                  className="h-10 w-10 rounded-full"
                  onClick={togglePlayback}
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5" />
                  ) : (
                    <Play className="h-5 w-5 ml-0.5" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleSkipForward}
                  title="Skip forward 5s"
                >
                  <SkipForward className="h-4 w-4" />
                </Button>
              </div>

              <span className="text-xs font-mono text-muted-foreground w-20 text-right">
                {formatTime(audioDuration)}
              </span>
            </div>

            {/* Export button */}
            <Button
              variant="default"
              className="w-full gap-2 mt-2"
              onClick={handleExportVideo}
              disabled={isExporting || isLoadingFFmpeg || !audioDuration || !audioFile || lyrics.length === 0}
            >
              {isExporting || isLoadingFFmpeg ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {exportStatus || `Exporting... ${exportProgress}%`}
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Export MP4
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <ScrollArea className="flex-1 lg:w-96 lg:flex-none">
        <div className="space-y-8 p-6">
          {/* Song Info */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Type className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                Song Info
              </h3>
            </div>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground">Song Title</Label>
                <Input
                  value={visualSettings.songTitle}
                  onChange={(e) =>
                    updateVisualSettings({ songTitle: e.target.value })
                  }
                  placeholder="Enter song title..."
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Artist Name</Label>
                <Input
                  value={visualSettings.artistName}
                  onChange={(e) =>
                    updateVisualSettings({ artistName: e.target.value })
                  }
                  placeholder="Enter artist name..."
                  className="mt-1"
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">Show on video</Label>
                <Switch
                  checked={visualSettings.showSongInfo}
                  onCheckedChange={(checked) =>
                    updateVisualSettings({ showSongInfo: checked })
                  }
                />
              </div>
            </div>
          </section>

          {/* Typography */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Type className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                Typography
              </h3>
            </div>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">
                  Font Size: {visualSettings.fontSize}px
                </Label>
                <Slider
                  value={[visualSettings.fontSize]}
                  onValueChange={([v]) =>
                    updateVisualSettings({ fontSize: v })
                  }
                  min={20}
                  max={96}
                  step={2}
                  className="mt-2"
                />
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Font Family</Label>
                <div className="mt-2 flex gap-2">
                  {FONT_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      variant={
                        visualSettings.fontFamily === opt.value
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        updateVisualSettings({ fontFamily: opt.value })
                      }
                      className="flex-1 text-xs"
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Text Color</Label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="color"
                    value={visualSettings.textColor}
                    onChange={(e) =>
                      updateVisualSettings({ textColor: e.target.value })
                    }
                    className="h-8 w-8 cursor-pointer rounded border border-border bg-transparent"
                  />
                  <Input
                    value={visualSettings.textColor}
                    onChange={(e) =>
                      updateVisualSettings({ textColor: e.target.value })
                    }
                    className="flex-1 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Text Alignment</Label>
                <div className="mt-2 flex gap-2">
                  {[
                    { value: "left" as const, icon: AlignLeft },
                    { value: "center" as const, icon: AlignCenter },
                    { value: "right" as const, icon: AlignRight },
                  ].map(({ value, icon: Icon }) => (
                    <Button
                      key={value}
                      variant={
                        visualSettings.textAlign === value
                          ? "default"
                          : "outline"
                      }
                      size="icon"
                      onClick={() =>
                        updateVisualSettings({ textAlign: value })
                      }
                    >
                      <Icon className="h-4 w-4" />
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Text Position</Label>
                <div className="mt-2 flex gap-2">
                  {[
                    { value: "top" as const, icon: ArrowUp, label: "Top" },
                    { value: "center" as const, icon: Minus, label: "Center" },
                    { value: "bottom" as const, icon: ArrowDown, label: "Bottom" },
                  ].map(({ value, icon: Icon, label }) => (
                    <Button
                      key={value}
                      variant={
                        visualSettings.textPosition === value
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      className="flex-1 gap-1"
                      onClick={() =>
                        updateVisualSettings({ textPosition: value })
                      }
                    >
                      <Icon className="h-3 w-3" />
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Background */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                Background
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {BACKGROUND_PRESETS.map((preset) => {
                // Check if this specific preset is selected by comparing type AND gradient/color
                const isSelected =
                  visualSettings.backgroundType === preset.type &&
                  !visualSettings.customBackgroundUrl &&
                  (preset.gradient
                    ? JSON.stringify(visualSettings.backgroundGradient) ===
                      JSON.stringify(preset.gradient)
                    : preset.color
                      ? visualSettings.backgroundColor === preset.color
                      : true)

                return (
                  <button
                    key={preset.label}
                    onClick={() => {
                      const updates: Partial<VisualSettings> = {
                        backgroundType: preset.type,
                      }
                      if (preset.gradient)
                        updates.backgroundGradient = preset.gradient
                      if (preset.color) updates.backgroundColor = preset.color
                      updates.customBackgroundUrl = null
                      updates.customBackgroundIsVideo = false
                      updateVisualSettings(updates)
                    }}
                    className={`group relative overflow-hidden rounded-lg border p-3 text-left transition-all ${
                      isSelected
                        ? "border-primary ring-1 ring-primary"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div
                      className="mb-2 h-12 rounded"
                      style={{
                        background: preset.gradient
                          ? `linear-gradient(135deg, ${preset.gradient.join(", ")})`
                          : preset.color,
                      }}
                    />
                    <span className="text-xs font-medium text-foreground">
                      {preset.label}
                    </span>
                  </button>
                )
              })}

{/* Pexels Images */}
<PexelsSearchDialog mode="images" onSelect={(url) => handlePexelsSelect(url, false)} />

{/* Pexels Videos */}
<PexelsSearchDialog mode="videos" onSelect={(url) => handlePexelsSelect(url, true)} />

              {/* Custom upload */}
              <button
                onClick={() => bgUploadRef.current?.click()}
                className={`group relative overflow-hidden rounded-lg border border-dashed p-3 text-left transition-all ${
                  visualSettings.backgroundType === "custom"
                    ? "border-primary ring-1 ring-primary"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <input
                  ref={bgUploadRef}
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={handleBgUpload}
                />
                <div className="mb-2 flex h-12 items-center justify-center rounded bg-secondary">
                  {visualSettings.customBackgroundUrl ? (
                    <ImageIcon className="h-5 w-5 text-primary" />
                  ) : (
                    <Upload className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <span className="text-xs font-medium text-foreground">
                  {visualSettings.customBackgroundUrl ? "Custom" : "Upload"}
                </span>
              </button>
            </div>
          </section>
        </div>
      </ScrollArea>
    </div>
  )
}
