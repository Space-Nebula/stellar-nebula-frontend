export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
    ...(process.env.NODE_ENV === 'production'
      ? {
          '@fullhuman/postcss-purgecss': {
            content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
            defaultExtractor: (content) => content.match(/[\w-/:]+(?<!:)/g) || [],
            safelist: {
              standard: [
                'dark',
                'sr-only',
                'theme-transition',
                /^leaderboard-medal-/,
                /^resource-card-/,
                /^settings-toggle/,
              ],
              deep: [/^theme-transition/],
            },
          },
        }
      : {}),
  },
}
