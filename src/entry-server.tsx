import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { App } from './App'
import { about as words, education, person } from './content/portfolio'

export const render = () => renderToString(<StrictMode><App /></StrictMode>)
/** The person behind the site, in the words search engines understand. Only facts that the page itself shows. */
export const about = () => ({
  name: `${person.first} ${person.last}`, givenName: person.first, familyName: person.last, jobTitle: person.title, description: words[0], sameAs: [person.github],
  address: { '@type': 'PostalAddress', addressLocality: 'Bhaktapur', addressCountry: 'NP' }, alumniOf: { '@type': 'CollegeOrUniversity', name: education.school },
  knowsAbout: ['Python', 'Django', 'FastAPI', 'Go', 'React', 'AI agents', 'Retrieval-Augmented Generation (RAG)', 'Payment integration'],
})
