/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#101418",
        mist: "#f5f7fb",
        azure: "#1c88ff",
        ember: "#ef4444"
      },
      boxShadow: {
        glow: "0 10px 60px rgba(12, 111, 243, 0.2)"
      }
    }
  },
  plugins: []
};
