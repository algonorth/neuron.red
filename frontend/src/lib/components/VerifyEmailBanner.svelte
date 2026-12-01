<script>
	import { asApiError, resendVerification } from '#lib/api.js';
	import { authState } from '#lib/stores/auth.svelte.js';

	/**
	 * Unverified-email nudge, rendered by AppShell above <main> so it shows
	 * on every authenticated page. Owns its own visibility: renders nothing
	 * once the email is verified (authState refreshes after verification).
	 */

	let resendMessage = $state('');

	async function handleResend() {
		resendMessage = '';
		try {
			await resendVerification();
			resendMessage = 'Verification email sent — check your inbox.';
		} catch (err) {
			const e = asApiError(err);
			resendMessage = e.message;
		}
	}
</script>

{#if authState.user && !authState.user.email_verified_at}
	<div class="border-b border-lynx-500/30 bg-lynx-500/10 px-4 py-2.5 text-lynx-300">
		<div
			class="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm"
		>
			<p>Please verify your email address.</p>
			<button onclick={handleResend} class="font-medium underline hover:text-lynx-200">
				Resend verification email
			</button>
			{#if resendMessage}<p role="status">{resendMessage}</p>{/if}
		</div>
	</div>
{/if}
