import { World } from './components/world/World'
import { Valley, Vista } from './components/world/Valley'
import { Arcade } from './components/games/Arcade'
import { Nav } from './components/navigation/Nav'
import { Hero } from './components/sections/Hero'
import { Agents } from './components/sections/Agents'
import { About, Contact, Education, Experience, QuickContact, Websites } from './components/sections/Sections'
import { Skills } from './components/skills/Skills'
import { Projects } from './components/projects/Projects'

export function App() {
  return (
    <>
      <a href="#about" className="skip btn btn-main">Skip to content</a>
      <Nav />
      <Valley />
      <main id="page">
        <World />
        <Hero /><About />
        <Vista id="one" place="pitch" from="var(--color-paper)" next="var(--color-dark)" title="The football ground" text="Bikash practises his curling shots here. Some hit the net, some hit the tree." game="penalty" play="Take a penalty" />
        <Agents /><Skills />
        <Vista id="two" place="forest" from="var(--color-cream)" next="#f8c793" shape={1} title="The wood" text="Trees come down, and grow back. Some things between them are easy to miss." game="hidden" play="Find what is hidden" />
        <Projects /><Websites />
        <Vista id="three" place="lake" from="var(--color-paper)" next="var(--color-dark)" title="The lake" text="Good things bite when you wait for the right moment." game="fishing" play="Go fishing" />
        <Experience /><Education /><Contact />
      </main>
      <Arcade />
      <QuickContact />
    </>
  )
}
