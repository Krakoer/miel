import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-node';
import { defineConfig } from 'vite';

// The app is opened locally under several names for the same machine. Form posts
// from any of them are accepted; everything else still gets the CSRF 403.
const port = process.env.PORT ?? '3000';
const localOrigins = ['localhost', '127.0.0.1', '[::1]'].map((host) => `http://${host}:${port}`);

export default defineConfig({
	// MIEL_BUILD_DIR lets a test build go elsewhere than build/, which a running
	// server keeps loading files from.
	plugins: [
		sveltekit({
			adapter: adapter({ out: process.env.MIEL_BUILD_DIR ?? 'build' }),
			csrf: { trustedOrigins: localOrigins }
		})
	]
});
