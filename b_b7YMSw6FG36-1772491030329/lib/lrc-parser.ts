import type { LyricLine } from "./types"

export function parseLRC(content: string): { lyrics: LyricLine[]; isTimestamped: boolean } {
  const lines = content.split("\n").filter((line) => line.trim())
  const lyrics: LyricLine[] = []
  let isTimestamped = false

  for (const line of lines) {
    // Match LRC timestamp format: [mm:ss.xx] or [mm:ss]
    const timestampMatch = line.match(/\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\](.*)/)

    if (timestampMatch) {
      isTimestamped = true
      const minutes = parseInt(timestampMatch[1], 10)
      const seconds = parseInt(timestampMatch[2], 10)
      const centiseconds = timestampMatch[3] ? parseInt(timestampMatch[3].padEnd(3, "0").slice(0, 3), 10) : 0
      const text = timestampMatch[4].trim()

      if (text) {
        lyrics.push({
          id: crypto.randomUUID(),
          timestamp: minutes * 60 + seconds + centiseconds / 1000,
          text,
        })
      }
    } else {
      // Skip metadata lines like [ar:Artist], [ti:Title], etc.
      const metadataMatch = line.match(/\[([a-z]+):(.+)\]/i)
      if (!metadataMatch && line.trim()) {
        // Plain text line without timestamp
        lyrics.push({
          id: crypto.randomUUID(),
          timestamp: -1, // -1 means unset
          text: line.trim(),
        })
      }
    }
  }

  // Sort by timestamp if timestamped
  if (isTimestamped) {
    lyrics.sort((a, b) => a.timestamp - b.timestamp)
    // Calculate end timestamps
    for (let i = 0; i < lyrics.length; i++) {
      lyrics[i].endTimestamp = i < lyrics.length - 1 ? lyrics[i + 1].timestamp : lyrics[i].timestamp + 5
    }
  }

  return { lyrics, isTimestamped }
}

export function parsePlainLyrics(content: string): LyricLine[] {
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((text) => ({
      id: crypto.randomUUID(),
      timestamp: -1,
      text,
    }))
}

export function formatTime(seconds: number): string {
  if (seconds < 0) return "--:--"
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 100)
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`
}
