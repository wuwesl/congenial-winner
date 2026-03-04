"use server"

const PEXELS_API_KEY = process.env.PEXELS_API_KEY || "VqsQCdnyW5XkDMidGkbnjDsGJXPyqHsNwxWU9r0NPkU48x2XnTqwWo8l"

export interface PexelsPhoto {
  id: number
  width: number
  height: number
  url: string
  photographer: string
  photographer_url: string
  src: {
    original: string
    large2x: string
    large: string
    medium: string
    small: string
    portrait: string
    landscape: string
    tiny: string
  }
  alt: string
}

export interface PexelsSearchResult {
  total_results: number
  page: number
  per_page: number
  photos: PexelsPhoto[]
  next_page?: string
}

export async function searchPexelsPhotos(
  query: string,
  page: number = 1,
  perPage: number = 15
): Promise<PexelsSearchResult> {
  if (!query.trim()) {
    return { total_results: 0, page: 1, per_page: perPage, photos: [] }
  }

  const response = await fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}&orientation=landscape`,
    {
      headers: {
        Authorization: PEXELS_API_KEY,
      },
      next: { revalidate: 300 }, // Cache for 5 minutes
    }
  )

  if (!response.ok) {
    throw new Error(`Pexels API error: ${response.status}`)
  }

  return response.json()
}

export async function getCuratedPhotos(
  page: number = 1,
  perPage: number = 15
): Promise<PexelsSearchResult> {
  const response = await fetch(
    `https://api.pexels.com/v1/curated?page=${page}&per_page=${perPage}`,
    {
      headers: {
        Authorization: PEXELS_API_KEY,
      },
      next: { revalidate: 300 },
    }
  )

  if (!response.ok) {
    throw new Error(`Pexels API error: ${response.status}`)
  }

  return response.json()
}

// Video types
export interface PexelsVideoFile {
  id: number
  quality: string
  file_type: string
  width: number
  height: number
  fps: number
  link: string
}

export interface PexelsVideo {
  id: number
  width: number
  height: number
  url: string
  image: string
  duration: number
  user: {
    name: string
    url: string
  }
  video_files: PexelsVideoFile[]
}

export interface PexelsVideoSearchResult {
  total_results: number
  page: number
  per_page: number
  videos: PexelsVideo[]
  next_page?: string
}

export async function searchPexelsVideos(
  query: string,
  page: number = 1,
  perPage: number = 12
): Promise<PexelsVideoSearchResult> {
  if (!query.trim()) {
    return { total_results: 0, page: 1, per_page: perPage, videos: [] }
  }

  const response = await fetch(
    `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}&orientation=landscape`,
    {
      headers: {
        Authorization: PEXELS_API_KEY,
      },
      next: { revalidate: 300 },
    }
  )

  if (!response.ok) {
    throw new Error(`Pexels API error: ${response.status}`)
  }

  return response.json()
}
