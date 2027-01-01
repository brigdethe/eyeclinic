import { useEffect } from 'react'
import { HERE, PAGES } from '../../links.js'
import Footer from '../Footer/Footer.jsx'
import Navbar from '../Navbar/Navbar.jsx'
import Prefooter from '../Prefooter/Prefooter.jsx'
import PageHero from './PageHero.jsx'
import usePhase from './usePhase.js'
import './Page.css'

const sky = PAGES.find(([, href]) => href === HERE)?.[2]

// Every page but the home page: the navbar, a one-screen green hero, the page's own sections
// as `children`, then the same ending as the home page. `hero` is passed to PageHero.
export default function Page({ hero, children }) {
  const phase = usePhase()

  // A link to one section, such as /eye-care/#glaucoma. The browser looks for it before React has
  // drawn the page, so it is found here instead.
  useEffect(() => {
    if (phase !== 'reveal') return
    const section = document.getElementById(decodeURIComponent(window.location.hash.slice(1)))
    section?.scrollIntoView({ behavior: 'instant' })
  }, [phase])

  return (
    <>
      <Navbar phase={phase} />
      <main data-page={sky ?? 'green'} data-phase={phase}>
        <PageHero {...hero} phase={phase} />
        <div className="page-body">{children}</div>
        <Prefooter />
      </main>
      <Footer />
    </>
  )
}
