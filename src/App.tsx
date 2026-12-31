import { World } from './components/world/World'
import { Nav } from './components/navigation/Nav'
import { Hero } from './components/sections/Hero'
import { About, Contact, Education, Experience, Projects, Skills, Websites } from './components/sections/Sections'

export function App() {
  return (
    <>
      <a href="#about" className="skip btn btn-main">Skip to content</a>
      <Nav />
      <main id="page">
        <World />
        <Hero /><About /><Skills /><Projects /><Websites /><Experience /><Education /><Contact />
      </main>
    </>
  )
}
