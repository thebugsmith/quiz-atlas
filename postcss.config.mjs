/**
 * Tailwind runs through PostCSS, not a Turbopack loader.
 *
 * A `turbopack.rules` entry only exists inside Turbopack builds. Netlify's Next adapter builds
 * with webpack, where that rule is invisible: the stylesheet then reaches the browser as raw
 * Tailwind source — theme and preflight applied, every utility missing — which is what a
 * production deploy looked like while `next dev` was fine. PostCSS is used by both pipelines.
 */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
