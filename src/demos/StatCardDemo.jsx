import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import StatCard from '../components/StatCard/StatCard.jsx'
import '../index.css'
import './StatCardDemo.css'

function StatCardDemo() {
  return (
    <main className="stat-card-demo" data-nav="pale">
      <header>
        <h1>Stat card</h1>
        <p>Hover over a card or focus it with Tab to see the moving background. On tablet and phone, the cards become simple, stacked facts.</p>
      </header>
      <div className="stat-card-group">
        <StatCard value="600" suffix="GHS">
          <p>Your Basic VisionCare plan includes one eye exam, a frame and single vision lenses, paid yearly.</p>
        </StatCard>
        <StatCard value="0 to 16">
          <p>Bring your child to Eyes on Kiddie Eyecare, our special August program. Children are also seen all year.</p>
        </StatCard>
        <StatCard value="OCT">
          <p>Have an advanced eye scan at the clinic. OCT scans and visual field tests are available.</p>
        </StatCard>
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><StatCardDemo /></StrictMode>)
