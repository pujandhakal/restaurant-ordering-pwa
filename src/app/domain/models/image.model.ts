/** An image with the intrinsic dimensions required by NgOptimizedImage (avoids layout shift). */
export interface ImageAsset {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}
