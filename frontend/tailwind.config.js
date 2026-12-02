/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    screens: {
      xs: "375px",
      sm: "481px",
      md: "601px",
      lg: "901px",
      xl: "1200px",
      "2xl": "1441px",
    },
    extend: {
      colors: {
        gym: {
          bg: "#090909",
          surface: "#151515",
          card: "#1C1C1C",
          accent: "#E21D35",
          "accent-hover": "#FF3048",
          text: "#FFFFFF",
          muted: "#B7B7B7",
          border: "rgba(255, 255, 255, 0.10)",
        },
        ink: "#101510",
        paper: "#f5f6f1",
        lime: "#c5f467",
        muted: "#687064",
        line: "#e5e8df",
      },
      boxShadow: {
        card: "0 18px 50px rgba(0, 0, 0, 0.45)",
        "red-glow": "0 0 38px rgba(226, 29, 53, 0.28)",
        "red-glow-strong": "0 0 55px rgba(226, 29, 53, 0.42)",
      },
      fontFamily: {
        heading: ["Oswald", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
