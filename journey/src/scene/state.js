/**
 * View state shared across the scene modules. One object, imported everywhere,
 * so no module has to import another just to read or write it.
 */
import { DEFAULT_GEN } from '../content/generations.js';

export const state = {
    gen: DEFAULT_GEN,
    step: 0,
    playing: true,
    clock: 0,
    stepSeconds: 6.5,
    /** Measured width of the speech bubble, so its placement can clamp to the frame. */
    bubbleWidth: 150
};
