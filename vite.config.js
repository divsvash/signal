/**
 * Two pages: the original scene at /, and the packet journey at /journey/.
 * Both are plain Vite entries, so `npm run build` emits dist/index.html and
 * dist/journey/index.html and neither one can break the other.
 */
export default {
    build: {
        rollupOptions: {
            input: {
                main: 'index.html',
                journey: 'journey/index.html'
            }
        }
    }
};
