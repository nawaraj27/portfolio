import { World } from './components/world/World'
import { LivingValley, ValleyBand } from './components/world/ValleyBand'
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
      <main id="page">
        <World />
        <Hero /><About />
        <ValleyBand id="one" from="var(--color-paper)" next="var(--color-dark)" />
        <Agents /><Skills />
        <ValleyBand id="two" from="var(--color-cream)" next="#f8c793" shape={1} />
        <Projects /><Websites />
        <ValleyBand id="three" from="var(--color-paper)" next="var(--color-dark)" />
        <Experience /><Education /><Contact />
      </main>
      <LivingValley />
      <QuickContact />
    </>
  )
}
