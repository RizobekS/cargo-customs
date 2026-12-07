const dimensions = {
  'logo-header': [247, 36],
  'logo-footer': [247, 36],
  'hero-flow': [1058, 1166],
  'transport-truck': [226, 120],
  'transport-train': [226, 120],
  'transport-plane': [226, 120],
  'transport-ship': [226, 120],
  'category-food': [54, 54],
  'category-industry': [54, 54],
  'category-automotive': [54, 54],
  'category-materials': [54, 54],
  'benefit-speed': [86, 91],
  'benefit-protection': [55, 91],
  'benefit-declarant': [65, 91],
  'benefit-fees': [65, 91],
  'geography-world-map': [1440, 816],
  'geography-rings-and-routes': [784, 646],
  'contacts-map-streets': [1440, 816],
  'contacts-map-pin': [104, 105],
  'footer-dots': [1440, 755],
  'footer-wordmark': [1184, 96],
  'modal-success-icon': [88, 88]
} as const;

type AssetName = keyof typeof dimensions;

export function FigmaAsset({name, className, alt = '', eager = false}: {
  name: AssetName;
  className?: string;
  alt?: string;
  eager?: boolean;
}) {
  const [width, height] = dimensions[name];
  return (
    // SVGs are served verbatim and sized by their original viewBox.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={`/figma/${name}.svg`}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
    />
  );
}
