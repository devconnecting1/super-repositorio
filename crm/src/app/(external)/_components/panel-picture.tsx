import { getImageProps, type StaticImageData } from "next/image";

// The card is as wide as the page column: 48rem minus its padding from `md` up.
const SIZES = "(width >= 48rem) 704px, 100vw";
// Phones don't show the picture, so they get this empty one instead of downloading it.
const EMPTY_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

type PanelPictureProps = {
  readonly className: string;
  readonly image: StaticImageData;
  readonly eager?: boolean;
};

/** A picture of the panel for wide screens only, served in the size the screen needs. */
export function PanelPicture({ className, image, eager = false }: PanelPictureProps) {
  const { props } = getImageProps({
    alt: "",
    fetchPriority: eager ? "high" : "auto",
    loading: eager ? "eager" : "lazy",
    sizes: SIZES,
    src: image,
  });

  return (
    <picture className={className}>
      <source media="(width >= 40rem)" sizes={SIZES} srcSet={props.srcSet} />
      <img {...props} alt="" className="h-auto w-full" sizes={undefined} src={EMPTY_IMAGE} srcSet={undefined} />
    </picture>
  );
}
