<script lang="ts">
	import type { Artwork } from '#lib/artworks.ts';

	interface Props {
		artwork: Artwork;
		/**
		 * The enlarged view: left-aligns when it's beside the images, and always has the description.
		 * On the page, the description only shows on phones, where images can't be enlarged.
		 */
		detailed?: boolean;
		/** `view-transition-name` for the description. The rest just fades with the page. */
		descriptionTransitionName?: string;
	}

	let { artwork, detailed = false, descriptionTransitionName = 'none' }: Props = $props();
</script>

<div
	class={[
		'flex flex-col items-center gap-1 text-center',
		detailed && 'lg:items-start lg:text-left'
	]}
>
	<h2 class="font-display text-5xl font-normal tracking-wide text-neutral-100 sm:text-6xl">
		{artwork.title}
	</h2>
	<p class="m-0 font-slab text-neutral-400">
		{artwork.medium}
	</p>
	<p class="m-0 font-slab text-sm text-neutral-500">
		{artwork.size}
	</p>
	{#if artwork.description}
		<p
			class={[
				'vt-text mt-6 mb-0 max-w-prose text-left font-slab text-neutral-300',
				!detailed && 'sm:hidden'
			]}
			style:view-transition-name={descriptionTransitionName}
		>
			{artwork.description}
		</p>
	{/if}
</div>
