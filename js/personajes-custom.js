// personajes-custom.js — Personajes creados/editados con creador-personajes.html
const CUSTOM_NATIONS = {};
const CUSTOM_CHARACTERS = {};
Object.assign(NATIONS, CUSTOM_NATIONS);
Object.keys(CUSTOM_CHARACTERS).forEach(id => { characterDB[id] = Object.assign(characterDB[id] || {}, CUSTOM_CHARACTERS[id]); });
