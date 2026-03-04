"use client"

import { useAppContext } from "@/lib/app-context"
import { ScreenAudioUpload } from "./screen-audio-upload"
import { ScreenLyricsEditor } from "./screen-lyrics-editor"
import { ScreenVisualEffects } from "./screen-visual-effects"
import { Music, FileText, Sparkles, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

const STEPS = [
  { screen: 1 as const, label: "Audio", icon: Music },
  { screen: 2 as const, label: "Lyrics", icon: FileText },
  { screen: 3 as const, label: "Visuals", icon: Sparkles },
]

export function AppShell() {
  const { screen, setScreen, audioFile, audioRef, audioUrl } = useAppContext()

  const canGoBack = screen > 1
  const canGoForward = screen < 3 && audioFile !== null

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Top Navigation - shown only on screens 2 & 3 */}
      {screen > 1 && (
        <header className="flex items-center justify-between border-b border-border px-4 py-2 lg:px-6">
          {/* Left: Back button */}
          <div className="flex items-center gap-2">
            {canGoBack && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1"
                onClick={() => setScreen((screen - 1) as 1 | 2 | 3)}
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
            )}
          </div>

          {/* Center: Step indicators */}
          <nav className="flex items-center gap-1" aria-label="Steps">
            {STEPS.map((step) => {
              const Icon = step.icon
              const isActive = screen === step.screen
              const isComplete = screen > step.screen
              const isDisabled = step.screen > 1 && !audioFile

              return (
                <button
                  key={step.screen}
                  onClick={() => {
                    if (!isDisabled) setScreen(step.screen)
                  }}
                  disabled={isDisabled}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : isComplete
                        ? "text-foreground hover:bg-secondary"
                        : isDisabled
                          ? "cursor-not-allowed text-muted-foreground/40"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                  aria-current={isActive ? "step" : undefined}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{step.label}</span>
                  {isComplete && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                      {"✓"}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right: Forward button */}
          <div className="flex items-center gap-2">
            {canGoForward && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1"
                onClick={() => setScreen((screen + 1) as 2 | 3)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </header>
      )}

      {/* Persistent audio element */}
      <audio ref={audioRef} src={audioUrl ?? undefined} preload="metadata" />

      {/* Screen Content */}
      <main className="flex-1 overflow-hidden">
        {screen === 1 && <ScreenAudioUpload />}
        {screen === 2 && <ScreenLyricsEditor />}
        {screen === 3 && <ScreenVisualEffects />}
      </main>
    </div>
  )
}
