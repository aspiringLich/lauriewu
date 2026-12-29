<script lang="ts">
	import { artworks } from '#lib/artworks.ts';
	import Hero from '#lib/components/Hero.svelte';
	import Gallery from '#lib/components/Gallery.svelte';
</script>

<svelte:head>
	<title>Laurie Wu</title>
</svelte:head>

<Hero />
<Gallery {artworks} />
