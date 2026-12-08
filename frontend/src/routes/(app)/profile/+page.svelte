<script>
	import { goto } from '$app/navigation';
	import { authState } from '#lib/stores/auth.svelte.js';
	import {
		asApiError,
		updateProfileInformation,
		updatePassword,
		fetchCurrentUser,
		enableTwoFactor,
		confirmTwoFactor,
		disableTwoFactor,
		viewRecoveryCodes,
		regenerateRecoveryCodes,
		deleteAccount,
		uploadAvatar,
		removeAvatar
	} from '#lib/api.js';
	import { downscaleToSquareJpeg } from '#lib/avatar.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import PasswordConfirmModal from '#lib/components/PasswordConfirmModal.svelte';
	import ThemePicker from '#lib/components/ThemePicker.svelte';

	let name = $state(authState.user?.name ?? '');
	let handle = $state(authState.user?.handle ?? '');
	let email = $state(authState.user?.email ?? '');
	let infoCurrentPassword = $state('');
	let infoErrors = $state(/** @type {Record<string, string[]>} */ ({}));
	let infoMessage = $state('');
	let infoSubmitting = $state(false);
	// The API requires current_password only when the email changes; compare
	// against authState (refreshed on save) so the field disappears again
	// after a successful update.
	let emailChanged = $derived(email !== (authState.user?.email ?? ''));

	// Avatar: one gesture — pick a photo, and downscale + upload + attach
	// all happen invisibly (see #lib/avatar.js).
	let avatarInput = $state(/** @type {HTMLInputElement | undefined} */ (undefined));
	let avatarBusy = $state(false);
	let avatarError = $state('');

	/** @param {Event} e */
	async function handleAvatarPicked(e) {
		const input = /** @type {HTMLInputElement} */ (e.currentTarget);
		const file = input.files?.[0];
		input.value = ''; // re-picking the same file still fires change
		if (!file) return;
		avatarError = '';
		avatarBusy = true;
		try {
			await uploadAvatar(await downscaleToSquareJpeg(file));
		} catch (err) {
			const e = asApiError(err);
			avatarError = e.message;
		} finally {
			avatarBusy = false;
		}
	}

	async function handleRemoveAvatar() {
		avatarError = '';
		avatarBusy = true;
		try {
			await removeAvatar();
		} catch (err) {
			const e = asApiError(err);
			avatarError = e.message;
		} finally {
			avatarBusy = false;
		}
	}

	let currentPassword = $state('');
	let newPassword = $state('');
	let newPasswordConfirmation = $state('');
	let passwordErrors = $state(/** @type {Record<string, string[]>} */ ({}));
	let passwordMessage = $state('');
	let passwordSubmitting = $state(false);

	let twoFactorEnabled = $derived(!!authState.user?.two_factor_confirmed_at);
	let twoFactorPassword = $state('');
	let qrSvg = $state('');
	let setupSecret = $state('');
	let confirming = $state(false);
	let confirmCode = $state('');
	let recoveryCodes = $state(/** @type {string[]} */ ([]));
	let showRecoveryCodes = $state(false);
	let twoFactorError = $state('');
	let twoFactorBusy = $state(false);

	/** @param {SubmitEvent} e */
	async function handleInfoSubmit(e) {
		e.preventDefault();
		infoErrors = {};
		infoMessage = '';
		infoSubmitting = true;
		try {
			await updateProfileInformation(name, handle, email, infoCurrentPassword);
			infoMessage = 'Profile updated.';
			infoCurrentPassword = '';
		} catch (err) {
			const e = asApiError(err);
			infoErrors = e.errors;
			if (!Object.keys(infoErrors).length) infoMessage = e.message;
		} finally {
			infoSubmitting = false;
		}
	}

	/** @param {SubmitEvent} e */
	async function handlePasswordSubmit(e) {
		e.preventDefault();
		passwordErrors = {};
		passwordMessage = '';
		passwordSubmitting = true;
		try {
			await updatePassword(currentPassword, newPassword, newPasswordConfirmation);
			passwordMessage = 'Password updated.';
			currentPassword = '';
			newPassword = '';
			newPasswordConfirmation = '';
		} catch (err) {
			const e = asApiError(err);
			passwordErrors = e.errors;
			if (!Object.keys(passwordErrors).length) passwordMessage = e.message;
		} finally {
			passwordSubmitting = false;
		}
	}

	/** @param {SubmitEvent} e */
	async function handleEnable(e) {
		e.preventDefault();
		twoFactorError = '';
		twoFactorBusy = true;
		try {
			const data = await enableTwoFactor(twoFactorPassword);
			qrSvg = data.svg;
			setupSecret = data.secret;
			confirming = true;
			twoFactorPassword = '';
		} catch (err) {
			const e = asApiError(err);
			twoFactorError = e.message;
		} finally {
			twoFactorBusy = false;
		}
	}

	/** @param {SubmitEvent} e */
	async function handleCancelSetup(e) {
		e.preventDefault();
		twoFactorError = '';
		twoFactorBusy = true;
		try {
			await disableTwoFactor(twoFactorPassword);
			qrSvg = '';
			setupSecret = '';
			confirming = false;
			twoFactorPassword = '';
		} catch (err) {
			const e = asApiError(err);
			twoFactorError = e.message;
		} finally {
			twoFactorBusy = false;
		}
	}

	/** @param {SubmitEvent} e */
	async function handleConfirm(e) {
		e.preventDefault();
		twoFactorError = '';
		twoFactorBusy = true;
		try {
			const data = await confirmTwoFactor(confirmCode);
			recoveryCodes = data.recovery_codes;
			showRecoveryCodes = true;
			confirming = false;
			confirmCode = '';
			qrSvg = '';
			setupSecret = '';
			await fetchCurrentUser(); // refresh authState.user so twoFactorEnabled flips
		} catch (err) {
			const e = asApiError(err);
			twoFactorError = e.message;
		} finally {
			twoFactorBusy = false;
		}
	}

	// Shared by an onclick and (potentially) onsubmit, so the param is the
	// common Event base — preventDefault is all it needs.
	/** @param {Event} e */
	async function handleDisable(e) {
		e.preventDefault();
		twoFactorError = '';
		twoFactorBusy = true;
		try {
			await disableTwoFactor(twoFactorPassword);
			qrSvg = '';
			setupSecret = '';
			confirming = false;
			showRecoveryCodes = false;
			twoFactorPassword = '';
			await fetchCurrentUser();
		} catch (err) {
			const e = asApiError(err);
			twoFactorError = e.message;
		} finally {
			twoFactorBusy = false;
		}
	}

	/** @param {Event} e */
	async function handleShowRecoveryCodes(e) {
		e.preventDefault();
		twoFactorError = '';
		twoFactorBusy = true;
		try {
			recoveryCodes = await viewRecoveryCodes(twoFactorPassword);
			showRecoveryCodes = true;
			twoFactorPassword = '';
		} catch (err) {
			const e = asApiError(err);
			twoFactorError = e.message;
		} finally {
			twoFactorBusy = false;
		}
	}

	/** @param {Event} e */
	async function handleRegenerateRecoveryCodes(e) {
		e.preventDefault();
		twoFactorError = '';
		twoFactorBusy = true;
		try {
			recoveryCodes = await regenerateRecoveryCodes(twoFactorPassword);
			showRecoveryCodes = true;
			twoFactorPassword = '';
		} catch (err) {
			const e = asApiError(err);
			twoFactorError = e.message;
		} finally {
			twoFactorBusy = false;
		}
	}

	/** @param {string} password */
	async function handleDeleteAccount(password) {
		await deleteAccount(password);
		goto('/');
	}
</script>

<svelte:head>
	<title>Account settings · neuron.red</title>
</svelte:head>

<div class="mx-auto max-w-4xl px-4 pt-10 pb-20 sm:px-6">
	<header class="mb-4">
		<a href="/" class="text-sm font-medium text-link hover:text-link-hover hover:underline">
			&larr; Back
		</a>
		<h1 class="mt-3 font-brand text-2xl font-semibold tracking-[-0.02em] text-balance text-ink-100">
			Account settings
		</h1>
		<p class="mt-1 text-sm text-ink-400">
			Manage your profile, appearance, password, and security.
		</p>
	</header>

	<!-- Profile information -->
	<section class="grid gap-6 border-t border-ink-800 py-10 md:grid-cols-[240px_1fr] md:gap-10">
		<div>
			<h2 class="font-semibold text-ink-100">Profile</h2>
			<p class="mt-1 text-sm text-ink-400">
				Your name, your handle, and the email you sign in with.
			</p>
		</div>

		<div class="rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:p-6">
			<div class="mb-6 flex items-center gap-4">
				<button
					type="button"
					onclick={() => avatarInput?.click()}
					disabled={avatarBusy}
					class="group relative shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-lynx-500/60 disabled:opacity-60"
					aria-label="Change profile photo"
				>
					<Avatar
						name={authState.user?.name ?? '?'}
						avatarUrl={authState.user?.avatar_url ?? null}
						class="size-20 text-2xl"
					/>
					<span
						class={`absolute inset-0 flex items-center justify-center rounded-full bg-black/60 text-xs font-medium text-ink-100 transition-opacity ${
							avatarBusy
								? 'opacity-100'
								: 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
						}`}
					>
						{avatarBusy ? 'Uploading…' : 'Change'}
					</span>
				</button>
				<div class="min-w-0">
					{#if authState.user?.avatar_url}
						<button
							type="button"
							onclick={handleRemoveAvatar}
							disabled={avatarBusy}
							class="text-sm font-medium text-ink-400 hover:text-ink-200 hover:underline disabled:opacity-50"
						>
							Remove photo
						</button>
					{/if}
					{#if avatarError}<p class="mt-1 text-sm text-red-400" role="alert">
							{avatarError}
						</p>{/if}
				</div>
				<input
					bind:this={avatarInput}
					type="file"
					accept="image/*"
					onchange={handleAvatarPicked}
					class="sr-only"
					tabindex="-1"
					aria-hidden="true"
				/>
			</div>

			<form onsubmit={handleInfoSubmit} class="space-y-4">
				<div>
					<label for="name" class="mb-1.5 block text-sm font-medium text-ink-200">Name</label>
					<input
						id="name"
						type="text"
						autocomplete="name"
						bind:value={name}
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
					{#if infoErrors.name}<p class="mt-1 text-sm text-red-400" role="alert">
							{infoErrors.name[0]}
						</p>{/if}
				</div>

				<div>
					<label for="handle" class="mb-1.5 block text-sm font-medium text-ink-200">Handle</label>
					<div class="relative">
						<span
							class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-500"
							aria-hidden="true"
						>
							@
						</span>
						<input
							id="handle"
							type="text"
							autocapitalize="none"
							autocorrect="off"
							spellcheck="false"
							bind:value={handle}
							class="block w-full rounded-lg border-ink-700 bg-field py-2 pr-3 pl-8 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
						/>
					</div>
					<p class="mt-1 text-xs text-ink-500">
						Your profile lives at /@{handle || 'handle'}. Changing it breaks old links.
					</p>
					{#if infoErrors.handle}<p class="mt-1 text-sm text-red-400" role="alert">
							{infoErrors.handle[0]}
						</p>{/if}
				</div>

				<div>
					<label for="email" class="mb-1.5 block text-sm font-medium text-ink-200">Email</label>
					<input
						id="email"
						type="email"
						autocomplete="email"
						bind:value={email}
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
					{#if infoErrors.email}<p class="mt-1 text-sm text-red-400" role="alert">
							{infoErrors.email[0]}
						</p>{/if}
				</div>

				{#if emailChanged}
					<div>
						<label
							for="info_current_password"
							class="mb-1.5 block text-sm font-medium text-ink-200"
						>
							Current password
						</label>
						<input
							id="info_current_password"
							type="password"
							autocomplete="current-password"
							bind:value={infoCurrentPassword}
							class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
						/>
						<p class="mt-1 text-xs text-ink-500">
							Changing your email requires your current password.
						</p>
						{#if infoErrors.current_password}<p class="mt-1 text-sm text-red-400" role="alert">
								{infoErrors.current_password[0]}
							</p>{/if}
					</div>
				{/if}

				{#if infoMessage}<p class="text-sm text-emerald-400" role="status">{infoMessage}</p>{/if}

				<div class="flex justify-end">
					<button
						type="submit"
						disabled={infoSubmitting}
						class="w-full rounded-lg bg-lynx-500 px-4 py-2 text-sm font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50 sm:w-auto"
					>
						{infoSubmitting ? 'Saving…' : 'Save changes'}
					</button>
				</div>
			</form>
		</div>
	</section>

	<!-- Appearance -->
	<section class="grid gap-6 border-t border-ink-800 py-10 md:grid-cols-[240px_1fr] md:gap-10">
		<div>
			<h2 class="font-semibold text-ink-100">Appearance</h2>
			<p class="mt-1 text-sm text-ink-400">
				Choose a theme, or match your device with System. Applies on this device.
			</p>
		</div>

		<div class="rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:p-6">
			<ThemePicker />
		</div>
	</section>

	<!-- Password -->
	<section class="grid gap-6 border-t border-ink-800 py-10 md:grid-cols-[240px_1fr] md:gap-10">
		<div>
			<h2 class="font-semibold text-ink-100">Password</h2>
			<p class="mt-1 text-sm text-ink-400">Use a long password you don't use anywhere else.</p>
		</div>

		<div class="rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:p-6">
			<form onsubmit={handlePasswordSubmit} class="space-y-4">
				<div>
					<label for="current_password" class="mb-1.5 block text-sm font-medium text-ink-200">
						Current password
					</label>
					<input
						id="current_password"
						type="password"
						autocomplete="current-password"
						bind:value={currentPassword}
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
					{#if passwordErrors.current_password}<p class="mt-1 text-sm text-red-400" role="alert">
							{passwordErrors.current_password[0]}
						</p>{/if}
				</div>

				<div>
					<label for="new_password" class="mb-1.5 block text-sm font-medium text-ink-200">
						New password
					</label>
					<input
						id="new_password"
						type="password"
						autocomplete="new-password"
						bind:value={newPassword}
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
					{#if passwordErrors.password}<p class="mt-1 text-sm text-red-400" role="alert">
							{passwordErrors.password[0]}
						</p>{/if}
				</div>

				<div>
					<label
						for="new_password_confirmation"
						class="mb-1.5 block text-sm font-medium text-ink-200"
					>
						Confirm new password
					</label>
					<input
						id="new_password_confirmation"
						type="password"
						autocomplete="new-password"
						bind:value={newPasswordConfirmation}
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
				</div>

				{#if passwordMessage}<p class="text-sm text-emerald-400" role="status">
						{passwordMessage}
					</p>{/if}

				<div class="flex justify-end">
					<button
						type="submit"
						disabled={passwordSubmitting}
						class="w-full rounded-lg bg-lynx-500 px-4 py-2 text-sm font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50 sm:w-auto"
					>
						{passwordSubmitting ? 'Saving…' : 'Update password'}
					</button>
				</div>
			</form>
		</div>
	</section>

	<!-- Two-factor authentication -->
	<section class="grid gap-6 border-t border-ink-800 py-10 md:grid-cols-[240px_1fr] md:gap-10">
		<div>
			<h2 class="font-semibold text-ink-100">Two-factor authentication</h2>
			<p class="mt-1 text-sm text-ink-400">
				A second check from your authenticator app when you sign in.
			</p>
		</div>

		<div class="rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:p-6">
			{#if twoFactorError}<p class="mb-4 text-sm text-red-400" role="alert">
					{twoFactorError}
				</p>{/if}

			{#if !twoFactorEnabled && !confirming}
				<p class="mb-4 text-sm text-ink-400">
					Add an extra layer of security using an authenticator app. Re-enter your password to
					begin.
				</p>
				<form onsubmit={handleEnable} class="space-y-3">
					<input
						type="password"
						autocomplete="current-password"
						bind:value={twoFactorPassword}
						placeholder="Current password"
						required
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
					<div class="flex justify-end">
						<button
							type="submit"
							disabled={twoFactorBusy}
							class="rounded-lg bg-lynx-500 px-4 py-2 text-sm font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50"
						>
							Enable two-factor
						</button>
					</div>
				</form>
			{:else if confirming}
				<p class="mb-4 text-sm text-ink-400">
					Scan this QR code with your authenticator app, then enter the 6-digit code to confirm.
				</p>
				<!-- Render QR SVG as an isolated image data URI rather than raw {@html} -->
				<div class="mb-4 w-fit rounded-xl bg-white p-4">
					<img
						src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
						alt="Two-factor authentication QR code"
						class="size-48"
					/>
				</div>
				{#if setupSecret}
					<p class="mb-1 text-xs text-ink-500">Can't scan? Enter this key manually:</p>
					<code
						class="mb-4 block w-fit rounded-lg border border-ink-800 bg-ink-950 px-3 py-1.5 font-mono text-sm tracking-wider text-ink-200 select-all"
					>
						{setupSecret}
					</code>
				{/if}
				<form onsubmit={handleConfirm} class="flex flex-col gap-2 sm:flex-row">
					<input
						type="text"
						inputmode="numeric"
						autocomplete="one-time-code"
						bind:value={confirmCode}
						placeholder="123456"
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 font-mono tracking-widest text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
					<button
						type="submit"
						disabled={twoFactorBusy}
						class="shrink-0 rounded-lg bg-lynx-500 px-4 py-2 text-sm font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50"
					>
						Confirm
					</button>
				</form>
				<form onsubmit={handleCancelSetup} class="mt-3 flex flex-col gap-2 sm:flex-row">
					<input
						type="password"
						autocomplete="current-password"
						bind:value={twoFactorPassword}
						placeholder="Current password (to cancel)"
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
					<button
						type="submit"
						disabled={twoFactorBusy}
						class="shrink-0 rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 hover:bg-ink-800 disabled:opacity-50"
					>
						Cancel setup
					</button>
				</form>
			{:else}
				<p class="mb-4 flex items-center gap-1.5 text-sm text-emerald-400">
					<svg viewBox="0 0 20 20" fill="currentColor" class="size-4" aria-hidden="true">
						<path
							fill-rule="evenodd"
							d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
							clip-rule="evenodd"
						/>
					</svg>
					Two-factor authentication is enabled.
				</p>

				{#if showRecoveryCodes}
					<div
						class="mb-2 grid grid-cols-1 gap-x-6 gap-y-1 rounded-xl border border-ink-800 bg-ink-950 p-4 font-mono text-sm text-ink-200 sm:grid-cols-2"
					>
						{#each recoveryCodes as rc (rc)}<div>{rc}</div>{/each}
					</div>
					<p class="mb-4 text-xs text-ink-500">Save these somewhere safe — each code works once.</p>
				{/if}

				<input
					type="password"
					autocomplete="current-password"
					bind:value={twoFactorPassword}
					placeholder="Current password"
					class="mb-3 block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>

				<div class="flex flex-wrap justify-end gap-2">
					{#if !showRecoveryCodes}
						<button
							onclick={handleShowRecoveryCodes}
							disabled={twoFactorBusy}
							class="rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 hover:bg-ink-800 disabled:opacity-50"
						>
							View recovery codes
						</button>
					{/if}
					<button
						onclick={handleRegenerateRecoveryCodes}
						disabled={twoFactorBusy}
						class="rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 hover:bg-ink-800 disabled:opacity-50"
					>
						Regenerate recovery codes
					</button>
					<button
						onclick={handleDisable}
						disabled={twoFactorBusy}
						class="rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50"
					>
						Disable
					</button>
				</div>
			{/if}
		</div>
	</section>

	<!-- Danger zone -->
	<section class="grid gap-6 border-t border-ink-800 py-10 md:grid-cols-[240px_1fr] md:gap-10">
		<div>
			<h2 class="font-semibold text-red-400">Delete account</h2>
			<p class="mt-1 text-sm text-ink-400">Permanent. There is no way back from this one.</p>
		</div>

		<div class="rounded-2xl border border-red-500/30 bg-ink-900 p-5 sm:p-6">
			<p class="mb-4 text-sm text-ink-400">
				This permanently deletes your account, all of your devices, and all active sessions. This
				can't be undone.
			</p>
			<div class="flex justify-end">
				<PasswordConfirmModal
					id="delete-account-modal"
					title="Delete your account?"
					description="Enter your password to permanently delete your account."
					confirmLabel="Delete account"
					triggerLabel="Delete account"
					triggerClass="rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10"
					danger={true}
					onConfirm={handleDeleteAccount}
				/>
			</div>
		</div>
	</section>
</div>
