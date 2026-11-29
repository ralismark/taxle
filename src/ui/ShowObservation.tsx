import './ShowObservation.css'
import * as INat from '../api'
import { useMemo } from 'react'

const redact = "█████"

export function ShowObservation(props: { observation: INat.Observation }) {
  const obs = props.observation

  const description = useMemo(() => {
    let txt = obs.description
    if (!txt) return null
    if (obs.taxon?.preferred_common_name) txt = txt.replaceAll(new RegExp(obs.taxon?.preferred_common_name, "gi"), redact)
    if (obs.taxon?.name) txt = txt.replaceAll(new RegExp(obs.taxon?.name, "gi"), redact)
    return txt
  }, [obs])

  return <section className="ShowObservation">
    <div className="ShowObservation__carousel">
      {obs.photos && obs.photos.map(photo => (
        <figure
          key={photo.id}
        >
          <img
            width={photo.original_dimensions.width}
            height={photo.original_dimensions.height}
            src={photo.url?.replace(/[a-z]+(\.[a-z0-9.]+)$/, "large$1")}
          />
          <figcaption>
            {photo.attribution}
          </figcaption>
        </figure>
      ))}
    </div>

    <dl>
      {description && <>
        <dt>What</dt>
        <dd>{description}</dd>
      </>}
      {obs.place_guess && <>
        <dt>Where</dt>
        <dd>{obs.place_guess}</dd>
      </>}
      {obs.observed_on_string && <>
        <dt>When</dt>
        <dd>{obs.observed_on_string}</dd>
      </>}
    </dl>
  </section>
}
