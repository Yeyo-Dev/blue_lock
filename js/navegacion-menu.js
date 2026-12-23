// navegacion-menu.js — Navegar los menús con control (gamepad), celular-control (gestos/botones) o cualquier entrada
// Mover = cambia el foco al elemento más cercano en esa dirección · OK = aceptar · Atrás = volver/cerrar
const MenuNav = (() => {
    const CONTAINERS = ['remoteModal', 'elimModal', 'postMatchModal', 'halftimeModal', 'preMatchMenu'];   // de arriba hacia abajo
    const SEL = 'button, select, input:not([type=hidden]), a[href], summary, [role=button]';
    let focusEl = null;
    const st = document.createElement('style');
    st.textContent = '.nav-focus{outline:3px solid #22d3ee !important;outline-offset:2px;box-shadow:0 0 14px 2px #22d3eeaa !important;position:relative;z-index:2}';
    document.head.appendChild(st);

    const shown = el => { if (!el) return false; if (el.classList.contains('hidden') && !el.classList.contains('flex-force')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    function container() { for (const id of CONTAINERS) { const el = document.getElementById(id); if (shown(el)) return el; } return null; }
    function active() { return !!container(); }
    function visible(el, root) {
        if (el.disabled || el.closest('[hidden]')) return false;
        const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
        for (let p = el; p && p !== root.parentElement; p = p.parentElement) {
            if (p.classList && p.classList.contains('hidden')) return false;
            const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        }
        return true;
    }
    function candidates(root) { return [...root.querySelectorAll(SEL)].filter(e => visible(e, root)); }
    const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    function setFocus(el) {
        if (focusEl) focusEl.classList.remove('nav-focus');
        focusEl = el;
        if (el) { el.classList.add('nav-focus'); try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {} }
    }
    function ensure(root) {
        const c = candidates(root);
        if (focusEl && root.contains(focusEl) && c.includes(focusEl)) return c;
        const pref = c.find(e => /Btn$/.test(e.id) && /next|start|continue|Continue/i.test(e.id)) || c[0];
        setFocus(pref || null); return c;
    }
    function move(dir) {                                   // dir: 'up' | 'down' | 'left' | 'right'
        const root = container(); if (!root) return false;
        const c = ensure(root); if (!focusEl) return false;
        if ((dir === 'left' || dir === 'right') && focusEl.tagName === 'SELECT') { stepSelect(focusEl, dir === 'right' ? 1 : -1); return true; }
        if ((dir === 'left' || dir === 'right') && focusEl.type === 'range') { focusEl.value = +focusEl.value + (dir === 'right' ? 1 : -1) * (+focusEl.step || 1); focusEl.dispatchEvent(new Event('input', { bubbles: true })); focusEl.dispatchEvent(new Event('change', { bubbles: true })); return true; }
        const o = center(focusEl), v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
        let best = null, bs = 1e9;
        for (const e of c) {
            if (e === focusEl) continue;
            const p = center(e), dx = p.x - o.x, dy = p.y - o.y;
            const along = dx * v[0] + dy * v[1], perp = Math.abs(dx * v[1] + dy * v[0]);
            if (along < 4) continue;
            const s = along + perp * 2.5;
            if (s < bs) { bs = s; best = e; }
        }
        if (best) setFocus(best);
        else { const r = root.scrollTop; root.scrollTop += (dir === 'down' ? 120 : dir === 'up' ? -120 : 0); void r; }
        return true;
    }
    function stepSelect(sel, d) {
        const n = sel.options.length; if (!n) return;
        let i = sel.selectedIndex, tries = 0;
        do { i = (i + d + n) % n; tries++; } while (sel.options[i].disabled && tries <= n);
        sel.selectedIndex = i; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function ok() {
        const root = container(); if (!root) return false;
        ensure(root); if (!focusEl) return false;
        if (focusEl.tagName === 'SELECT') stepSelect(focusEl, 1);
        else focusEl.click();
        // el clic puede cambiar de pantalla: reajusta el foco
        setTimeout(() => { const r = container(); if (r) ensure(r); else setFocus(null); }, 60);
        return true;
    }
    function back() {
        const root = container(); if (!root) return false;
        const b = [...root.querySelectorAll('[id^="back"], [id*="Back"], #remoteClose')].find(e => visible(e, root));
        if (b) { b.click(); setTimeout(() => { const r = container(); if (r) ensure(r); else setFocus(null); }, 60); return true; }
        return false;
    }
    const press = a => a === 'ok' ? ok() : a === 'back' ? back() : move(a);

    // ---- Gamepad
    const rep = { dir: null, t: 0, n: 0 };
    function repeatDir(dir, now) {
        if (!dir) { rep.dir = null; return; }
        if (dir !== rep.dir) { rep.dir = dir; rep.t = now; rep.n = 0; press(dir); }
        else if (now - rep.t > (rep.n ? 130 : 380)) { rep.t = now; rep.n++; press(dir); }
    }
    const gp = { a: false, b: false };
    function gamepad(pad, btn) {
        const now = performance.now();
        const lx = pad.axes[0] || 0, ly = pad.axes[1] || 0;
        let dir = null;
        if (btn(12)) dir = 'up'; else if (btn(13)) dir = 'down'; else if (btn(14)) dir = 'left'; else if (btn(15)) dir = 'right';
        else if (Math.hypot(lx, ly) > 0.6) dir = Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 'right' : 'left') : (ly > 0 ? 'down' : 'up');
        repeatDir(dir, now);
        const a = btn(0), b = btn(1);
        if (a && !gp.a) press('ok'); if (b && !gp.b) press('back');
        gp.a = a; gp.b = b;
    }

    // ---- Celular como control
    const rj = { blue: { dir: null, t: 0, n: 0 }, red: { dir: null, t: 0, n: 0 } };
    const angDir = a => Math.abs(a) < Math.PI / 4 ? 'right' : (Math.abs(a) > 3 * Math.PI / 4 ? 'left' : (a > 0 ? 'down' : 'up'));
    function remote(m, team) {
        if (m.t === 'g') {
            if (m.g === 'tap' || m.g === 'lob') press('ok');
            else if (m.g === 'swipe' && typeof m.a === 'number') press(angDir(m.a));
            else if (m.g === 'feint') press('back');
            return;
        }
        if (m.t === 'act') { if (m.k === 'j') press('ok'); else if (m.k === 'k' || m.k === 'l') press('back'); return; }
        if (m.t === 'sw') { press('ok'); return; }
        if (typeof m.x === 'number') {
            const s = rj[team], now = performance.now(), mag = Math.hypot(m.x, m.y);
            if (mag < 0.6) { s.dir = null; return; }
            const dir = Math.abs(m.x) > Math.abs(m.y) ? (m.x > 0 ? 'right' : 'left') : (m.y > 0 ? 'down' : 'up');
            if (dir !== s.dir) { s.dir = dir; s.t = now; s.n = 0; press(dir); }
            else if (now - s.t > (s.n ? 140 : 400)) { s.t = now; s.n++; press(dir); }
        }
    }
    return { active, press, gamepad, remote, move, ok, back };
})();
