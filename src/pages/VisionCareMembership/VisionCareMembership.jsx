import Accordion from '../../components/Accordion/Accordion.jsx'
import Action from '../../components/Action/Action.jsx'
import FeatureTabs from '../../components/FeatureTabs/FeatureTabs.jsx'
import Draft from '../../components/Page/Draft.jsx'
import Page from '../../components/Page/Page.jsx'
import PageSection from '../../components/Page/PageSection.jsx'
import { ASK_MEMBERSHIP, CALL, DIRECTIONS, JOIN_VISIONCARE, whatsApp } from '../../contact.js'
import { photo } from '../../photos.js'
import './VisionCareMembership.css'

const HERO = {
  eye: false,
  title: [['VisionCare'], ['Membership']],
  text: 'One yearly payment covers your eye test, a frame and lenses. Plans start at GHS\u00a0600 a year.',
  actions: [{ label: 'Join VisionCare', href: JOIN_VISIONCARE }, { label: 'Call Us', href: CALL }],
}

// Prices and benefits from the clinic's confirmed brochure.
const join = (name, price) => ({
  label: `Join ${name}`,
  href: whatsApp(`Hello, I would like to join the VisionCare ${name} plan at ${price.replace('\u00a0', ' ')} a year.`),
})
const PLANS = [
  {
    name: 'Basic',
    price: 'GHS\u00a0600',
    text: 'For people who need glasses for one distance, such as reading or driving. It includes 1 eye test, a frame and single vision lenses with white AR.',
    src: photo('eyewear-green-desktop.jpg?tr=w-1600,q-80'),
    alt: 'Three pairs of glasses on a white plate among green leaves',
    focus: '0% 50%',
  },
  {
    name: 'Plus',
    price: 'GHS\u00a01,650',
    text: 'For people who need one pair of glasses to see both near and far. It includes 1 eye test, a frame, progressive photo AR lenses and priority booking, with 1 OCT or visual field scan if required.',
    src: photo('img-10.jpg'),
    alt: 'A hand holding a round lens above a tray of test lenses',
    focus: '60% 50%',
  },
  {
    name: 'Premium',
    price: 'GHS\u00a02,750',
    text: 'For people who want 2 eye tests and an eye scan every year. It also includes a frame, progressive photo BB lenses, priority booking, chronic care support and a frame replacement.',
    src: photo('img-6.jpg'),
    alt: 'A man having his eye scanned at the clinic',
    focus: '50% 50%',
  },
].map((plan) => ({
  ...plan, tab: plan.name, label: `${plan.name} plan`, title: `${plan.price} a year`, action: join(plan.name, plan.price),
}))

// One value for each plan, in the same order. `null` is not included.
const ROWS = [
  ['Price a year', ...PLANS.map((plan) => plan.price)],
  ['Eye tests', '1', '1', '2'],
  ['Eye scan (OCT or visual field)', null, '1, if required', '1 every year'],
  ['Frame', 'Yes', 'Yes', 'Yes'],
  ['Lenses', 'Single vision, white\u00a0AR', 'Progressive, photo\u00a0AR', 'Progressive, photo\u00a0BB'],
  ['Priority booking', null, 'Yes', 'Yes'],
  ['Chronic care support', null, null, 'Yes'],
  ['Frame replacement', null, null, 'Yes'],
]

const RECEPTION = photo('middle-right.jpeg_3f26a164_2K.jpg')

const JOIN = { label: 'Join VisionCare', href: JOIN_VISIONCARE }
const STEPS = [
  {
    tab: '01. Plan',
    label: 'Step 1 of 4',
    title: 'Choose your plan',
    text: 'Press the “Join” button under the plan you want. WhatsApp opens with your message already typed.',
    src: photo('img-7.jpg'),
    alt: 'An eye doctor examining a patient using an eye scanner',
    focus: '62% 40%',
    action: { label: 'See the Plans', href: '#plans' },
  },
  {
    tab: '02. Visit',
    label: 'Step 2 of 4',
    title: 'Come to our reception desk',
    text: 'We are open from 9am to 5pm. Please contact us before your visit to confirm the day.',
    src: `${RECEPTION}?tr=w-1600,q-80`,
    alt: 'A bright clinic reception room with a woman in a white coat',
    focus: '84% 50%',
    action: { label: 'Get Directions', href: DIRECTIONS },
  },
  {
    tab: '03. Pay',
    label: 'Step 3 of 4',
    title: 'Pay for the year',
    text: 'You pay once, by mobile money or cash.',
    src: photo('mtn.jpg'),
    backdrop: photo('mtn.jpg?tr=w-320,bl-30'), // The logo stays whole.
    alt: 'The MTN logo on a yellow background',
  },
  {
    tab: '04. Benefits',
    label: 'Step 4 of 4',
    title: 'Use your benefits',
    text: 'Your benefits start immediately when you join.',
    src: photo('img-2.jpg'),
    alt: 'A woman smiling as she tries on glasses beside a shelf of frames',
    focus: '58% 50%',
  },
]

const QUESTIONS = [
  {
    title: 'Which plan is right for me?',
    details: 'Choose Basic if you need glasses for one distance only. Choose Plus if you need to see near and far through one pair. Choose Premium if you also want two eye tests and a scan every year.',
  },
  {
    title: 'What is the difference between single vision and progressive lenses?',
    details: 'Single vision lenses help you see at one distance, such as near for reading or far for driving. Progressive lenses help you see near, far and in between through the same lens.',
  },
  {
    title: 'What does the eye scan show?',
    details: 'An OCT scan takes a detailed image of the back of your eye. A visual field test (VFT) measures how well you see to the sides. Plus covers one of these if you need it, and Premium covers a scan every year.',
  },
  {
    title: 'When does my membership start?',
    details: <>Your benefits start immediately when you join at our reception desk. We are at the Goil Fuel Station, Basket Junction, on Spintex Road in Accra. <Action className="" href={DIRECTIONS}>Get directions</Action>.</>,
  },
]


export default function VisionCareMembership() {
  return (
    <Page hero={HERO}>
      <PageSection id="plans" title="Membership plans and prices" text="You pay once a year at our reception desk, by mobile money or cash.">
        <FeatureTabs id="plan-tabs" title="Membership plans" tone="green" slides={PLANS} />
      </PageSection>

      <PageSection id="compare" title="Compare the three plans">
        <div className="visioncare-compare">
          <Comparison />
          <Draft>what white AR, photo AR and photo BB lenses are, in plain words, and what chronic care support covers.</Draft>
        </div>
      </PageSection>

      <PageSection id="join" title="How to join VisionCare">
        <FeatureTabs id="join-steps" title="How to join VisionCare" tone="green" slides={STEPS} action={JOIN} />
      </PageSection>

      <PageSection id="questions" layout="beside" title="Questions about membership" text="If your question is not listed, please contact us." action={{ label: 'Ask on WhatsApp', href: ASK_MEMBERSHIP }}>
        <div className="visioncare-answers">
          <Accordion items={QUESTIONS} />
          <Draft>whether a plan can be shared with family, and how it is renewed after a year.</Draft>
        </div>
      </PageSection>
    </Page>
  )
}

// The roles are written out because the rows are grids, and some browsers then stop
// announcing them as a table.
function Comparison() {
  return (
    <table className="visioncare-table" role="table" aria-label="What each VisionCare plan includes">
      <thead role="rowgroup">
        <tr role="row">
          <td className="visioncare-hidden" role="cell" />
          {PLANS.map(({ name }) => <th key={name} role="columnheader" scope="col">{name}</th>)}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {ROWS.map(([label, ...values]) => (
          <tr key={label} role="row">
            <th role="rowheader" scope="row">{label}</th>
            {values.map((value, i) => (
              <td key={PLANS[i].name} role="cell">
                {value ?? <><span aria-hidden="true">–</span><span className="visioncare-hidden">Not included</span></>}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
