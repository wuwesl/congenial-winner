"use client"

import { useCallback, useState, useRef } from "react"
import { useAppContext } from "@/lib/app-context"
import { Music, Upload, FileAudio, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ScreenAudioUpload() {
  const { audioFile, setAudioFile, setScreen } = useAppContext()
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    (file: File) => {
      if (file.type.startsWith("audio/")) {
        setAudioFile(file)
      }
    },
    [setAudioFile]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="w-full max-w-xl text-center">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Music className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            LyricVision
          </h1>
        </div>
        <p className="mb-10 text-muted-foreground">
          Create stunning lyric videos with custom visuals and animations.
        </p>

        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed p-16 transition-all duration-300 ${
            isDragging
              ? "border-primary bg-primary/5 scale-[1.02]"
              : audioFile
                ? "border-primary/50 bg-primary/5"
                : "border-border bg-card hover:border-primary/40 hover:bg-card/80"
          }`}
          role="button"
          tabIndex={0}
          aria-label="Upload audio file"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              fileInputRef.current?.click()
            }
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleFile(file)
            }}
          />

          {audioFile ? (
            <div className="flex flex-col items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20">
                <FileAudio className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{audioFile.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {(audioFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
              <p className="text-xs text-muted-foreground">Click to change file</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary transition-colors group-hover:bg-primary/20">
                <Upload className="h-8 w-8 text-muted-foreground transition-colors group-hover:text-primary" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">
                  Drop your audio file here
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  or click to browse (MP3, WAV, OGG, FLAC)
                </p>
              </div>
            </div>
          )}
        </div>

        {audioFile && (
          <Button
            onClick={() => setScreen(2)}
            size="lg"
            className="mt-8 gap-2 text-base"
          >
            Continue to Lyrics
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
