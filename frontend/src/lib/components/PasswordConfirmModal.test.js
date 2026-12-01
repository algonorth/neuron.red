import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import PasswordConfirmModal from './PasswordConfirmModal.svelte';

// The component pulls asApiError from #lib/api.js, which drags in the
// Capacitor + SvelteKit runtime — mock the platform bits away.
vi.mock('@capacitor/core', () => ({
	Capacitor: {
		getPlatform: () => 'web',
		isNativePlatform: () => false
	},
	registerPlugin: () => ({})
}));

vi.mock('$app/navigation', () => ({
	goto: vi.fn()
}));

/** @param {(password: string) => Promise<unknown>} onConfirm */
function renderModal(onConfirm) {
	return render(PasswordConfirmModal, {
		props: {
			id: 'test-modal',
			title: 'Confirm it',
			description: 'Enter your password.',
			confirmLabel: 'Do it',
			triggerLabel: 'Open',
			onConfirm
		}
	});
}

/** @param {string} password */
async function openFillAndSubmit(password) {
	await fireEvent.click(screen.getByRole('button', { name: 'Open' }));
	const input = screen.getByLabelText('Current password');
	await fireEvent.input(input, { target: { value: password } });
	const form = input.closest('form');
	if (!form) throw new Error('form not rendered');
	await fireEvent.submit(form);
}

describe('PasswordConfirmModal', () => {
	it('opens on trigger click and closes on Cancel or Escape', async () => {
		renderModal(vi.fn().mockResolvedValue(undefined));

		expect(screen.queryByRole('dialog')).toBeNull();

		await fireEvent.click(screen.getByRole('button', { name: 'Open' }));
		expect(screen.getByRole('dialog')).toBeTruthy();

		await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

		await fireEvent.click(screen.getByRole('button', { name: 'Open' }));
		await fireEvent.keyDown(window, { key: 'Escape' });
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	});

	it('submits the typed password to onConfirm and closes on success', async () => {
		const onConfirm = vi.fn().mockResolvedValue(undefined);
		renderModal(onConfirm);

		await openFillAndSubmit('hunter2');

		expect(onConfirm).toHaveBeenCalledTimes(1);
		expect(onConfirm).toHaveBeenCalledWith('hunter2');
		expect(screen.queryByRole('alert')).toBeNull();
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	});

	it('shows the rejection message as an alert and stays open', async () => {
		const onConfirm = vi.fn().mockRejectedValue(new Error('Wrong password.'));
		renderModal(onConfirm);

		await openFillAndSubmit('wrong');

		const alert = await screen.findByRole('alert');
		expect(alert.textContent).toContain('Wrong password.');
		expect(screen.getByRole('dialog')).toBeTruthy();
	});
});
