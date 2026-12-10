/** Small, dependency-free maths: camera fitting and frame-rate independent easing. */

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/**
 * How far a perspective camera must sit for a width x height box to fit in view.
 * Height binds on tall screens, width on wide ones, so take whichever is further back.
 */
export function fitDistance(width, height, fovDeg, aspect) {
    const halfFov = Math.tan((fovDeg * Math.PI) / 360);
    const safeAspect = Math.max(0.35, aspect);
    return Math.max(height / 2 / halfFov, width / 2 / (halfFov * safeAspect));
}

/** Easing factor for a per-frame lerp that behaves the same at any frame rate. */
export const easing = (dt, retention = 0.0016) => 1 - Math.pow(retention, dt);
