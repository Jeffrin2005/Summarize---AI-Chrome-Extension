/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./popup.html",
    "./options.html",
  ],
  theme: {
    extend: {
      colors: {
        neon: {
          blue: '#22d3ee',
          pink: '#fb37ff',
          green: '#22ff88',
          yellow: '#f7f36a',
        }
      },
      boxShadow: {
        'neon-blue': '0 0 10px #22d3ee, 0 0 20px #22d3ee, 0 0 40px #22d3ee',
        'neon-pink': '0 0 10px #fb37ff, 0 0 20px #fb37ff, 0 0 40px #fb37ff',
        'neon-green': '0 0 10px #22ff88, 0 0 20px #22ff88, 0 0 40px #22ff88',
        'neon-yellow': '0 0 10px #f7f36a, 0 0 20px #f7f36a, 0 0 40px #f7f36a',
      },
    },
  },
  plugins: [],
};

