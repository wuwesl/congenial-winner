"use client"

import { createContext, useContext, useState, useRef, useCallback, type ReactNode } from "react"
import type { Screen, LyricLine, VisualSettings, AppState } from "./types"

interface AppContextType extends AppState {
  setScreen: (screen: Screen) => void
  setAudioFile: (file: File) => void
  setLyrics: (lyrics: LyricLine[]) => void
  updateLyric: (id: string, updates: Partial<LyricLine>) => void
  removeLyric: (id: string) => void
  addLyric: (lyric: LyricLine) => void
  updateVisualSettings: (settings: Partial<VisualSettings>) => void
  audioRef: React.RefObject<HTMLAudioElement | null>
  togglePlayback: () => void
  seekTo: (time: number) => void
  setCurrentTime: (time: number) => void
}

const defaultVisualSettings: VisualSettings = {
  fontSize: 48,
  fontFamily: "sans",
  textColor: "#ffffff",
  textPosition: "center",
  textAlign: "center",
  songTitle: "",
  artistName: "",
  showSongInfo: true,
  backgroundType: "animated-gradient",
  backgroundColor: "#0a0a1a",
  backgroundGradient: ["#0f172a", "#1e1b4b", "#0c4a6e"],
  customBackgroundUrl: null,
  customBackgroundIsVideo: false,
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<Screen>(1)
  const [audioFile, setAudioFileState] = useState<File | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioDuration, setAudioDuration] = useState(0)
  const [lyrics, setLyrics] = useState<LyricLine[]>([])
  const [visualSettings, setVisualSettings] = useState<VisualSettings>(defaultVisualSettings)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const setAudioFile = useCallback((file: File) => {
    setAudioFileState(file)
    const url = URL.createObjectURL(file)
    setAudioUrl(url)

    const audio = new Audio(url)
    audio.addEventListener("loadedmetadata", () => {
      setAudioDuration(audio.duration)
    })
  }, [])

  const updateLyric = useCallback((id: string, updates: Partial<LyricLine>) => {
    setLyrics((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)))
  }, [])

  const removeLyric = useCallback((id: string) => {
    setLyrics((prev) => prev.filter((l) => l.id !== id))
  }, [])

  const addLyric = useCallback((lyric: LyricLine) => {
    setLyrics((prev) => [...prev, lyric].sort((a, b) => a.timestamp - b.timestamp))
  }, [])

  const updateVisualSettings = useCallback((settings: Partial<VisualSettings>) => {
    setVisualSettings((prev) => ({ ...prev, ...settings }))
  }, [])

  const togglePlayback = useCallback(() => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }, [isPlaying])

  const seekTo = useCallback((time: number) => {
    if (!audioRef.current) return
    audioRef.current.currentTime = time
    setCurrentTime(time)
  }, [])

  return (
    <AppContext.Provider
      value={{
        screen,
        setScreen,
        audioFile,
        audioUrl,
        audioDuration,
        lyrics,
        setAudioFile,
        setLyrics,
        updateLyric,
        removeLyric,
        addLyric,
        visualSettings,
        updateVisualSettings,
        isPlaying,
        currentTime,
        audioRef,
        togglePlayback,
        seekTo,
        setCurrentTime,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useAppContext() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider")
  }
  return context
}
