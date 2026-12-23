/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#F8F5EF",
        walnut: "#5B3826",
        chocolate: "#302017",
        beige: "#E8DDCE",
        gold: "#B39360",
        "gold-dark": "#967848",
        "walnut-light": "#734B36",
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Playfair Display"', "Georgia", "serif"],
        serif: ['"Playfair Display"', "Georgia", "serif"],
        editorial: ['"DM Sans"', '"Inter"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 30px -10px rgba(48, 32, 23, 0.08)",
        card: "0 4px 20px -2px rgba(48, 32, 23, 0.06)",
        elevated: "0 20px 40px -15px rgba(48, 32, 23, 0.14)",
      },
    },
  },
  plugins: [],
}
