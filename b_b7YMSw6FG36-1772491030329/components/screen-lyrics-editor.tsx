"use client"

import { useCallback, useRef, useEffect, useState } from "react"
import { useAppContext } from "@/lib/app-context"
import { parseLRC, formatTime } from "@/lib/lrc-parser"
import type { LyricLine } from "@/lib/types"
import {
  Play,
  Pause,
  Upload,
  Plus,
  Trash2,
  Timer,
  FileText,
  ChevronsUpDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { LrclibSearchDialog } from "@/components/lrclib-search-dialog"

export function ScreenLyricsEditor() {
  const {
    audioDuration,
    lyrics,
    setLyrics,
    updateLyric,
    removeLyric,
    addLyric,
    isPlaying,
    currentTime,
    audioRef,
    togglePlayback,
    seekTo,
    setCurrentTime,
  } = useAppContext()

  const lrcInputRef = useRef<HTMLInputElement>(null)
  const timelineRef = useRef<HTMLDivElement>(null)
  const lyricsListRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [activeLineId, setActiveLineId] = useState<string | null>(null)
  const [autoScroll, setAutoScroll] = useState(true)
  const userScrollingRef = useRef(false)
  const userScrollTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null)

  // Audio time update
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime)
    }

    const handleEnded = () => {
      // Allow natural end without toggling
    }

    audio.addEventListener("timeupdate", handleTimeUpdate)
    audio.addEventListener("ended", handleEnded)

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate)
      audio.removeEventListener("ended", handleEnded)
    }
  }, [audioRef, setCurrentTime])

  // Find active lyric line
  useEffect(() => {
    const activeLine = lyrics.find(
      (l) =>
        currentTime >= l.timestamp &&
        (l.endTimestamp ? currentTime < l.endTimestamp : true)
    )
    setActiveLineId(activeLine?.id ?? null)
  }, [currentTime, lyrics])

  // Auto-scroll to active lyric line
  useEffect(() => {
    if (!autoScroll || !activeLineId || userScrollingRef.current) return
    const el = lineRefs.current.get(activeLineId)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" })
    }
  }, [activeLineId, autoScroll])

  // Detect manual scrolling to pause auto-scroll briefly
  useEffect(() => {
    const container = lyricsListRef.current
    if (!container) return

    const handleWheel = () => {
      if (!autoScroll) return
      userScrollingRef.current = true
      if (userScrollTimeoutRef.current) clearTimeout(userScrollTimeoutRef.current)
      userScrollTimeoutRef.current = setTimeout(() => {
        userScrollingRef.current = false
      }, 3000)
    }

    container.addEventListener("wheel", handleWheel, { passive: true })
    return () => container.removeEventListener("wheel", handleWheel)
  }, [autoScroll])

  const handleLRCUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = (event) => {
        const content = event.target?.result as string
        const { lyrics: parsed } = parseLRC(content)
        setLyrics(parsed)
      }
      reader.readAsText(file)
    },
    [setLyrics]
  )

  const handleStampLyric = useCallback(
    (id: string) => {
      updateLyric(id, { timestamp: currentTime })
      // Recalculate end timestamps
      setLyrics((prev: LyricLine[]) => {
        const sorted = [...prev].sort((a, b) => a.timestamp - b.timestamp)
        return sorted.map((l, i) => ({
          ...l,
          endTimestamp:
            i < sorted.length - 1 ? sorted[i + 1].timestamp : l.timestamp + 5,
        }))
      })
    },
    [currentTime, updateLyric, setLyrics]
  )

  const handleAddLine = useCallback(() => {
    addLyric({
      id: crypto.randomUUID(),
      timestamp: currentTime,
      text: "",
    })
  }, [addLyric, currentTime])

  const handleTimelineClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!timelineRef.current || !audioDuration) return
      const rect = timelineRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      const percentage = x / rect.width
      seekTo(percentage * audioDuration)
    },
    [audioDuration, seekTo]
  )

  const progressPercentage = audioDuration
    ? (currentTime / audioDuration) * 100
    : 0

  // Helper to check if a line should be indented (more than 6 words)
  const shouldIndent = (text: string) => {
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length
    return wordCount > 6
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header - Fixed */}
      <div className="shrink-0 flex items-center gap-3 border-b border-border px-6 py-4">
        <h2 className="text-lg font-semibold text-foreground">Lyrics Timeline</h2>
        <div className="flex-1" />
        <Button
          variant={autoScroll ? "default" : "outline"}
          size="sm"
          className="gap-2"
          onClick={() => {
            setAutoScroll(!autoScroll)
            userScrollingRef.current = false
          }}
          title={autoScroll ? "Auto-scroll on" : "Auto-scroll off"}
        >
          <ChevronsUpDown className="h-4 w-4" />
          <span className="hidden sm:inline">{autoScroll ? "Auto" : "Manual"}</span>
        </Button>
        <LrclibSearchDialog onSelect={(lyrics) => setLyrics(lyrics)} />
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => lrcInputRef.current?.click()}
        >
          <FileText className="h-4 w-4" />
          Import LRC
        </Button>
        <input
          ref={lrcInputRef}
          type="file"
          accept=".lrc,.txt"
          className="hidden"
          onChange={handleLRCUpload}
        />
        <Button variant="outline" size="sm" className="gap-2" onClick={handleAddLine}>
          <Plus className="h-4 w-4" />
          Add Line
        </Button>
      </div>

      {/* Timeline / Waveform Bar - Fixed below header */}
      <div className="shrink-0 border-b border-border bg-card px-6 py-3">
        {/* Preview Bar */}
        <div className="mb-3 mx-auto max-w-2xl text-center">
          <p
            className="min-h-[1.75rem] text-xl font-bold transition-all duration-300 truncate"
            style={{
              color: activeLineId ? "var(--primary)" : "var(--muted-foreground)",
            }}
          >
            {lyrics.find((l) => l.id === activeLineId)?.text || "Lyrics will appear here..."}
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={togglePlayback}
            className="h-9 w-9 shrink-0"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </Button>

          <span className="w-24 shrink-0 text-xs font-mono text-muted-foreground">
            {formatTime(currentTime)} / {formatTime(audioDuration)}
          </span>

          {/* Timeline bar */}
          <div
            ref={timelineRef}
            className="relative h-10 flex-1 cursor-pointer rounded-lg bg-secondary overflow-hidden"
            onClick={handleTimelineClick}
            role="slider"
            aria-label="Audio timeline"
            aria-valuenow={currentTime}
            aria-valuemin={0}
            aria-valuemax={audioDuration}
            tabIndex={0}
          >
            {/* Progress */}
            <div
              className="absolute inset-y-0 left-0 bg-primary/20 transition-[width] duration-100"
              style={{ width: `${progressPercentage}%` }}
            />

            {/* Lyric markers */}
            {lyrics.map((line) =>
              line.timestamp >= 0 ? (
                <div
                  key={line.id}
                  className={`absolute top-0 h-full w-px transition-colors ${
                    line.id === activeLineId
                      ? "bg-primary"
                      : "bg-muted-foreground/30"
                  }`}
                  style={{
                    left: `${
                      audioDuration ? (line.timestamp / audioDuration) * 100 : 0
                    }%`,
                  }}
                  title={`${formatTime(line.timestamp)} - ${line.text}`}
                />
              ) : null
            )}

            {/* Playhead */}
            <div
              className="absolute top-0 h-full w-0.5 bg-foreground transition-[left] duration-100"
              style={{ left: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lyrics List - Scrollable */}
      <div className="flex-1 overflow-y-auto" ref={lyricsListRef}>
        <div className="px-6 py-4">
          {lyrics.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                <Upload className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-lg font-medium text-foreground">No lyrics yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Search LRCLIB, import an LRC file, or add lines manually
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {lyrics.map((line, index) => {
                const indented = shouldIndent(line.text)
                return (
                  <div
                    key={line.id}
                    ref={(el) => {
                      if (el) lineRefs.current.set(line.id, el)
                      else lineRefs.current.delete(line.id)
                    }}
                    className={`group flex items-center gap-3 rounded-lg border px-4 py-3 transition-all cursor-pointer ${
                      indented ? "ml-8" : ""
                    } ${
                      line.id === activeLineId
                        ? "border-primary/50 bg-primary/5"
                        : "border-border bg-card hover:border-border/80"
                    }`}
                    onClick={() => {
                      if (line.timestamp >= 0) seekTo(line.timestamp)
                    }}
                  >
                    <span className="w-5 shrink-0 text-xs text-muted-foreground font-mono">
                      {index + 1}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (line.timestamp >= 0) seekTo(line.timestamp)
                      }}
                      className="w-20 shrink-0 rounded bg-secondary px-2 py-1 text-xs font-mono text-foreground transition-colors hover:bg-primary/20"
                    >
                      {formatTime(line.timestamp)}
                    </button>

                    <Input
                      value={line.text}
                      onChange={(e) => updateLyric(line.id, { text: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 border-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
                      placeholder="Enter lyric text..."
                    />

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleStampLyric(line.id)
                      }}
                      title="Stamp current time"
                    >
                      <Timer className="h-4 w-4 text-primary" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeLyric(line.id)
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
