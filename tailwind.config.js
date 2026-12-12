module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#160d33",
        panel: "#261757",
        panel2: "#33207a",
        line: "#6d52d8",
        edge: "#0b0620",
        ink: "#f6f0ff",
        mute: "#b9acdf",
        volt: "#ffd84a",
        flame: "#ff5a7a",
        coral: "#ff7a6b",
        lavender: "#b89cff",
        sky: "#7fd8ff",
        peach: "#f2994a",
        mint: "#5df2b0",
        bubblegum: "#ff6fb5",
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-monospace", "monospace"],
        display: ["var(--font-display)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
