// abcircle: points for every order, seven tiers and a leaderboard that is shared when the page can share.
'use strict';
/* First Pour and abcoffee Icon are the real first and last tiers. The five between, and all point values, are made up for the game. */
const TIERS = [['First Pour', 0], ['Daily Sipper', 300], ['Double Shot', 800], ['Deck Hopper', 1600], ['Cold Brew Crew', 3000], ['Bean Boss', 5000], ['abcoffee Icon', 8000]];
const PTS = { app: 100, deck: 50, home: 60 };
const tierOf = p => { let i = 0; while (i + 1 < TIERS.length && p >= TIERS[i + 1][1]) i++; return i; };
const fmtN = n => round(n).toLocaleString('en-IN');
/* house players keep the board lively; they sip a little whenever you do */
const BOTS = [['Marine Drive Mocha', 8240, .5, 'Mumbai'], ['CP Cortado', 6120, .8, 'Delhi NCR'], ['Indiranagar Iced', 4460, .6, 'Bengaluru'], ['Kadak Kaapi', 3180, .9, 'Bengaluru'], ['Dabba Double Shot', 2240, .7, 'Mumbai'], ['Metro Matcha', 1500, .9, 'Delhi NCR'], ['Monsoon Macchiato', 940, .6, 'Mumbai'], ['Noida Nitro', 610, .8, 'Delhi NCR'], ['Silk Board Survivor', 360, .5, 'Bengaluru'], ['Bun Maska Boss', 210, .4, 'Mumbai'], ['Just One Sip', 80, .3, 'Delhi NCR']];
const nickNew = () => 'Akshat', nickAuto = /^(Filter|Iced|Double|Monsoon|Kadak|Oat|Extra|Turbo) (Kaapi|Cortado|Mocha|Matcha|Latte|Americano|Shakerato) \d\d$/; /* names earlier versions made up */
const cleanNick = s => String(s || '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);

/* ---------- saved with your account, when the page is allowed to ---------- */
const CL = { db: null, id: null, ok: false, write: true, rows: null, state: 'local', busy: false, dirty: false, last: '', lastS: '', t: 0 };
const saveDoc = () => ({ stamps: [...G.stamps], cups: G.cups, km: round(G.km * 10) / 10, seen: [...G.seen], pts: G.pts, nick: G.nick, joined: !!G.joined });
function mergeSave(d) { if (!d) return; (Array.isArray(d.stamps) ? d.stamps : []).forEach(i => { if (Number.isInteger(i)) G.stamps.add(i); }); (Array.isArray(d.seen) ? d.seen : []).forEach(k => G.seen.add(String(k))); for (const k of ['cups', 'km', 'pts']) G[k] = max(G[k] || 0, +d[k] || 0); if (d.joined && !G.joined) { G.joined = true; G.nick = cleanNick(d.nick) || G.nick; } }
async function cloud() {
  if (!window.claude || !claude.use) return; let db = null, user = null; try { [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); } catch { } if (!db || !user) return;
  let id = null; try { id = await user.id(); } catch { } if (!id) return; let may = null; try { may = await user.can('data.write'); } catch { } CL.db = db; CL.id = id; CL.write = may !== false; CL.state = 'loading';
  const read = async n => { try { const s = await db.doc(`data/users/${id}/save`).get(), had = s.exists ? s.data() : null; if (had) mergeSave(had); if (!s.metadata.fromCache) { CL.ok = true; store.set(); hudPts(); if (G.state === 'title') drawTitle(); const now = saveDoc(); if (had && Object.keys(now).every(k => JSON.stringify(now[k]) === JSON.stringify(had[k]))) CL.last = JSON.stringify(now); else if (G.cups || G.stamps.size || G.joined) push(); } else if (n < 3) setTimeout(() => read(n + 1), 4000 * n); } catch (e) { if (n < 3) setTimeout(() => read(n + 1), 4000 * n); } }; read(1);
  const slow = setTimeout(() => { if (CL.state === 'loading') { CL.state = 'slow'; drawClub(); } }, 10000);
  db.collection('scores').orderBy('p', 'desc').limit(100).onSnapshot(q => { CL.rows = q.docs.map(d => { const v = d.data() || {}; return { id: d.id, n: cleanNick(v.n) || 'Someone', p: clamp(+v.p || 0, 0, 9999999), d: clamp(+v.d || 0, 0, 999), c: String(v.c || '').slice(0, 20) }; }); if (!q.metadata.fromCache) { clearTimeout(slow); CL.state = 'live'; } drawClub(true); }, () => { clearTimeout(slow); CL.state = 'local'; CL.rows = null; drawClub(); });
}
/* one write at a time, and only when something changed */
function push() { clearTimeout(CL.t); CL.t = setTimeout(pushNow, 1200); }
async function pushNow() {
  if (!CL.db || !CL.ok || !CL.write) return; if (CL.busy) { CL.dirty = true; return; } CL.busy = true; const s = saveDoc(), k = JSON.stringify(s), row = { n: G.nick, p: G.pts, d: G.stamps.size, c: CITIES[G.city].n }, r = JSON.stringify(row);
  try { if (k !== CL.last) { await CL.db.doc(`data/users/${CL.id}/save`).set(s); CL.last = k; } if (G.joined && r !== CL.lastS) { await CL.db.doc(`scores/${CL.id}`).set(row); CL.lastS = r; } } catch (e) { if (e && e.code === 'invalid_argument') { CL.write = false; drawClub(); } } CL.busy = false; if (CL.dirty) { CL.dirty = false; push(); }
}
async function leaveBoard() { G.joined = false; store.set(); drawClub(); if (CL.db && CL.write) try { await CL.db.doc(`scores/${CL.id}`).delete(); CL.lastS = ''; push(); } catch { toast('Could not remove your score', 'Try again in a moment'); } }

/* ---------- earning ---------- */
function award(n, why) { const a = tierOf(G.pts), from = G.pts; G.pts += n; const b = tierOf(G.pts); (G.hist = G.hist || []).unshift([n, why]); G.hist.length = min(G.hist.length, 6); store.set(); push(); hudPts(); if (b > a) setTimeout(() => { toast(`You are now ${TIERS[b][0]}`, `${fmtN(TIERS[b][1])} points passed`, 1, 5200); SND.fanfare(); }, 2600); return { n, from, to: G.pts, up: b > a ? b : 0 }; }
function hudPts() { const s = $('#s-pt'); if (s) s.textContent = `${fmtN(G.pts)} pts`; }
const board = () => { const me_ = { me: 1, n: G.nick, p: G.pts, d: G.stamps.size, c: CITIES[G.city].n }, real = (CL.rows || []).filter(r => r.id !== CL.id), bots = BOTS.map(b => ({ bot: 1, n: b[0], p: b[1] + floor(G.cups * b[2]) * 100, c: b[3] })); return [me_, ...real, ...bots].sort((a, b) => b.p - a.p || (a.me ? -1 : 1)); };
const rankNow = () => board().findIndex(r => r.me) + 1;
/* number that runs up to its new value */
function countUp(el, a, b, ms = 1100) { if (CALM) { el.textContent = fmtN(b); return; } const t0 = performance.now(), f = t => { const e = min(1, (t - t0) / ms); el.textContent = fmtN(lerp(a, b, 1 - (1 - e) ** 3)); if (e < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); }

/* ---------- the panel ---------- */
function drawClub(live) {
  if (G.panel !== 'club') return; const B = $('#club .cbody'), typingNick = live && document.activeElement && document.activeElement.id === 'c-nick', t = tierOf(G.pts), nx = TIERS[t + 1], pc = nx ? (G.pts - TIERS[t][1]) / (nx[1] - TIERS[t][1]) : 1, rows = board(), my = rows.findIndex(r => r.me), above = rows[my - 1];
  if (!typingNick || !$('#c-list')) B.innerHTML = `<section class="tier"><div><b id="c-p"></b><span>points</span></div><div class="tn"><h3>${esc(TIERS[t][0])}</h3><p>${nx ? `${fmtN(nx[1] - G.pts)} to ${esc(nx[0])}` : 'Top of the circle'}</p></div><div class="bar">${TIERS.map((q, i) => `<i class="${i < t ? 'f' : ''}" title="${esc(q[0])}, ${fmtN(q[1])} points"><u style="width:${i < t || !nx && i === t ? 100 : i === t ? round(pc * 100) : 0}%"></u></i>`).join('')}</div></section>
    <ul class="earn"><li><b>+${PTS.app}</b>each item ordered on the app</li><li><b>+${PTS.deck}</b>a deck you have not stamped</li><li><b>+${PTS.home}</b>each delivery item, once you log its order ID</li></ul>
    <form id="c-form"><label for="c-nick">Your player name</label><div><input id="c-nick" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(G.nick)}"><button class="btn l">${CL.db && CL.write && !G.joined ? 'Join the board' : 'Save'}</button></div><p id="c-note"></p></form>
    <h3 class="lh">Leaderboard</h3><ol id="c-list"></ol>`;
  countUp($('#c-p'), typingNick || live ? G.pts : max(0, G.pts - 400), G.pts, 700);
  $('#c-note').textContent = !CL.db ? 'Your score is saved in this browser.' : !CL.write ? 'You can see the board. To add your score, ask the owner for Contributor access.' : CL.state === 'slow' ? 'The shared board is not answering yet. Your score is safe here.' : G.joined ? 'Everyone who can open this game sees this name and score.' : 'Joining shows this name, your score and when it last changed to everyone who can open this game.';
  if (G.joined && CL.db && CL.write && !$('#c-leave')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'c-leave'; b.className = 'lk'; b.textContent = 'Leave the board'; b.onclick = leaveBoard; $('#c-note').append(' ', b); }
  const L = $('#c-list'), show = rows.length > 24 && my > 20 ? [...rows.slice(0, 20), ...rows.slice(my - 1, my + 2)] : rows.slice(0, 24); L.textContent = ''; for (const r of show) { const li = document.createElement('li'), i = rows.indexOf(r), add = (tag, c, s) => { const e = document.createElement(tag); if (c) e.className = c; e.textContent = s; return e; }; if (r.me) li.className = 'me'; const nm = document.createElement('div'), nb = add('b', '', r.n); if (r.me) nb.append(add('em', '', 'You')); if (r.bot) nb.append(add('em', 'bot', 'Bot')); nm.append(nb, add('span', '', [TIERS[tierOf(r.p)][0], r.c, r.d ? `${r.d} deck${r.d > 1 ? 's' : ''}` : ''].filter(Boolean).join(', '))); li.append(add('i', '', i + 1), nm, add('strong', '', fmtN(r.p))); L.append(li); }
  if (above) { const p = document.createElement('p'); p.className = 'nextup'; p.textContent = `${fmtN(above.p - G.pts)} points behind ${above.n}. That is ${Math.ceil((above.p - G.pts + 1) / PTS.app)} coffee${above.p - G.pts + 1 > PTS.app ? 's' : ''} on the app.`; const o = B.querySelector('.nextup'); o ? o.replaceWith(p) : L.before(p); }
  $('#c-form').onsubmit = e => { e.preventDefault(); const n = cleanNick($('#c-nick').value); if (!n) { $('#c-nick').focus(); return; } G.nick = n; if (CL.db && CL.write) G.joined = true; $('#c-nick').blur(); store.set(); push(); SND.pop(); drawClub(); toast(G.joined ? `On the board as ${n}` : `Saved as ${n}`, `Number ${rankNow()} right now`); };
}
