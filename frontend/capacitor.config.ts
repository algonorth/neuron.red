import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
	appId: 'red.neuron.app',
	appName: 'neuron.red',
	webDir: 'build',
	plugins: {
		SplashScreen: {
			// Hidden programmatically by src/lib/client/native.js one frame
			// after the real UI paints (auth already resolved), so there is
			// never a flash of wrong state. On Android 12+ the *launch*
			// splash is the system icon splash; this governs how it lingers.
			launchAutoHide: false,
			backgroundColor: '#000000',
			showSpinner: false
		},
		StatusBar: {
			overlaysWebView: false,
			style: 'DARK',
			backgroundColor: '#000000'
		}
	}
};

export default config;
