<script lang="ts">
	import { flushSync, tick } from 'svelte';
	import type { Artwork } from '#lib/artworks.ts';
	import ArtworkImage from './ArtworkImage.svelte';
	import ArtworkInfo from './ArtworkInfo.svelte';

	let { artworks }: { artworks: Artwork[] } = $props();

	let dialog: HTMLDialogElement;
	/** The artwork in the dialog. Unset until the first click, so nothing large downloads early. */
	let selected = $state<Artwork>();
	let open = $state(false);
	let busy = $state(false);

	/**
	 * Elements with the same `view-transition-name` before and after a view transition morph into
	 * each other. Names have to be unique among visible elements, so only the selected artwork gets
	 * them, only while animating, and only in whichever view is showing.
	 */
	function transitionName(artwork: Artwork, part: string, inDialog: boolean) {
		const active = busy && selected?.id === artwork.id && open === inDialog;
		return active ? `${artwork.id}-${part}` : 'none';
	}

	/** Runs `update`, animating between the page before and after it where that's supported. */
	async function animate(update: () => void) {
		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion || !document.startViewTransition) update();
		else await document.startViewTransition(update).finished;
	}

	/** Waits for the dialog's images so we don't animate into blank boxes, but not forever. */
	function imagesReady() {
		const images = [...dialog.querySelectorAll('img')];
		return Promise.race([
			Promise.allSettled(images.map((image) => image.decode())),
			new Promise((resolve) => setTimeout(resolve, 1500))
		]);
	}

	async function enlarge(artwork: Artwork, imageIndex: number) {
		if (busy) return;
		busy = true;
		selected = artwork;
		try {
			await tick();
			await imagesReady();
			await animate(() => {
				flushSync(() => (open = true));
				dialog.showModal();
				// Start at the image that was clicked.
				dialog.scrollTop = 0;
				if (imageIndex > 0) {
					dialog.querySelectorAll('img')[imageIndex].scrollIntoView({ block: 'center' });
				}
			});
		} finally {
			busy = false;
		}
	}

	async function close() {
		if (busy) return;
		busy = true;
		try {
			await tick();
			await animate(() => {
				flushSync(() => (open = false));
				dialog.close();
			});
		} finally {
			busy = false;
		}
	}
</script>

<main id="artwork">
	{#each artworks as artwork (artwork.id)}
		<article>
			<div
				class={[
					busy ? 'cursor-progress' : 'cursor-zoom-in',
					artwork.images.length > 1 && 'side-by-side'
				]}
			>
				{#each artwork.images as image, i (i)}
					<ArtworkImage
						{...image}
						action="Enlarge"
						onclick={() => enlarge(artwork, i)}
						transitionName={transitionName(artwork, `image-${i}`, false)}
					/>
				{/each}
			</div>
			<ArtworkInfo {artwork} />
		</article>
	{/each}
</main>

<dialog
	bind:this={dialog}
	aria-label={selected?.title}
	class="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-background text-inherit"
	oncancel={(event) => {
		// Close it ourselves, so that Esc animates too.
		event.preventDefault();
		close();
	}}
	onclose={() => (open = false)}
>
	{#if selected}
		{@const artwork = selected}
		<button
			type="button"
			aria-label="Close"
			class="fixed top-3 right-3 z-10 cursor-pointer rounded-full bg-background/70 p-3 text-neutral-400 transition-colors hover:text-neutral-100"
			onclick={close}
		>
			<svg
				viewBox="0 0 24 24"
				class="size-6"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M6 6l12 12M18 6L6 18" />
			</svg>
		</button>

		<!-- Images on the left and text on the right, or stacked on small screens. -->
		<div
			class="grid min-h-full gap-8 px-6 py-[5svh] lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12 lg:px-12"
		>
			<div class="flex cursor-zoom-out flex-col justify-center gap-6">
				{#each artwork.images as image, i (artwork.id + i)}
					<ArtworkImage
						src={image.src}
						alt={image.alt}
						maxHeight="90svh"
						sizes="min(100vw, 90svh * {image.src.img.w / image.src.img.h})"
						loading="eager"
						action="Close"
						onclick={close}
						transitionName={transitionName(artwork, `image-${i}`, true)}
					/>
				{/each}
			</div>
			<!-- Stays in view while the images scroll. -->
			<div class="self-start lg:sticky lg:top-[5svh] lg:grid lg:min-h-[90svh] lg:items-center">
				<ArtworkInfo
					{artwork}
					detailed
					descriptionTransitionName={transitionName(artwork, 'description', true)}
				/>
			</div>
		</div>
	{/if}
</dialog>

<style>
	main {
		display: flex;
		flex-direction: column;
		gap: 10rem;
		width: 100%;
		max-width: 64rem;
		margin-inline: auto;
		padding: 6rem 1.5rem 10rem;
	}

	article {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	/* Stacked on phones, in a row on anything bigger. */
	.side-by-side {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
	}

	@media (min-width: 40rem) {
		.side-by-side {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			align-items: center;
		}
	}
</style>
