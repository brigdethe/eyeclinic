import Accordion from '../../components/Accordion/Accordion.jsx'
import Action from '../../components/Action/Action.jsx'
import Page from '../../components/Page/Page.jsx'
import PageSection from '../../components/Page/PageSection.jsx'
import { APPLY, ASK_ABOUT_ROLE, ROLE } from './careers.js'
import './Careers.css'

const HERO = {
  title: [['Careers at'], ['Kountry', 'Eyecare']],
  text: 'Explore the Business Development Manager role at our clinic on Spintex Road, Accra.',
  actions: [
    { label: 'View Vacancy', href: '#vacancies' },
    { label: 'Email Your CV', href: APPLY },
  ],
}

function RoleDetails() {
  return (
    <div className="careers-role-content">
      <p>Help develop business opportunities and maintain client relationships at Kountry Eyecare.</p>

      <h4>What you will do</h4>
      <ul className="careers-responsibilities">
        {ROLE.responsibilities.map((responsibility) => <li key={responsibility}>{responsibility}</li>)}
      </ul>

      <div className="careers-apply" id="apply">
        <h4>How to apply</h4>
        <p>
          Send your CV to <a href={APPLY}>kountryeyecare@gmail.com</a>.
          You can also message us on <a href={ASK_ABOUT_ROLE} target="_blank" rel="noreferrer">+233 54 848 1866</a>.
        </p>
        <div className="careers-apply-actions">
          <Action href={APPLY}>Email Your CV</Action>
          <Action href={ASK_ABOUT_ROLE}>Ask About the Role</Action>
        </div>
        <p className="careers-apply-note">Attach your CV before sending your email.</p>
      </div>
    </div>
  )
}

const VACANCIES = [{
  title: ROLE.title,
  meta: <><span>{ROLE.category}</span><span>{ROLE.location}</span></>,
  toggleLabels: ['View Role', 'Hide Details'],
  content: <RoleDetails />,
}]

export default function Careers() {
  return (
    <Page hero={HERO}>
      <PageSection
        id="vacancies"
        title="Current vacancies"
        text="One role at our clinic on Spintex Road, Accra. Read the responsibilities and send us your CV."
        layout="beside"
        action={{ label: 'View Vacancy Poster', href: ROLE.poster }}
      >
        <div className="careers-list">
          <p className="careers-count">1 vacancy</p>
          <Accordion items={VACANCIES} />
        </div>
      </PageSection>
    </Page>
  )
}
