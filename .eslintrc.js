module.exports = {
    "env": {
        "browser": true,    // Jika Anda ingin menggunakan browser environment
        "commonjs": true,   // Menandakan bahwa Anda menggunakan CommonJS (untuk `require`)
        "es2020": true,     // Menandakan penggunaan fitur ECMAScript 2020
        "node": true        // Menambahkan Node.js environment untuk mengenali objek `process`
    },
    "extends": "eslint:recommended", // Menggunakan aturan standar ESLint
    "parserOptions": {
        "ecmaVersion": 11 // Versi ECMAScript yang digunakan
    },
    "rules": {
        // Anda bisa menambahkan aturan tambahan di sini
    }
};
