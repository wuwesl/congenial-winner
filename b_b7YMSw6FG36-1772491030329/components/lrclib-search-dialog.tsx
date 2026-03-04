"use client"

import { useState, useCallback, useRef } from "react"
import { parseLRC, parsePlainLyrics, formatTime } from "@/lib/lrc-parser"
import type { LyricLine } from "@/lib/types"
import {
  Search,
  Loader2,
  Music,
  User,
  Disc3,
  Clock,
  Check,
  AlertCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface LrclibResult {
  id: number
  trackName: string
  artistName: string
  albumName: string
  duration: number
  instrumental: boolean
  plainLyrics: string | null
  syncedLyrics: string | null
}

interface LrclibSearchDialogProps {
  onSelect: (lyrics: LyricLine[]) => void
}

export function LrclibSearchDialog({ onSelect }: LrclibSearchDialogProps) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<"quick" | "advanced">("quick")
  const [query, setQuery] = useState("")
  const [trackName, setTrackName] = useState("")
  const [artistName, setArtistName] = useState("")
  const [results, setResults] = useState<LrclibResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const handleSearch = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setIsLoading(true)
    setError(null)
    setResults([])
    setHasSearched(true)

    try {
      const params = new URLSearchParams()
      if (mode === "quick") {
        if (!query.trim()) {
          setError("Please enter a search term.")
          setIsLoading(false)
          return
        }
        params.set("q", query.trim())
      } else {
        if (!trackName.trim()) {
          setError("Track name is required for advanced search.")
          setIsLoading(false)
          return
        }
        params.set("track_name", trackName.trim())
        if (artistName.trim()) {
          params.set("artist_name", artistName.trim())
        }
      }

      const response = await fetch(
        `https://lrclib.net/api/search?${params.toString()}`,
        {
          signal: controller.signal,
          headers: {
            "Lrclib-Client": "LyricVision v1.0 (https://v0.dev)",
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Search failed (${response.status})`)
      }

      const data: LrclibResult[] = await response.json()
      setResults(data)
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred."
      )
    } finally {
      setIsLoading(false)
    }
  }, [mode, query, trackName, artistName])

  const handleSelect = useCallback(
    (result: LrclibResult) => {
      let lyrics: LyricLine[] = []

      if (result.syncedLyrics) {
        const parsed = parseLRC(result.syncedLyrics)
        lyrics = parsed.lyrics
      } else if (result.plainLyrics) {
        lyrics = parsePlainLyrics(result.plainLyrics)
      }

      onSelect(lyrics)
      setOpen(false)
    },
    [onSelect]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault()
        handleSearch()
      }
    },
    [handleSearch]
  )

  const resetState = useCallback(() => {
    setResults([])
    setError(null)
    setHasSearched(false)
    setQuery("")
    setTrackName("")
    setArtistName("")
    setMode("quick")
  }, [])

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) resetState()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Search className="h-4 w-4" />
          Search LRCLIB
        </Button>
      </DialogTrigger>

      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl bg-background border-border">
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-foreground">
            Search LRCLIB
          </DialogTitle>
          <DialogDescription>
            Find timestamped lyrics to automatically fill your timeline
          </DialogDescription>
        </DialogHeader>

        {/* Search Mode Tabs */}
        <div className="flex gap-1 rounded-lg bg-secondary p-1 shrink-0">
          <button
            onClick={() => setMode("quick")}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              mode === "quick"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Quick Search
          </button>
          <button
            onClick={() => setMode("advanced")}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              mode === "advanced"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Advanced
          </button>
        </div>

        {/* Search Inputs */}
        <div className="shrink-0 space-y-3">
          {mode === "quick" ? (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search songs, artists, albums..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="pl-9 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
                  autoFocus
                />
              </div>
              <Button onClick={handleSearch} disabled={isLoading} className="gap-2">
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Search
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Music className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Track name (required)"
                    value={trackName}
                    onChange={(e) => setTrackName(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="pl-9 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
                    autoFocus
                  />
                </div>
                <div className="relative flex-1">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Artist name (optional)"
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="pl-9 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
                  />
                </div>
              </div>
              <Button
                onClick={handleSearch}
                disabled={isLoading}
                className="w-full gap-2"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Search
              </Button>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="min-h-0 flex-1">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
              <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-3 text-sm text-muted-foreground">
                Searching LRCLIB...
              </p>
            </div>
          )}

          {!isLoading && hasSearched && results.length === 0 && !error && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                <Search className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No results found
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try different keywords or use advanced search
              </p>
            </div>
          )}

          {!isLoading && results.length > 0 && (
            <ScrollArea className="h-[40vh]">
              <div className="space-y-2 pr-3">
                {results.map((result) => (
                  <button
                    key={result.id}
                    onClick={() => handleSelect(result)}
                    className="group flex w-full items-start gap-4 rounded-lg border border-border bg-card px-4 py-3 text-left transition-all hover:border-primary/40 hover:bg-primary/5"
                  >
                    {/* Album art placeholder */}
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-secondary">
                      <Disc3 className="h-5 w-5 text-muted-foreground" />
                    </div>

                    {/* Track info */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {result.trackName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {result.artistName}
                        {result.albumName ? ` - ${result.albumName}` : ""}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {result.duration > 0 && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {formatTime(result.duration)}
                          </span>
                        )}
                        {result.syncedLyrics && (
                          <Badge
                            variant="default"
                            className="h-5 px-1.5 text-[10px] font-medium bg-primary text-primary-foreground"
                          >
                            Synced
                          </Badge>
                        )}
                        {!result.syncedLyrics && result.plainLyrics && (
                          <Badge
                            variant="secondary"
                            className="h-5 px-1.5 text-[10px] font-medium"
                          >
                            Plain
                          </Badge>
                        )}
                        {result.instrumental && (
                          <Badge
                            variant="outline"
                            className="h-5 px-1.5 text-[10px] font-medium"
                          >
                            Instrumental
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Select indicator */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-0 transition-opacity group-hover:opacity-100 bg-primary">
                      <Check className="h-4 w-4 text-primary-foreground" />
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}

          {!isLoading && !hasSearched && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                <Music className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Search for synced lyrics
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Find timestamped lyrics from LRCLIB&apos;s open database to automatically fill your timeline
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
