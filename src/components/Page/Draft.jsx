// A note where something from the clinic is still missing. The built site leaves it out.
export default function Draft({ children }) {
  return import.meta.env.DEV ? <p className="page-draft">To come from the clinic: {children}</p> : null
}
