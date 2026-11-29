import "./ShowObservation.css"
import * as INat from '../api'
import { useMemo } from 'react'

export function ShowObservation(props: { observation: INat.Observation }) {
  const obs = props.observation

  const description = useMemo(() => {
    let txt = obs.description
    if (!txt) return null
    // TODO obscure species names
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
