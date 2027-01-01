// A headline word that emerges from the 3D eye, moving `from` its hidden side. A word that
// sits on a different line on upright screens can enter from another side there.
// The outer span is the mask and never moves, so the layout stays put.
export default function HeroWord({ from, upright = from, children }) {
  return (
    <span className={`hero-word wide-${from} upright-${upright}`}>
      <span>{children}</span>
    </span>
  )
}
