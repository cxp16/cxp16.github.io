// Sign Conrad. A signature pad with a deeply unqualified handwriting expert.
import { el, openOverlay, sfx } from '../ui.js';

export function open(app) {
  openOverlay({
    title: '✍️ Representation Agreement',
    label: 'Sign the representation agreement',
    render(body) {
      const canvas = el('canvas', { 'aria-label': 'Signature pad. Draw your signature with a finger or mouse.' });
      const wrap = el('div', { class: 'sig-wrap' }, canvas, el('div', { class: 'sig-line' }), el('div', { class: 'sig-x', text: '✕' }));
      const verdict = el('div', { class: 'sig-verdict', role: 'status', hidden: true });
      const submit = el('button', { class: 'btn btn-primary', type: 'button', text: 'Execute agreement', disabled: true });
      const clear = el('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear' });
      body.append(
        el('p', { class: 'sig-legal', text: 'I, the undersigned visitor, hereby retain Conrad H. Krueger as my agent for all matters including but not limited to: contracts, endorsements, pickup games, and the group chat. Sign below with your finger or mouse.' }),
        wrap, el('div', { class: 'row' }, submit, clear), verdict);

      const ctx = canvas.getContext('2d');
      let ink = 0, strokes = 0, drawing = false, last = null, minX = Infinity, maxX = -Infinity, turns = 0, lastAngle = null;
      const fit = () => {
        const r = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = r.width * dpr;
        canvas.height = r.height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1a2b6d';
        ctx.lineWidth = 2.6;
      };
      requestAnimationFrame(fit);
      const ro = new ResizeObserver(() => { fit(); reset(); });
      ro.observe(canvas);

      function reset() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ink = 0; strokes = 0; turns = 0; minX = Infinity; maxX = -Infinity; lastAngle = null;
        submit.disabled = true;
        verdict.hidden = true;
      }
      const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      canvas.addEventListener('pointerdown', (e) => {
        drawing = true;
        last = pos(e);
        strokes++;
        try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const p = pos(e);
        const dx = p.x - last.x, dy = p.y - last.y;
        const d = Math.hypot(dx, dy);
        if (d < 1) return;
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ink += d;
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        const a = Math.atan2(dy, dx);
        if (lastAngle != null && Math.abs(a - lastAngle) > 1.2) turns++;
        lastAngle = a;
        last = p;
        if (ink > 120) submit.disabled = false;
      });
      const end = () => { drawing = false; lastAngle = null; };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      clear.addEventListener('click', reset);

      submit.addEventListener('click', () => {
        const width = maxX - minX;
        const loopiness = turns / Math.max(1, ink / 100);
        let style;
        if (strokes >= 8) style = ['Ransom note', 'That\'s not a signature, that\'s a cry for help in cursive.'];
        else if (loopiness > 3) style = ['Doctor', 'Illegible. Medically illegible. Are you a physician? This is legally a prescription now.'];
        else if (width < 90) style = ['Witness protection', 'Tiny. Suspiciously tiny. Are you hiding from someone? (We won\'t tell. Privilege.)'];
        else if (ink > 1600) style = ['John Hancock', 'ENORMOUS. Confident. Slightly threatening. The ink cartridge filed for workers\' comp.'];
        else if (strokes === 1) style = ['One-take legend', 'Single stroke. No hesitation. Very "I\'ve signed a max contract before."'];
        else style = ['Respectable', 'Clean, legible, professional. Honestly kind of boring. Conrad respects it.'];
        verdict.hidden = false;
        verdict.replaceChildren(
          el('strong', { text: `Handwriting analysis: ${style[0]}. ` }), style[1],
          el('br'), el('br'),
          `Strokes: ${strokes} · Ink: ${Math.round(ink)} px · Binding in 0 of 50 states. Conrad will be in touch (he will not; it's a website).`);
        sfx('fanfare');
        app.progress.find('signed');
      });
      return () => ro.disconnect();
    },
  });
}
