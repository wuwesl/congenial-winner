"use client"

import { useState, useCallback } from "react"
import { Search, Loader2, ImageIcon, Video, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  searchPexelsPhotos,
  searchPexelsVideos,
  type PexelsPhoto,
  type PexelsVideo,
} from "@/app/actions/pexels"

interface PexelsSearchDialogProps {
  mode: "images" | "videos"
  onSelect: (url: string) => void
}

export function PexelsSearchDialog({ mode, onSelect }: PexelsSearchDialogProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [photos, setPhotos] = useState<PexelsPhoto[]>([])
  const [videos, setVideos] = useState<PexelsVideo[]>([])
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [totalResults, setTotalResults] = useState(0)

  const handleSearch = useCallback(
    async (searchQuery: string, pageNum: number = 1) => {
      if (!searchQuery.trim()) return

      setLoading(true)
      try {
        if (mode === "images") {
          const result = await searchPexelsPhotos(searchQuery, pageNum, 12)
          if (pageNum === 1) {
            setPhotos(result.photos)
          } else {
            setPhotos((prev) => [...prev, ...result.photos])
          }
          setTotalResults(result.total_results)
          setHasMore(result.photos.length === 12 && result.total_results > pageNum * 12)
        } else {
          const result = await searchPexelsVideos(searchQuery, pageNum, 12)
          if (pageNum === 1) {
            setVideos(result.videos)
          } else {
            setVideos((prev) => [...prev, ...result.videos])
          }
          setTotalResults(result.total_results)
          setHasMore(result.videos.length === 12 && result.total_results > pageNum * 12)
        }
        setPage(pageNum)
        setHasSearched(true)
      } catch (error) {
        console.error("Pexels search error:", error)
      } finally {
        setLoading(false)
      }
    },
    [mode]
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleSearch(query, 1)
  }

  const handleLoadMore = () => {
    handleSearch(query, page + 1)
  }

  const handleSelectPhoto = (photo: PexelsPhoto) => {
    onSelect(photo.src.landscape)
    setOpen(false)
  }

  const handleSelectVideo = (video: PexelsVideo) => {
    // Find the best quality HD file
    const hdFile = video.video_files.find(
      (f) => f.quality === "hd" && f.width >= 1280
    )
    const sdFile = video.video_files.find((f) => f.quality === "sd")
    const selectedFile = hdFile || sdFile || video.video_files[0]
    if (selectedFile) {
      onSelect(selectedFile.link)
    }
    setOpen(false)
  }

  const isImages = mode === "images"
  const Icon = isImages ? ImageIcon : Video

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="group relative overflow-hidden rounded-lg border border-dashed p-3 text-left transition-all border-border hover:border-primary/40">
          <div
            className={`mb-2 flex h-12 items-center justify-center rounded ${
              isImages
                ? "bg-gradient-to-br from-teal-900/50 to-cyan-900/50"
                : "bg-gradient-to-br from-rose-900/50 to-orange-900/50"
            }`}
          >
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <span className="text-xs font-medium text-foreground">
            {isImages ? "Images" : "Videos"}
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-primary" />
            Search Pexels {isImages ? "Images" : "Videos"}
          </DialogTitle>
          <DialogDescription>
            Browse and select free stock {isImages ? "photos" : "videos"} for your lyric video background
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            placeholder={`Search ${isImages ? "backgrounds" : "video backgrounds"} (e.g., abstract, nature, city lights)...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={loading || !query.trim()}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </form>

        <ScrollArea className="flex-1 -mx-6 px-6">
          {!hasSearched ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Icon className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">
                Search for free stock {isImages ? "photos" : "videos"} from Pexels
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Try: abstract, gradient, nature, city, neon
              </p>
            </div>
          ) : (isImages ? photos.length === 0 : videos.length === 0) && !loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-muted-foreground">
                No {isImages ? "images" : "videos"} found for &quot;{query}&quot;
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {totalResults > 0 && (
                <p className="text-xs text-muted-foreground">
                  {totalResults.toLocaleString()} results
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {isImages
                  ? photos.map((photo) => (
                      <button
                        key={photo.id}
                        onClick={() => handleSelectPhoto(photo)}
                        className="group relative aspect-video overflow-hidden rounded-lg border border-border hover:border-primary transition-all focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <img
                          src={photo.src.medium}
                          alt={photo.alt || "Pexels photo"}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="absolute bottom-2 left-2 right-2">
                            <p className="text-xs text-white truncate">by {photo.photographer}</p>
                          </div>
                        </div>
                      </button>
                    ))
                  : videos.map((video) => (
                      <button
                        key={video.id}
                        onClick={() => handleSelectVideo(video)}
                        className="group relative aspect-video overflow-hidden rounded-lg border border-border hover:border-primary transition-all focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <img
                          src={video.image}
                          alt="Pexels video thumbnail"
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="rounded-full bg-black/50 p-2 opacity-70 group-hover:opacity-100 transition-opacity">
                            <Video className="h-6 w-6 text-white" />
                          </div>
                        </div>
                        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                          <span className="text-xs text-white/80 bg-black/40 px-1.5 py-0.5 rounded">
                            {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, "0")}
                          </span>
                          <span className="text-xs text-white truncate bg-black/40 px-1.5 py-0.5 rounded max-w-[60%]">
                            {video.user.name}
                          </span>
                        </div>
                      </button>
                    ))}
              </div>

              {hasMore && (
                <div className="flex justify-center pt-2 pb-4">
                  <Button variant="outline" onClick={handleLoadMore} disabled={loading} className="gap-2">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Load more
                  </Button>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        <div className="flex items-center justify-between pt-4 border-t border-border text-xs text-muted-foreground">
          <span>{isImages ? "Photos" : "Videos"} provided by Pexels</span>
          <a
            href="https://www.pexels.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 hover:text-foreground transition-colors"
          >
            pexels.com
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </DialogContent>
    </Dialog>
  )
}
