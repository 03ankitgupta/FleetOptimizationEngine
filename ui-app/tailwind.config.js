/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0B6E99",
        accent: "#F59E0B"
      }
    }
  },
  plugins: []
};
