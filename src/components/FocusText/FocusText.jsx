import './FocusText.css'

// Text whose words can go from blurred to sharp: set `--focus` on each .focus-word,
// from 0 to 1. Every word carries a blurred copy that fades out as the sharp one fades
// in, so only opacity and transform change.
export default function FocusText({ children }) {
  return (
    <span className="focus-text">
      {children.split(' ').flatMap((word, i) => [
        i > 0 && ' ',
        <span className="focus-word" data-word={word} key={i}><span>{word}</span></span>,
      ])}
    </span>
  )
}
