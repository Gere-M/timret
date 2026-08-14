/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  "#fff1f2",
          100: "#ffe4e6",
          200: "#fecdd3",
          300: "#fda4af",
          400: "#fb7185",
          500: "#f43f5e",
          600: "#e11d48",
          700: "#be123c",
          800: "#9f1239",
          900: "#881337",
          950: "#4c0519",
        },
        secondary: {
          50:  "#fdf4ee",
          100: "#fae6d5",
          200: "#f5cbaa",
          300: "#efaa75",
          400: "#e8823e",
          500: "#e3671d",
          600: "#d54f12",
          700: "#b13b11",
          800: "#8d3015",
          900: "#732914",
        },
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        ethiopic: ["Noto Sans Ethiopic", "sans-serif"],
      },
      animation: {
        "fade-in":       "fadeIn 0.3s ease-out",
        "slide-up":      "slideUp 0.3s ease-out",
        "pulse-soft":    "pulseSoft 2s ease-in-out infinite",
        "bounce-gentle": "bounceGentle 1s ease-in-out infinite",
      },
      keyframes: {
        fadeIn:       { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        slideUp:      { "0%": { transform: "translateY(20px)", opacity: "0" }, "100%": { transform: "translateY(0)", opacity: "1" } },
        pulseSoft:    { "0%, 100%": { opacity: "1" }, "50%": { opacity: "0.7" } },
        bounceGentle: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-5px)" } },
      },
      boxShadow: {
        card:       "0 2px 8px -2px rgba(0,0,0,0.08), 0 4px 12px -2px rgba(0,0,0,0.04)",
        "card-hover":"0 4px 20px -4px rgba(0,0,0,0.12), 0 8px 24px -4px rgba(0,0,0,0.08)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
