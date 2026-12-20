/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      colors: {
        jaipur: {
          maroon: "#240C14",
          velvet: "#38121E",
          elevated: "#4A1828",
          gold: "#F59E0B",
          amber: "#D97706",
          hairline: "#D49A3A",
          ivory: "#FFFDF9",
          lotus: "#FCE7F3",
          rose: "#C8A4B4"
        }
      },
      fontFamily: {
        display: ['"Cormorant"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"Source Code Pro"', "monospace"]
      },
      boxShadow: {
        gold: "0 0 28px rgba(245, 158, 11, 0.14)",
        card: "0 18px 45px rgba(10, 2, 6, 0.55)"
      }
    }
  },
  plugins: []
};
