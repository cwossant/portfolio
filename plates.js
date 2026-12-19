// Small ink illustrations for each project, enlarged in a native modal.
(() => {
  const plates = [
    ['GeoFlora', 'M32 55V27Q32 8 53 9Q55 32 32 32L47 15M32 43Q9 44 9 21Q32 19 32 43L15 27M17 55H47'],
    ['Portfolio Website', 'M32 18Q23 10 6 13V48Q22 45 32 53Q42 45 58 48V13Q42 10 32 18V53M12 23L25 25M12 30L25 32M39 25L52 23M39 32L52 30'],
    ['Todoink', 'M44 12H10V55H53V32M18 29L29 40L56 10M18 48H44'],
    ['Eventy', 'M9 15H55V54H9ZM9 25H55M20 9V20M44 9V20M19 34H24M30 34H35M41 34H46M19 43H24M30 43H35'],
    ['Cephra Queue System', 'M8 54H44M13 54V10H39V54M39 28Q46 28 46 39T55 39V19L48 12M28 18L19 32H31L23 45'],
    ['Ambag Plus', 'M32 39L14 22C5 10 23 3 32 16C41 3 59 10 50 22ZM5 38L17 34L35 42Q39 48 32 48L21 45M35 45L54 35Q64 35 55 43L33 56L5 49'],
  ];
  const dialog = document.createElement('dialog');
  dialog.className = 'plate-view';
  dialog.setAttribute('aria-labelledby', 'plate-title');
  dialog.innerHTML = '<form method="dialog"><button aria-label="Close illustration">×</button></form><small></small><figure></figure><h2 id="plate-title"></h2><p></p><div></div>';
  document.body.append(dialog);
  document.querySelectorAll('.showcase-card').forEach(card => {
    const name = card.querySelector('h3').textContent;
    const index = plates.findIndex(([title]) => title === name);
    if (index < 0) return;
    const button = document.createElement('button');
    button.className = 'plate';
    button.setAttribute('aria-label', 'Open ' + name + ' illustration');
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path pathLength="1" d="${plates[index][1]}"/></svg>`;
    button.addEventListener('click', () => {
      dialog.querySelector('small').textContent = 'Project illustration  /  0' + (index + 1);
      dialog.querySelector('figure').replaceChildren(button.firstChild.cloneNode(true));
      dialog.querySelector('h2').textContent = name;
      dialog.querySelector('p').textContent = card.querySelector('p').textContent.trim();
      dialog.querySelector('div').replaceChildren(...Array.from(card.querySelectorAll('a'), a => a.cloneNode(true)));
      dialog.showModal();
    });
    card.querySelector('.showcase-media').prepend(button);
  });
})();
