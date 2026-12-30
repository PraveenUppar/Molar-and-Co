type Props = {
  /** File name in public/images, without the extension */
  name: string
  alt: string
  sizes?: string
  className?: string
  /** Load at once instead of on scroll */
  eager?: boolean
  /** Which part to keep when the photo is cropped, for example "62%" from the left */
  focus?: string
}

export default function Photo({ name, alt, sizes = '100vw', className, eager, focus }: Props) {
  return (
    <img src={`/images/${name}.webp`} srcSet={`/images/${name}-900.webp 900w, /images/${name}.webp 1920w`} sizes={sizes} alt={alt}
      loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} style={focus ? { objectPosition: `${focus} 50%` } : undefined} />
  )
}
