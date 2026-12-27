<script lang="ts">
	import { changePassword, changeUsername } from '#lib/remote/auth.remote.js'
	import { Button } from '#lib/components/ui/button/index.js'

	let { username, hasPassword }: { username: string; hasPassword: boolean } = $props()

	const usernameIssue = $derived(changeUsername.fields.allIssues()?.at(0))
	const passwordIssue = $derived(changePassword.fields.allIssues()?.at(0))
</script>

<div class="max-w-[560px] overflow-hidden rounded-card border bg-card">
	<div class="border-b border-border px-4 pt-5 pb-4 md:px-6">
		<span class="font-display text-[19px] font-semibold tracking-[-0.02em]">Username and password</span>
		<span class="caption mt-1 block">
			{hasPassword
				? 'What you use to sign in without a connected account.'
				: 'Set a password to also sign in without a connected account.'}
		</span>
	</div>

	<form
		{...changeUsername.enhance(async ({ submit }) => void (await submit()))}
		class="flex flex-col gap-3 border-b border-border px-4 py-5 md:px-6"
	>
		<label class="flex flex-col gap-1.5">
			<span class="caption">Username</span>
			<input
				{...changeUsername.fields.username.as('text', username)}
				autocomplete="username"
				autocapitalize="none"
				spellcheck="false"
				class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-[13.5px] text-foreground"
			/>
		</label>
		<div class="flex items-center justify-between gap-3">
			<span role="status" class={['text-[12.5px]', usernameIssue ? 'text-destructive' : 'text-muted-foreground']}>
				{usernameIssue?.message ?? (changeUsername.result?.saved ? 'Username changed.' : '')}
			</span>
			<Button type="submit" disabled={changeUsername.pending > 0} class="shrink-0 rounded-full">Change username</Button>
		</div>
	</form>

	<form
		{...changePassword.enhance(async ({ element, submit }) => {
			if (await submit()) element.reset()
		})}
		class="flex flex-col gap-3 px-4 py-5 md:px-6"
	>
		<input type="text" value={username} autocomplete="username" readonly hidden />
		{#if hasPassword}
			<label class="flex flex-col gap-1.5">
				<span class="caption">Current password</span>
				<input
					{...changePassword.fields._currentPassword.as('password')}
					autocomplete="current-password"
					class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-[13.5px] text-foreground"
				/>
			</label>
		{/if}
		<div class="grid gap-3 md:grid-cols-2">
			<label class="flex flex-col gap-1.5">
				<span class="caption">New password</span>
				<input
					{...changePassword.fields._newPassword.as('password')}
					autocomplete="new-password"
					class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-[13.5px] text-foreground"
				/>
			</label>
			<label class="flex flex-col gap-1.5">
				<span class="caption">New password again</span>
				<input
					{...changePassword.fields._repeatedPassword.as('password')}
					autocomplete="new-password"
					class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-[13.5px] text-foreground"
				/>
			</label>
		</div>
		<div class="flex items-center justify-between gap-3">
			<span role="status" class={['text-[12.5px]', passwordIssue ? 'text-destructive' : 'text-muted-foreground']}>
				{passwordIssue?.message ??
					(changePassword.result?.saved ? 'Password saved. Your other devices were signed out.' : '')}
			</span>
			<Button type="submit" disabled={changePassword.pending > 0} class="shrink-0 rounded-full">
				{hasPassword ? 'Change password' : 'Set password'}
			</Button>
		</div>
	</form>
</div>
