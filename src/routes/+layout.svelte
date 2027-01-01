<script lang="ts">
	import './layout.css'
	import { page } from '$app/state'
	import favicon from '#lib/assets/favicon.svg'
	import { ModeWatcher } from 'mode-watcher'
	import { ConfirmDialog } from '#lib/components/pp/confirm-dialog/index.js'
	import Header from '#lib/components/header.svelte'
	import RedesignHeader from './payments-new/header.svelte'

	let { children } = $props()

	const isRedesign = $derived(page.route.id === '/payments-new')

	let pointerPosition = $state({ x: -9999, y: -9999 })
</script>

<svelte:window onpointermove={(event) => (pointerPosition = { x: event.clientX, y: event.clientY })} />

<svelte:head>
	<title>PennyPal</title>
	<meta name="description" content="Track your payments, recurring bills, and where your money goes by tag." />
	<meta name="application-name" content="PennyPal" />
	<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
	<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#171717" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="PennyPal" />
	<meta property="og:title" content="PennyPal" />
	<meta property="og:description" content="Track your payments, recurring bills, and where your money goes by tag." />
	<link rel="icon" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap"
		rel="stylesheet"
	/>
</svelte:head>
<ModeWatcher />

<div class="relative isolate flex min-h-screen w-full flex-col bg-background text-foreground">
	{#if isRedesign}
		<RedesignHeader />
	{:else}
		<div
			aria-hidden="true"
			class="grid-backdrop pointer-events-none fixed inset-0 -z-10"
			style:--pointer-x="{pointerPosition.x}px"
			style:--pointer-y="{pointerPosition.y}px"
		></div>
		<Header />
	{/if}

	<main class="flex-1 overflow-auto w-full max-w-[1440px] mx-auto">
		{@render children()}
	</main>
</div>

<ConfirmDialog />
