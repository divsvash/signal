/**
 * Entry for the packet-journey scene. The scene modules boot on import, so all this
 * has to do is pull them in and say something useful if they fail.
 */
import('./scene/index.js').catch((error) => console.error('scene failed', error));
