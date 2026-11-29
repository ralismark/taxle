import './App.css'
import { StrictMode, use, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Gamemode, GamemodeContext, gamemodeFromQueryParams, gamemodeToQueryParams } from '../gamemode'
import { GamemodeSelector } from './GamemodeSelector'
import { Taxle } from './Game'

const presetGamemode = gamemodeFromQueryParams()

function Body() {
  const [phase, setPhase] = useState<"prepare" | "play">("prepare")

  const [gamemode, setGamemode] = useState<Gamemode>(use(presetGamemode))
  useEffect(() => {
    const url = new URL(location.href)
    url.search = ""
    const qp = gamemodeToQueryParams(gamemode)
    if (qp.size) url.search = `?${qp}`
    history.replaceState(null, "", url)
  }, [gamemode])

  if (phase == "prepare") {
    return <>
      <section className="Body__GamemodeSelector">
        <p>
          I want to try identify organisms:
        </p>

        <GamemodeSelector
          gamemode={gamemode}
          setGamemode={setGamemode}
        />

        <button onClick={() => setPhase("play")}>Play!</button>
      </section>
    </>
  } else if (phase == "play") {
    return <>
      <Taxle gamemode={gamemode} />
    </>
  }
}

createRoot(document.body).render(
  <StrictMode>
    <header>
      <h1>
        <span className="TaxleLogo">
          <a href="">
            Taxle!
          </a>
        </span>
        <span className="__suffix">
          .<a href="https://kwellig.garden">kwellig.garden</a>
        </span>
      </h1>
    </header>

    <main>
      <Body />
    </main>

    <footer>
      <p>
        All data from <a href="https://www.inaturalist.org/">INaturalist</a>
      </p>
    </footer>
  </StrictMode>
)
