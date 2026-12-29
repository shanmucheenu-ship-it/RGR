import { useEffect, useState } from 'react'
import { CAMERAS } from './data'

export interface CameraItem {
  id: string
  model: string
  name: string
  category: string
  description: string
  specs: string[]
  pricePerDay: number
  available: boolean
  image?: string
  badge?: string
}

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function useCameras() {
  const [cameras, setCameras] = useState<CameraItem[]>(() => CAMERAS as unknown as CameraItem[])

  useEffect(() => {
    let active = true
    fetch('/api/public/equipment')
      .then(r => r.json())
      .then(data => {
        if (!active || !data?.success || !Array.isArray(data.items)) return

        const dbCameras = data.items.filter(
          (item: any) => String(item.type || item.category || '').toLowerCase() === 'camera'
        )
        if (dbCameras.length === 0) return

        const baseMap = new Map<string, CameraItem>()
        for (const c of CAMERAS) {
          baseMap.set(c.id, { ...(c as unknown as CameraItem) })
        }

        const merged: CameraItem[] = []
        const seenIds = new Set<string>()

        for (const dbItem of dbCameras) {
          const nameSlug = slugify(String(dbItem.name || ''))
          const modelSlug = slugify(String(dbItem.model || ''))
          const existing =
            baseMap.get(nameSlug) ||
            baseMap.get(modelSlug) ||
            Array.from(baseMap.values()).find(
              c => slugify(c.model) === nameSlug || slugify(c.name) === nameSlug
            )

          const id = existing?.id || nameSlug || `cam-${dbItem.id}`
          seenIds.add(id)

          let parsedSpecs: string[] = existing?.specs || []
          if (dbItem.specs) {
            try {
              const s = JSON.parse(dbItem.specs)
              if (Array.isArray(s) && s.length > 0) parsedSpecs = s
            } catch {
              // keep existing
            }
          }

          merged.push({
            id,
            model: dbItem.model || existing?.model || dbItem.name,
            name: dbItem.name || existing?.name || dbItem.model,
            category: dbItem.brand ? `${dbItem.brand} DSLR` : existing?.category || 'Camera',
            description: dbItem.description || existing?.description || '',
            specs: parsedSpecs,
            pricePerDay: Number(dbItem.daily_rate ?? existing?.pricePerDay ?? 0),
            available: dbItem.status === 'available' && Number(dbItem.available_count ?? 1) > 0,
            image: dbItem.image_url || existing?.image,
            badge: dbItem.is_featured ? 'Featured' : existing?.badge,
          })
        }

        // Keep 'other' custom option if present
        const otherCam = baseMap.get('other')
        if (otherCam && !seenIds.has('other')) {
          merged.push(otherCam)
        }

        if (merged.length > 0) {
          setCameras(merged)
        }
      })
      .catch(() => {
        // Fallback silently to static CAMERAS if API is unreachable
      })

    return () => {
      active = false
    }
  }, [])

  return cameras
}
