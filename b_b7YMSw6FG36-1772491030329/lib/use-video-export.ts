"use client"

import { useState, useCallback, useRef } from "react"
import { FFmpeg } from "@ffmpeg/ffmpeg"
import { toBlobURL, fetchFile } from "@ffmpeg/util"
import type { VisualSettings, LyricLine } from "@/lib/types"

interface ExportOptions {
  lyrics: LyricLine[]
  visualSettings: VisualSettings
  audioDuration: number
  audioFile: File | null
  customBgImage: HTMLImageElement | null
  customBgVideo: HTMLVideoElement | null
  customBgLoaded: boolean
}

function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120)

  return cleaned || "lyric-video.mp4"
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const safeFilename = sanitizeFilename(filename)
  const supportsDownloadAttribute = "download" in HTMLAnchorElement.prototype

  if (supportsDownloadAttribute) {
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = safeFilename
    anchor.rel = "noopener"
    anchor.style.display = "none"
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
  } else {
    window.open(url, "_blank", "noopener,noreferrer")
  }

  // Some browsers cancel the download if the object URL is revoked immediately.
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 30_000)
}

export function useVideoExport() {
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [exportStatus, setExportStatus] = useState("")
  const [isLoadingFFmpeg, setIsLoadingFFmpeg] = useState(false)
  const ffmpegRef = useRef<FFmpeg | null>(null)
  const loadedRef = useRef(false)

  const loadFFmpeg = useCallback(async () => {
    if (loadedRef.current && ffmpegRef.current) return ffmpegRef.current

    setIsLoadingFFmpeg(true)
    setExportStatus("Loading FFmpeg...")

    try {
      const ffmpeg = new FFmpeg()
      ffmpegRef.current = ffmpeg

      ffmpeg.on("progress", ({ progress }) => {
        setExportProgress(50 + Math.round(progress * 50))
      })

      ffmpeg.on("log", ({ message }) => {
        console.log("[v0] FFmpeg:", message)
      })

      // Use the single-threaded core version for better compatibility
      const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd"

      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
      })

      loadedRef.current = true
      setIsLoadingFFmpeg(false)
      return ffmpeg
    } catch (error) {
      console.error("[v0] FFmpeg load error:", error)
      setIsLoadingFFmpeg(false)
      throw new Error(`Failed to load FFmpeg: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }, [])

  // Helper to wrap text every N words
  const wrapText = useCallback((text: string, maxWordsPerLine: number = 6): string[] => {
    const words = text.split(/\s+/)
    const lines: string[] = []
    for (let i = 0; i < words.length; i += maxWordsPerLine) {
      lines.push(words.slice(i, i + maxWordsPerLine).join(" "))
    }
    return lines
  }, [])

  // Helper to seek video to specific time and wait for it
  const seekVideoToTime = useCallback((video: HTMLVideoElement, time: number): Promise<void> => {
    return new Promise((resolve) => {
      const targetTime = time % video.duration
      if (Math.abs(video.currentTime - targetTime) < 0.05) {
        resolve()
        return
      }
      const onSeeked = () => {
        video.removeEventListener("seeked", onSeeked)
        resolve()
      }
      video.addEventListener("seeked", onSeeked)
      video.currentTime = targetTime
      // Timeout fallback in case seeked event doesn't fire
      setTimeout(() => {
        video.removeEventListener("seeked", onSeeked)
        resolve()
      }, 100)
    })
  }, [])

  const renderFrame = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      frame: number,
      time: number,
      options: ExportOptions
    ) => {
      const { lyrics, visualSettings: vs, customBgImage, customBgVideo, customBgLoaded } = options

      ctx.globalAlpha = 1
      ctx.shadowBlur = 0

      // Draw background
      if ((vs.backgroundType === "custom" || vs.backgroundType === "video") && vs.customBackgroundUrl && customBgLoaded) {
        if (vs.customBackgroundIsVideo && customBgVideo) {
          // Video frame is drawn by the caller after seeking
          ctx.drawImage(customBgVideo, 0, 0, w, h)
        } else if (customBgImage) {
          ctx.drawImage(customBgImage, 0, 0, w, h)
        }
      } else if (vs.backgroundType === "animated-gradient") {
        const gradient = ctx.createLinearGradient(0, 0, w, h)
        const shift = (Math.sin(frame * 0.01) + 1) / 2
        vs.backgroundGradient.forEach((c, i) => {
          gradient.addColorStop(
            Math.min(1, (i / (vs.backgroundGradient.length - 1) + shift * 0.3) % 1.01),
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
          const r = 2 + Math.sin(frame * 0.01 + i) * 1.5
          ctx.beginPath()
          ctx.arc(px, py, r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + Math.sin(frame * 0.02 + i) * 0.12})`
          ctx.fill()
        }
      } else if (vs.backgroundType === "wave") {
        ctx.fillStyle = vs.backgroundGradient[0] || "#0f172a"
        ctx.fillRect(0, 0, w, h)
        for (let layer = 0; layer < 3; layer++) {
          const baseY = h * (0.6 + layer * 0.08)
          const speed = 0.02 + layer * 0.01
          const amplitude = 30 - layer * 6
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
      const activeLyric = lyrics.find(
        (l) => time >= l.timestamp && (l.endTimestamp ? time < l.endTimestamp : true)
      )

      // Draw text
      const fontFamily =
        vs.fontFamily === "mono"
          ? "'Space Mono', monospace"
          : vs.fontFamily === "serif"
            ? "Georgia, serif"
            : "'Inter', sans-serif"

      ctx.font = `bold ${vs.fontSize}px ${fontFamily}`
      ctx.fillStyle = vs.textColor
      ctx.textAlign = vs.textAlign as CanvasTextAlign

      const textX = vs.textAlign === "left" ? 40 : vs.textAlign === "right" ? w - 40 : w / 2
      const textY = vs.textPosition === "top" ? h * 0.25 : vs.textPosition === "bottom" ? h * 0.75 : h / 2

      if (activeLyric) {
        ctx.shadowColor = "rgba(0, 0, 0, 0.5)"
        ctx.shadowBlur = 12
        // Wrap text every 6 words
        const lines = wrapText(activeLyric.text, 6)
        const lineHeight = vs.fontSize * 1.3
        const totalHeight = lines.length * lineHeight
        const startY = textY - (totalHeight / 2) + (lineHeight / 2)
        lines.forEach((line, i) => {
          ctx.fillText(line, textX, startY + i * lineHeight)
        })
        ctx.shadowBlur = 0
      }

      // Song info
      if (vs.showSongInfo && (vs.songTitle || vs.artistName)) {
        ctx.font = `20px ${fontFamily}`
        ctx.textAlign = "center"
        ctx.fillStyle = "rgba(255,255,255,0.6)"
        ctx.fillText([vs.songTitle, vs.artistName].filter(Boolean).join(" - "), w / 2, h - 40)
      }
    },
    []
  )

  const exportVideo = useCallback(
    async (options: ExportOptions) => {
      const { audioDuration, audioFile, visualSettings } = options

      if (!audioFile || !audioDuration) {
        throw new Error("Audio file required for export")
      }

      setIsExporting(true)
      setExportProgress(0)
      setExportStatus("Initializing...")

      try {
        const ffmpeg = await loadFFmpeg()

        // Create offscreen canvas for rendering frames (720p for faster processing)
        const canvas = document.createElement("canvas")
        canvas.width = 1280
        canvas.height = 720
        const ctx = canvas.getContext("2d")
        if (!ctx) throw new Error("Could not get canvas context")

        // Use 15fps for much faster export while maintaining acceptable quality
        const fps = 15
        const totalFrames = Math.ceil(audioDuration * fps)

        setExportStatus(`Rendering ${totalFrames} frames...`)
        console.log("[v0] Starting frame render, total:", totalFrames)

        // Render frames in batches to avoid memory issues
        const batchSize = 60 // 2.5 seconds worth at 24fps
        for (let batchStart = 0; batchStart < totalFrames; batchStart += batchSize) {
          const batchEnd = Math.min(batchStart + batchSize, totalFrames)
          
          for (let frame = batchStart; frame < batchEnd; frame++) {
            const time = frame / fps
            
            // If using video background, seek to correct time first
            if (options.visualSettings.customBackgroundIsVideo && options.customBgVideo && options.customBgLoaded) {
              await seekVideoToTime(options.customBgVideo, time)
            }
            
            renderFrame(ctx, canvas.width, canvas.height, frame, time, options)

            // Convert canvas to JPEG for smaller file size
            const blob = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob(
                (b) => (b ? resolve(b) : reject(new Error("Failed to create blob"))),
                "image/jpeg",
                0.9
              )
            })

            // Write frame to FFmpeg filesystem
            const frameData = new Uint8Array(await blob.arrayBuffer())
            await ffmpeg.writeFile(`frame_${String(frame).padStart(6, "0")}.jpg`, frameData)
          }

          // Update progress (rendering is 50% of the process)
          const progress = Math.round((batchEnd / totalFrames) * 50)
          setExportProgress(progress)
          setExportStatus(`Rendering frames... ${progress}%`)
        }

        console.log("[v0] Frame rendering complete")
        setExportStatus("Preparing audio...")

        // Write audio file
        const audioData = await fetchFile(audioFile)
        await ffmpeg.writeFile("audio.mp3", audioData)
        console.log("[v0] Audio written")

        setExportStatus("Encoding video (this may take a moment)...")
        setExportProgress(50)

        // Encode video with FFmpeg - use jpeg input
        await ffmpeg.exec([
          "-framerate", String(fps),
          "-i", "frame_%06d.jpg",
          "-i", "audio.mp3",
          "-c:v", "libx264",
          "-preset", "ultrafast",
          "-crf", "23",
          "-pix_fmt", "yuv420p",
          "-c:a", "aac",
          "-b:a", "128k",
          "-shortest",
          "-movflags", "+faststart",
          "-y",
          "output.mp4",
        ])

        console.log("[v0] Encoding complete")
        setExportStatus("Preparing download...")

        // Read output file
        const data = await ffmpeg.readFile("output.mp4")
        const videoBlob = new Blob([data], { type: "video/mp4" })
        const baseTitle = visualSettings.songTitle.trim() || "lyric-video"
        triggerDownload(videoBlob, `${baseTitle}.mp4`)

        // Cleanup frames in batches
        setExportStatus("Cleaning up...")
        for (let frame = 0; frame < totalFrames; frame++) {
          try {
            await ffmpeg.deleteFile(`frame_${String(frame).padStart(6, "0")}.jpg`)
          } catch {
            // Ignore cleanup errors
          }
        }
        try {
          await ffmpeg.deleteFile("audio.mp3")
          await ffmpeg.deleteFile("output.mp4")
        } catch {
          // Ignore cleanup errors
        }

        setExportStatus("Export complete!")
        setExportProgress(100)
        console.log("[v0] Export complete")
      } catch (error) {
        console.error("[v0] Export failed:", error)
        const message = error instanceof Error ? error.message : "Unknown error"
        setExportStatus(`Export failed: ${message}`)
        throw error
      } finally {
        setIsExporting(false)
      }
    },
    [loadFFmpeg, renderFrame, seekVideoToTime]
  )

  return {
    exportVideo,
    isExporting,
    isLoadingFFmpeg,
    exportProgress,
    exportStatus,
  }
}
