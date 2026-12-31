import { World } from './components/world/World'
import { Nav } from './components/navigation/Nav'
import { Hero } from './components/sections/Hero'
import { Agents } from './components/sections/Agents'
import { About, Contact, Education, Experience, Projects, QuickContact, Skills, Websites } from './components/sections/Sections'

export function App() {
  return (
    <>
      <a href="#about" className="skip btn btn-main">Skip to content</a>
      <Nav />
      <main id="page">
        <World />
        <Hero /><About /><Agents /><Skills /><Projects /><Websites /><Experience /><Education /><Contact />
      </main>
      <QuickContact />
    </>
  )
}
