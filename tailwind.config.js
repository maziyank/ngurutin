/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
        './src/components/**/*.{js,ts,jsx,tsx,mdx}',
        './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        extend: {
            fontFamily: {
                pixel: ['var(--font-press-start)', 'cursive'],
                retro: ['var(--font-vt323)', 'monospace'],
            },
            boxShadow: {
                'pixel': '4px 4px 0px 0px rgba(0,0,0,1)',
                'pixel-sm': '2px 2px 0px 0px rgba(0,0,0,1)',
                'pixel-lg': '8px 8px 0px 0px rgba(0,0,0,1)',
            },
            colors: {
                'retro-bg': '#23cad3ff',
                'retro-dark': '#202020',
                'pixel-blue': '#4f46e5',
                'pixel-green': '#22c55e',
                'pixel-red': '#ef4444',
                'pixel-yellow': '#eab308',
            },
            animation: {
                'fade-in': 'fadeIn 0.5s ease-in',
                'bounce-pixel': 'bouncePixel 1s infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                bouncePixel: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-4px)' },
                },
            },
        },
    },
    plugins: [],
};
