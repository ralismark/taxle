import * as INat from './api'

export type Gamemode = {
  place: INat.Place | null
  rootTaxon: INat.Taxon

  withoutTaxons: INat.Taxon[],
  captive: boolean
}
export const DEFAULT_GAMEMODE: Gamemode = {
  captive: false,
  place: null,
  rootTaxon: INat.TAXON_LIFE,
  withoutTaxons: [],
}

function asNat(v: string | null): number | null {
  if (v === null) return null
  const n = Number(v)
  if (!isFinite(n) || n <= 0) return null
  return n
}

function asBool(v: string | null): boolean | null {
  if (v === "1") return true
  if (v === "0") return false
  return null
}

function asListOf<T>(f: (v: string) => T | null, v: string | null): T[] | null {
  if (v === null) return null
  const items = v.split(" ").filter(x => x !== "").map(f)
  if (items.some(x => x === null)) return null
  return items as T[]
}

export async function gamemodeFromQueryParams(): Promise<Gamemode> {
  const gm: Gamemode = {...DEFAULT_GAMEMODE}
  const pageSearchParams = new URLSearchParams(location.search)

  const captive = asBool(pageSearchParams.get("captive"))
  if (captive !== null) gm.captive = captive

  const place = asNat(pageSearchParams.get("place"))
  if (place !== null) gm.place = await INat.places_details.fetch(place)

  const rootTaxon = asNat(pageSearchParams.get("taxon"))
  if (rootTaxon !== null) gm.rootTaxon = await INat.taxa_details.fetch(rootTaxon)

  const withoutTaxons = asListOf(asNat, pageSearchParams.get("withoutTaxons"))
  if (withoutTaxons !== null) gm.withoutTaxons = await Promise.all(withoutTaxons.map(t => INat.taxa_details.fetch(t)))

  return gm
}

export function gamemodeToQueryParams(gm: Gamemode): URLSearchParams {
  const params = new URLSearchParams()
  if (gm.captive) {
    params.set("captive", "1")
  }
  if (gm.place) {
    params.set("place", gm.place.id.toString())
  }
  if (gm.rootTaxon.id !== INat.TAXON_LIFE.id) {
    params.set("taxon", gm.rootTaxon.id.toString())
  }
  if (gm.withoutTaxons.length > 0) {
    params.set("withoutTaxons", gm.withoutTaxons.map(t => t.id).join(" "))
  }

  return params
}

export async function pickObservation(gm: Gamemode): Promise<INat.Observation> {
  const q: INat.ObservationSearchParams = {
    place_id: gm.place ? [gm.place.id] : undefined,
    taxon_id: [gm.rootTaxon.id],
    identified: true,

    order_by: "random",
    without_taxon_id: gm.withoutTaxons.map(t => t.id),
    photos: true,
  }
  if (gm.captive) {
    q.identifications = ["most_agree"]
    q.not_casual_excluding_captive = true
    q.quality_grade = ["casual", "research"]
  } else {
    q.identifications = ["most_agree"]
    q.quality_grade = ["research"]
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

export const ADVANCED_GAMEMODE_OPTIONS: (keyof Gamemode)[] = [
  "withoutTaxons",
  "captive",
]

export function gamemodeUsesAdvancedOptions(gm: Gamemode): boolean {
  for (const k of ADVANCED_GAMEMODE_OPTIONS) {
    if (gm instanceof Array) {
      if (gm.length !== (DEFAULT_GAMEMODE[k] as any[]).length) return true
    } else {
      if (gm[k] !== DEFAULT_GAMEMODE[k]) return true
    }
  }
  return false
}
