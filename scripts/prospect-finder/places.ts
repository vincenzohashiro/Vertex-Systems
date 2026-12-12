// Discovery via the official Google Places API (New) "Text Search".
// Scraping Google Maps or the business directories directly would breach their
// terms of service, so this is the only discovery source.
// Docs: https://developers.google.com/maps/documentation/places/web-service/text-search

export interface Place {
  placeId: string
  name: string
  address: string
  website: string | null
  phone: string | null
  rating: number | null
  reviewCount: number
}

interface RawPlace {
  id: string
  displayName?: { text?: string }
  formattedAddress?: string
  websiteUri?: string
  nationalPhoneNumber?: string
  rating?: number
  userRatingCount?: number
  businessStatus?: string
}

const ENDPOINT = 'https://places.googleapis.com/v1/places:searchText'
const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.websiteUri',
  'places.nationalPhoneNumber',
  'places.rating',
  'places.userRatingCount',
  'places.businessStatus',
  'nextPageToken',
].join(',')

export async function searchPlaces(textQuery: string, apiKey: string, maxPages: number): Promise<Place[]> {
  const places: Place[] = []
  let pageToken: string | undefined

  for (let page = 0; page < maxPages; page++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify({ textQuery, regionCode: 'PH', languageCode: 'en', pageSize: 20, pageToken }),
    })
    if (!res.ok) {
      throw new Error(`Places API ${res.status} for "${textQuery}": ${(await res.text()).slice(0, 300)}`)
    }
    const body = (await res.json()) as { places?: RawPlace[]; nextPageToken?: string }

    for (const p of body.places ?? []) {
      if (p.businessStatus && p.businessStatus !== 'OPERATIONAL') continue
      places.push({
        placeId: p.id,
        name: p.displayName?.text ?? '',
        address: p.formattedAddress ?? '',
        website: p.websiteUri ?? null,
        phone: p.nationalPhoneNumber ?? null,
        rating: p.rating ?? null,
        reviewCount: p.userRatingCount ?? 0,
      })
    }

    pageToken = body.nextPageToken
    if (!pageToken) break
  }

  return places.filter((p) => p.name)
}
