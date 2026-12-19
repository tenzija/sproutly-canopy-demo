/* Motion data is a set of named animation groups plus cancellable number tweens.
 * State changes live in demo.js; this file only presents them. */
window.SproutlyMotion = (() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const groups = new Map();
  const numbers = new Map();
  const delays = new Set();
  const ease = {
    out: 'cubic-bezier(.22, 1, .36, 1)',
    in: 'cubic-bezier(.4, 0, 1, 1)',
    smooth: 'cubic-bezier(.65, 0, .35, 1)',
    spring: 'cubic-bezier(.2, 1.35, .4, 1)',
  };
  const supported = typeof Element.prototype.animate === 'function';
  const reduced = () => preference.matches || !supported;

  function animate(element, keyframes, options = {}) {
    if (!element || reduced()) return Promise.resolve();
    const { group = 'general', ...timing } = options;
    const animation = element.animate(keyframes, { duration: 420, easing: ease.out, fill: 'backwards', ...timing });
    if (!groups.has(group)) groups.set(group, new Set());
    const bucket = groups.get(group);
    bucket.add(animation);
    return animation.finished.catch(() => {}).finally(() => {
      bucket.delete(animation);
      if (!bucket.size && groups.get(group) === bucket) groups.delete(group);
    });
  }
  function cancel(group) {
    groups.get(group)?.forEach(animation => animation.cancel());
    groups.delete(group);
  }
  function cancelAll() {
    [...groups.keys()].forEach(cancel);
    [...numbers.values()].forEach(tween => tween.finish());
    [...delays].forEach(finish => finish());
  }
  function wait(duration) {
    if (reduced()) return Promise.resolve();
    return new Promise(resolve => {
      let timer;
      const finish = () => { clearTimeout(timer); delays.delete(finish); resolve(); };
      delays.add(finish);
      timer = setTimeout(finish, duration);
    });
  }
  function number(element, end, { from, duration = 720, decimals = 0, delay = 0 } = {}) {
    if (!element) return Promise.resolve();
    const existing = numbers.get(element);
    const startValue = from ?? existing?.value ?? Number(element.textContent.replace(/[^0-9.-]/g, ''));
    existing?.cancel();
    const format = value => value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    if (reduced() || !Number.isFinite(startValue) || startValue === end) { element.textContent = format(end); return Promise.resolve(); }
    return new Promise(resolve => {
      let frame;
      const start = performance.now() + delay;
      const tween = {
        value: startValue,
        cancel() { cancelAnimationFrame(frame); numbers.delete(element); resolve(); },
        finish() { cancelAnimationFrame(frame); element.textContent = format(end); numbers.delete(element); resolve(); },
      };
      numbers.set(element, tween);
      function tick(time) {
        const progress = Math.max(0, Math.min((time - start) / duration, 1));
        tween.value = startValue + (end - startValue) * (1 - (1 - progress) ** 4);
        element.textContent = format(tween.value);
        if (progress < 1) frame = requestAnimationFrame(tick); else tween.finish();
      }
      frame = requestAnimationFrame(tick);
    });
  }
  function stagger(elements, { group = 'entrance', distance = 16, delay = 0 } = {}) {
    return Promise.all([...elements].map((element, index) => animate(element,
      [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'translateY(0)' }],
      { group, duration: 580, delay: delay + Math.min(index * 45, 225) })));
  }
  function pulse(element, group = 'reward') {
    return animate(element, [{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: .35 }, { transform: 'scale(.99)', offset: .7 }, { transform: 'scale(1)' }], { group, duration: 480 });
  }
  async function flyXp(amount, origin, target, stillCurrent = () => true) {
    if (!target || reduced()) return;
    const end = target.getBoundingClientRect();
    const start = origin || end;
    const startX = start.left + start.width / 2;
    const startY = start.top + start.height / 2;
    const endX = end.left + end.width / 2;
    const endY = end.top + end.height / 2;
    const chip = document.createElement('span');
    chip.className = 'xp-flight';
    chip.setAttribute('aria-hidden', 'true');
    chip.textContent = `+${amount} XP`;
    document.body.append(chip);
    await animate(chip, [
      { opacity: 0, transform: `translate(${startX}px,${startY}px) translate(-50%,-50%) scale(.82)`, offset: 0 },
      { opacity: 1, transform: `translate(${startX - 12}px,${startY - 45}px) translate(-50%,-50%) scale(1.06)`, offset: .22 },
      { opacity: 1, transform: `translate(${endX - 24}px,${endY + 30}px) translate(-50%,-50%) scale(.82)`, offset: .8 },
      { opacity: 0, transform: `translate(${endX}px,${endY}px) translate(-50%,-50%) scale(.35)`, offset: 1 },
    ], { group: 'xp-flight', duration: 660, easing: ease.smooth });
    chip.remove();
    if (!stillCurrent()) return;
    target.classList.remove('xp-arrived');
    void target.offsetWidth;
    target.classList.add('xp-arrived');
    void pulse(target, 'xp-receive');
  }
  preference.addEventListener?.('change', () => {
    document.documentElement.classList.toggle('reduced-motion', preference.matches);
    if (preference.matches) {
      [...groups.values()].forEach(bucket => bucket.forEach(animation => { try { animation.finish(); } catch { animation.cancel(); } }));
      [...numbers.values()].forEach(tween => tween.finish());
      [...delays].forEach(finish => finish());
    }
  });
  document.documentElement.classList.add('motion-ready');
  document.documentElement.classList.toggle('reduced-motion', preference.matches);
  return { ease, reduced, animate, cancel, cancelAll, wait, number, stagger, pulse, flyXp };
})();
