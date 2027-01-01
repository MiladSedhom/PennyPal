<script lang="ts">
	import { page } from '$app/state'
	import { goto } from '$app/navigation'
	import { resolve } from '$app/paths'
	import { toggleMode } from 'mode-watcher'
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down'
	import LogOutIcon from '@lucide/svelte/icons/log-out'
	import MoonIcon from '@lucide/svelte/icons/moon'
	import SunIcon from '@lucide/svelte/icons/sun'
	import UserIcon from '@lucide/svelte/icons/user'
	import { getSessionUser, logout } from '#lib/remote/auth.remote.js'
	import { Button } from '#lib/components/ui/button/index.js'
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js'

	const NAV = [
		{ label: 'Dashboard', path: '/' },
		{ label: 'Payments', path: '/payments-new' },
		{ label: 'Recurring', path: '/recurring' },
		{ label: 'Balances', path: '/balances' },
		{ label: 'Tags', path: '/tags' }
	] as const

	const user = $derived(await getSessionUser())
	let logoutForm = $state<HTMLFormElement>()
</script>

{#if user}
	<header class="border-b border-border bg-background">
		<div class="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-1 px-4 py-2.5 md:px-8">
			<a href={resolve('/')} class="text-[22px] font-semibold tracking-[-0.02em] text-foreground no-underline">
				Penny<span class="text-primary">Pal</span>
			</a>
			<nav
				aria-label="Main"
				class="order-last flex w-full gap-1 overflow-x-auto [scrollbar-width:none] md:order-none md:w-auto md:flex-1 md:justify-center"
			>
				{#each NAV as { label, path } (path)}
					<a
						href={resolve(path)}
						aria-current={page.url.pathname === path ? 'page' : undefined}
						class="px-3.5 py-3 text-sm text-foreground no-underline -outline-offset-2 hover:text-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary aria-[current=page]:shadow-[inset_0_-2px_0_var(--primary)]"
					>
						{label}
					</a>
				{/each}
			</nav>
			<div class="ml-auto flex items-center gap-2 md:ml-0">
				<Button variant="ghost" onclick={toggleMode} class="relative size-11 rounded-full" aria-label="Switch theme">
					<SunIcon class="size-4.5 scale-in dark:scale-out-reverse" />
					<MoonIcon class="absolute size-4.5 scale-out dark:scale-in" />
				</Button>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="outline"
								class="h-11 gap-1.5 rounded-full border-border pr-2.5 pl-1 shadow-none has-[>svg]:pr-2.5 has-[>svg]:pl-1"
								aria-label="Account menu, includes log out"
							>
								<span class="flex size-8.5 items-center justify-center rounded-full bg-muted font-semibold uppercase">
									{user.username[0]}
								</span>
								<ChevronDownIcon class="size-3.5" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end">
						<DropdownMenu.Item onSelect={() => goto(resolve('/account'))}><UserIcon /> Account</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={() => logoutForm?.requestSubmit()}><LogOutIcon /> Log out</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
				<form {...logout} bind:this={logoutForm} hidden></form>
			</div>
		</div>
	</header>
{/if}
