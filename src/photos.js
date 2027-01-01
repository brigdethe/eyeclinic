// The client's own photo folder.
export const photo = (name) => `https://ik.imagekit.io/fqsfbn5ad/kountry_eyecare/${name}`

// The user's olive green glasses, cut out, in the menu and on the Eyewear page.
export const GLASSES = photo('olive-green-glasses-front-transparent.webp?tr=w-1100')
export const GLASSES_LARGE = photo('olive-green-glasses-front-transparent.webp?tr=w-1900')

// Free stock photos from Pexels, by their number, at a width in pixels. Free for business use
// with no credit needed: https://www.pexels.com/license/
export const pexels = (id, width) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`
