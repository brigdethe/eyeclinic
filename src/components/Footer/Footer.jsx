import Button from '../Button/Button.jsx'
import { CALL, CALL_OTHER, EMAIL, WHATSAPP } from '../../contact.js'
import { HERE, HOME, PAGES } from '../../links.js'
import FooterName from './FooterName.jsx'
import './Footer.css'

const EXPLORE = [['Home', HOME], ...PAGES]

const away = { target: '_blank', rel: 'noreferrer' }

export default function Footer() {
  return (
    <footer className="footer" data-nav="pale" data-on="pale">
      <div className="footer-top">
        <Button className="button footer-call" href={CALL}>Call Us</Button>
        <div className="footer-links">
          <nav aria-labelledby="footer-explore">
            <h2 id="footer-explore">Explore</h2>
            <ul>
              {EXPLORE.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}
            </ul>
          </nav>
          <div>
            <h2>Contact</h2>
            <ul>
              <li><a href={WHATSAPP} {...away}>WhatsApp</a></li>
              <li><a href={CALL}>0548481866</a></li>
              <li><a href={CALL_OTHER}>0548503833</a></li>
              <li><a href={EMAIL}>Email us</a></li>
            </ul>
          </div>
        </div>
      </div>
      <FooterName eye={HERE === HOME} />
      <p className="footer-copyright">© {new Date().getFullYear()} Kountry Eyecare</p>
    </footer>
  )
}
