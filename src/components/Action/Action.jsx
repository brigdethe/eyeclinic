import Button from '../Button/Button.jsx'

// A link that opens other websites, WhatsApp included, in a new tab, and the site's own pages,
// calls and emails where the visitor is.
export default function Action({ href, className = 'button button-large', children, ...rest }) {
  const away = href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {}
  const Component = className.split(/\s+/).includes('button') ? Button : 'a'
  return <Component className={className} href={href} {...away} {...rest}>{children}</Component>
}

