/* Only the default fonts ship in index.html. Any other font is fetched the first time it is chosen
   (or when the font list is opened for preview), so a normal first visit downloads two families, not twenty. */
const Q = {
  classic: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  warm: 'Fraunces:opsz,wght@9..144,600;9..144,700&family=Nunito+Sans:wght@400;600;700',
  clear: 'Lexend:wght@500;600;700&family=Atkinson+Hyperlegible:wght@400;700',
  fresh: 'Sora:wght@600;700&family=DM+Sans:wght@400;500;700',
  menu: 'Playfair+Display:wght@600;700&family=Source+Sans+3:wght@400;600;700',
  office: 'Manrope:wght@600;700;800&family=Inter:wght@400;500;600;700',
  slant: null, // Nunito is already loaded
  bubble: 'Baloo+2:wght@600;700',
  note: 'Caveat:wght@600;700',
  diner: 'Lilita+One&family=Quicksand:wght@400;500;600;700',
  market: 'Archivo+Black&family=Barlow:wght@400;500;600;700',
  story: 'Young+Serif&family=Literata:wght@400;500;700',
};
const done = new Set();
export function loadFont(id) {
  try {
    const q = Q[id]; if (!q || done.has(id) || typeof document === 'undefined') return;
    done.add(id);
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + q + '&display=swap';
    document.head.appendChild(l);
  } catch (e) { /* offline or blocked: the fallback font is used */ }
}
export const loadAllFonts = () => Object.keys(Q).forEach(loadFont);
