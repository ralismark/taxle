import * as INat from './api'

export type Gamemode = {
  place: INat.Place | null,
  rootTaxon: INat.Taxon,
}

export const DEFAULT_GAMEMODE: Gamemode = {
  place: null,
  rootTaxon: INat.TAXON_LIFE,
}

export async function gamemodeFromQueryParams(): Promise<Gamemode> {
  const gm: Gamemode = {...DEFAULT_GAMEMODE}
  const pageSearchParams = new URLSearchParams(location.search)

  const asNat = (v: string | null): number | null => {
    if (v === null) return null
    const n = Number(v)
    if (!isFinite(n) || n <= 0) return null
    return n
  }

  const place = asNat(pageSearchParams.get("place"))
  if (place) gm.place = await INat.places_details.fetch(place)

  const rootTaxon = asNat(pageSearchParams.get("taxon"))
  if (rootTaxon) gm.rootTaxon = await INat.taxa_details.fetch(rootTaxon)

  return gm
}

export function gamemodeToQueryParams(gm: Gamemode): URLSearchParams {
  const params = new URLSearchParams()
  if (gm.place) {
    params.set("place", gm.place.id.toString())
  }
  if (gm.rootTaxon.id !== INat.TAXON_LIFE.id) {
    params.set("taxon", gm.rootTaxon.id.toString())
  }

  return params
}

export async function pickObservation(gm: Gamemode): Promise<INat.Observation> {
  const q: INat.ObservationSearchParams = {
    quality_grade: ["research"],
    place_id: gm.place ? [gm.place.id] : undefined,
    taxon_id: [gm.rootTaxon.id],
    order_by: "random",
    photos: true,
  }

  const preSearch = await INat.observations_search.fetch({...q, per_page: 0})
  const search = await INat.observations_search.fetch({
    ...q,
    per_page: 1,
    page: Math.floor(Math.random() * Math.min(10_000, preSearch?._total_results ?? 1)),
  })

  if (search.length < 1) throw Error("No matching observations!")
  return search[0]
}
