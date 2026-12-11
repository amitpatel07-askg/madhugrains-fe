// Entry point the page loads lazily: the field-to-atta canvas journey.
// mount(host) -> { setProgress(p), destroy() }; renderStill(canvas, p) draws one finished frame.
export { mount, renderStill } from './engine.js';
