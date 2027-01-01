import { useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import Page from '../../components/Page/Page.jsx'
import PageSection from '../../components/Page/PageSection.jsx'
import RoleCard from './RoleCard.jsx'
import { APPLY, ROLE } from './careers.js'
import './Careers.css'

const HERO = {
  title: [['Careers at'], ['Kountry', 'Eyecare']],
  text: 'Explore the Business Development Manager role at our clinic on Spintex Road, Accra.',
  actions: [
    { label: 'View Vacancy', href: '#vacancies' },
    { label: 'Email Your CV', href: APPLY },
  ],
}

export default function Careers() {
  const [roleOpen, setRoleOpen] = useState(false)
  return (
    <>
      <Page hero={HERO}>
        <PageSection id="vacancies" title="Current vacancies"
          text="One role at our clinic on Spintex Road, Accra. Read the responsibilities and send us your CV."
          layout="beside" action={{ label: 'View Vacancy Poster', href: ROLE.poster }}>
          <div className="careers-list">
            <p className="careers-count">1 vacancy</p>
            <article className="careers-vacancy" aria-labelledby="vacancy-title">
              <div>
                <h3 id="vacancy-title">{ROLE.title}</h3>
                <p className="careers-vacancy-meta"><span>{ROLE.category}</span><span>{ROLE.location}</span></p>
              </div>
              <Button aria-haspopup="dialog" aria-controls="career-role-card" onClick={() => setRoleOpen(true)}>View Role</Button>
            </article>
          </div>
        </PageSection>
      </Page>
      <RoleCard open={roleOpen} onClose={() => setRoleOpen(false)} />
    </>
  )
}
