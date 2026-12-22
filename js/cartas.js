// cartas.js — Cartas por GRL (bronce/plata/oro/especial) y utilidades de orden. Sin dependencias del DOM.
// ---- Cartas por GRL: <85 bronce · 85-92 plata · 93-95 oro · >95 especial (negro metálico) ----
const CARD_TIERS = {
    bronze:  { id: 'bronze',  name: 'Bronce',   icon: '🥉', color: '#cd7f32', text: '#f0b27a', optBg: '#3b2412', bg: 'linear-gradient(160deg,#5a3716,#2a1a0c 58%,#7a4a22)', glow: '#cd7f3255' },
    silver:  { id: 'silver',  name: 'Plata',    icon: '🥈', color: '#cbd5e1', text: '#e2e8f0', optBg: '#2f3945', bg: 'linear-gradient(160deg,#66758a,#2b3440 55%,#8b98a8)', glow: '#cbd5e155' },
    gold:    { id: 'gold',    name: 'Oro',      icon: '🥇', color: '#facc15', text: '#fde68a', optBg: '#4a3804', bg: 'linear-gradient(160deg,#8a6508,#3b2d04 55%,#c99a12)', glow: '#facc1566' },
    special: { id: 'special', name: 'Especial', icon: '⬛', color: '#a1a1aa', text: '#f4f4f5', optBg: '#0a0a0c', bg: 'linear-gradient(135deg,#040405,#2b2b31 28%,#0b0b0d 50%,#46464f 74%,#050506)', glow: '#e4e4e788' }
};
function cardTier(grl) {
    if (grl < 85) return CARD_TIERS.bronze;
    if (grl < 93) return CARD_TIERS.silver;
    if (grl < 96) return CARD_TIERS.gold;
    return CARD_TIERS.special;
}
function charLabel(c) { return `${cardTier(c.grl).icon} #${c.num} ${c.name} (${c.grl})`; }
function styleTierOption(opt, c) { const t = cardTier(c.grl); opt.style.background = t.optBg; opt.style.color = t.text; }
function tierChipHTML(c) { const t = cardTier(c.grl); return `<span class="inline-block rounded px-1 text-[9px] font-black border" style="color:${t.text};border-color:${t.color};background:${t.optBg}">${c.grl}</span>`; }
function sortByName(list) { return list.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })); }

