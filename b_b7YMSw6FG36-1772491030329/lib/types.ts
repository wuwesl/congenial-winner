export interface LyricLine {
  id: string
  timestamp: number // in seconds
  text: string
  endTimestamp?: number
}

export interface VisualSettings {
  fontSize: number
  fontFamily: string
  textColor: string
  textPosition: "top" | "center" | "bottom"
  textAlign: "left" | "center" | "right"
  songTitle: string
  artistName: string
  showSongInfo: boolean
  backgroundType: "solid" | "animated-gradient" | "particles" | "wave" | "custom" | "video"
  backgroundColor: string
  backgroundGradient: string[]
  customBackgroundUrl: string | null
  customBackgroundIsVideo: boolean
}

export type Screen = 1 | 2 | 3

export interface AppState {
  screen: Screen
  audioFile: File | null
  audioUrl: string | null
  audioDuration: number
  lyrics: LyricLine[]
  visualSettings: VisualSettings
  isPlaying: boolean
  currentTime: number
}
