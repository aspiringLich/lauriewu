import type { Picture } from 'vite-imagetools';

// `?w=…` lists the widths to generate; each visitor downloads the smallest one that looks sharp.
import selfPortrait from '#lib/images/1Self Portrait Tmain.png?w=600;1200;1800;2400&enhanced';
import light1 from '#lib/images/Laurie_Wu_Tree_1.png?w=400;800;1200;1800&enhanced';
import light2 from '#lib/images/Laurie_Wu_Tree_2.png?w=400;800;1200;1800&enhanced';
import light3 from '#lib/images/Laurie_Wu_Tree_3.png?w=400;800;1200;1800&enhanced';

export interface ArtworkImageData {
	src: Picture;
	alt: string;
	/** See `ArtworkImage`. Only used on the page, not in the enlarged view. */
	padLeft?: number;
	padRight?: number;
}

export interface Artwork {
	/** Unique, and a valid CSS identifier: it's used to build `view-transition-name`s. */
	id: string;
	title: string;
	/** e.g. "Acrylic on canvas" */
	medium: string;
	/** e.g. `36" x 24"` */
	size: string;
	/** Not displayed (yet). */
	year?: number;
	/** Artist statement, shown in the enlarged view. */
	description?: string;
	/** Shown side by side on the page, and stacked in the enlarged view. */
	images: ArtworkImageData[];
}

export const artworks: Artwork[] = [
	{
		id: 'self-portrait',
		title: 'Self Portrait',
		medium: 'Acrylic, yarn, screws, cardboard on canvas',
		size: '36" x 24"',
		year: 2024,
		// description:
		// 	'When I tried to take a reference photo of myself for a self-portrait, I accidentally stepped on a nail, which went through my shoe. Although it was painful, this mishap inspired me. Above the canvas, I installed nails that are entangled with yarn. Stepping on a nail represents one of the many challenges that I will experience in my life, and this self-portrait reminds me of the importance of bravery in the face of challenges.',
		images: [
			{
				src: selfPortrait,
				alt: 'Self portrait of the artist wincing while pulling yarn tangled around a nail, with wasps on a cardboard panel beside the canvas',
				// The canvas is the right part of the image, so pad the right to keep it centered.
				padRight: 0.3
			}
		]
	},
	{
		id: 'light',
		title: 'Light',
		medium: 'Tissue paper, pen, gouache, oil, tree bark, paper',
		size: '23" x 18"',
		year: 2024,
		// description:
		// 	'Because I had usually worked with thicker textures, for this piece, I explored layers with transparency by experimenting with paper, paper thinned down in oil, and tissue paper. Then, I enhanced the effect with lighting. The pen drawings on the back of the page connect with the drawings in the front under the light. For each piece, I chose color schemes of only one warm and one cold color to supplement the hue of the light that revealed the transparency.',
		images: [
			{ src: light1, alt: 'Backlit tissue paper piece in yellow and blue' },
			{ src: light2, alt: 'Backlit tissue paper piece in red and blue' },
			{ src: light3, alt: 'Backlit tissue paper piece in magenta and green' }
		]
	}
];
