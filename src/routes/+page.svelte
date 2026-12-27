<script lang="ts">
	import { onMount } from 'svelte'
	import { getLoggedInUser } from '#lib/remote/auth.remote.js'
	import Dashboard from './dashboard/dashboard.svelte'

	await getLoggedInUser()

	// Which month it is depends on the viewer's timezone, which the server doesn't know.
	let mounted = $state(false)
	onMount(() => (mounted = true))
</script>

<svelte:head>
	<title>Dashboard · PennyPal</title>
</svelte:head>

{#if mounted}
	<Dashboard />
{/if}
