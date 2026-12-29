<script lang="ts">
	import { flushSync, tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import type { Artwork } from '#lib/artworks.ts';
	import ArtworkImage from './ArtworkImage.svelte';
	import ArtworkInfo from './ArtworkInfo.svelte';

	let { artworks }: { artworks: Artwork[] } = $props();

	/** Images already fill the screen on phones. Matches Tailwind's `sm`, used in ArtworkInfo. */
	const canEnlarge = new MediaQuery('min-width: 40rem', true);

	let dialog: HTMLDialogElement;
	/** Scrolls the images on wide screens. On narrower ones, the whole dialog scrolls instead. */
	let imagePane = $state<HTMLElement>();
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

	/** Where each image taking part in the transition is right now, by `view-transition-name`. */
	function imageRects() {
		const rects = new Map<string, DOMRect>();
		for (const element of document.querySelectorAll('.vt-art')) {
			const name = getComputedStyle(element).viewTransitionName;
			if (name !== 'none') rects.set(name, element.getBoundingClientRect());
		}
		return rects;
	}

	/** Runs `update`, animating between the page before and after it where that's supported. */
	async function animate(update: () => void) {
		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion || !document.startViewTransition) return update();

		const before = imageRects();
		let after = before;
		const transition = document.startViewTransition(() => {
			update();
			after = imageRects();
		});

		// By default the browser animates each image's width and height, which redoes layout every
		// frame and looks jittery. Scaling with a transform instead is smooth.
		transition.ready
			.then(() => {
				for (const [name, to] of after) {
					const from = before.get(name);
					if (!from) continue;
					const x = from.left - to.left;
					const y = from.top - to.top;
					const scale = from.width / to.width;
					document.documentElement.animate(
						{
							transform: [`translate(${x}px, ${y}px) scale(${scale})`, 'translate(0, 0) scale(1)']
						},
						{
							pseudoElement:
                            `::view-transition-image-pair(${name})`,
                            duration: 400,
							easing: 'cubic-bezier(0.85, 0, 0.15, 1)',
							fill: 'both'
						}
					);
				}
			})
			.catch(() => {}); // The browser skipped the animation, e.g. because the tab is hidden.

		await transition.finished;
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
				const image = dialog.querySelectorAll('img')[imageIndex];
				image.closest('button')?.focus({ preventScroll: true });
				dialog.scrollTop = 0;
				if (imagePane) imagePane.scrollTop = 0;
				if (imageIndex > 0) image.scrollIntoView({ block: 'center' });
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

	/** The text floats above the image pane on wide screens, so pass scrolling on to the images. */
	function scrollImages(event: WheelEvent & { currentTarget: HTMLElement }) {
		const info = event.currentTarget;
		// On very short screens, the text might need to scroll itself.
		if (info.scrollHeight > info.clientHeight) return;
		imagePane?.scrollBy({ top: event.deltaY });
	}

	/** Clicking anywhere closes the dialog, except on the text or when selecting it. */
	function closeOnClick(event: MouseEvent) {
		if (event.target instanceof Element && event.target.closest('[data-artwork-info]')) return;
		if (getSelection()?.toString()) return;
		close();
	}
</script>

<main id="artwork">
	{#each artworks as artwork (artwork.id)}
		<article>
			<div
				class={[
					canEnlarge.current && (busy ? 'cursor-progress' : 'cursor-zoom-in'),
					artwork.images.length > 1 && 'side-by-side'
				]}
			>
				{#each artwork.images as image, i (i)}
					<ArtworkImage
						{...image}
						action="Enlarge"
						onclick={canEnlarge.current ? () => enlarge(artwork, i) : undefined}
						transitionName={transitionName(artwork, `image-${i}`, false)}
					/>
				{/each}
			</div>
			<ArtworkInfo {artwork} />
		</article>
	{/each}
</main>

<!-- Keyboards and screen readers can close it with Esc or the image buttons. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialog}
	aria-label={selected?.title}
	class="m-0 h-dvh max-h-none w-screen max-w-none cursor-zoom-out overflow-y-auto overscroll-contain bg-background text-inherit lg:overflow-hidden"
	onclick={closeOnClick}
	oncancel={(event) => {
		// Close it ourselves, so that Esc animates too.
		event.preventDefault();
		close();
	}}
	onclose={() => (open = false)}
>
	{#if selected}
		<!--
			Images on the left and text on the right, or stacked on small screens. Side by side, both
			share one grid cell: the images scroll across the full width, with the text floating on top.
			The text has to be outside the scrolling element, or it moves when overscrolling bounces.
		-->
		<div class="grid min-h-full gap-8 px-6 py-[5svh] lg:h-full lg:grid-rows-[minmax(0,1fr)] lg:p-0">
			<div
				bind:this={imagePane}
				class="lg:col-start-1 lg:row-start-1 lg:overflow-y-auto lg:overscroll-contain"
			>
				<div class="flex min-h-full flex-col justify-center gap-6 lg:py-[5svh] lg:pr-120 lg:pl-12">
					{#each selected.images as image, i (selected.id + i)}
						<ArtworkImage
							src={image.src}
							alt={image.alt}
							maxHeight="90svh"
							sizes="min(100vw, 90svh * {image.src.img.w / image.src.img.h})"
							loading="eager"
							action="Close"
							onclick={close}
							transitionName={transitionName(selected, `image-${i}`, true)}
						/>
					{/each}
				</div>
			</div>
			<div
				class="lg:pointer-events-none lg:col-start-1 lg:row-start-1 lg:mr-12 lg:w-96 lg:self-center lg:justify-self-end"
			>
				<div
					class="cursor-auto lg:pointer-events-auto lg:max-h-[90svh] lg:overflow-y-auto"
					data-artwork-info
					onwheel={scrollImages}
				>
					<ArtworkInfo
						artwork={selected}
						detailed
						descriptionTransitionName={transitionName(selected, 'description', true)}
					/>
				</div>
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
