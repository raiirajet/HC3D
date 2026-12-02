import { exampleHouseChoices, roomTemplates, rooms, template, templateChoices } from './core.js';
import { planExtents } from './studio-pro.js';
import './project-start.css';

const standardTemplates = [
  { id: 'empty', name: 'Leer' },
  { id: 'studio', name: 'Studio' },
  { id: 'apartment', name: 'Wohnung' },
  { id: 'family', name: 'Familienhaus' },
  { id: 'v18-reference', name: 'Referenzhaus V18 · 120 m² Grundfläche' },
];
const dimensions = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 1 });

export function projectsByRecentEdit(projects) {
  const edited = project => Number.isFinite(project.updated) ? project.updated : -Infinity;
  return [...projects].sort((a, b) => edited(b) - edited(a));
}

function previewTemplate(canvas, caption, type) {
  const project = template(type, 'Vorschau');
  const firstFloor = project.levels[0];
  const bounds = planExtents(firstFloor);
  const context = canvas.getContext('2d');
  context?.clearRect(0, 0, canvas.width, canvas.height);
  if (!bounds) {
    caption.textContent = 'Leerer Grundriss';
    return;
  }

  const width = bounds.x1 - bounds.x0;
  const depth = bounds.y1 - bounds.y0;
  const floors = project.levels.length;
  caption.textContent = `${firstFloor.name} · ${dimensions.format(width)} × ${dimensions.format(depth)} m · ${floors === 1 ? '1 Geschoss' : `${floors} Geschosse`}`;
  if (!context) return;

  const scale = Math.min((canvas.width - 42) / width, (canvas.height - 42) / depth);
  const style = getComputedStyle(canvas);
  context.save();
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(scale, scale);
  context.translate(-bounds.x0 - width / 2, -bounds.y0 - depth / 2);

  context.fillStyle = style.getPropertyValue('--project-preview-room').trim();
  for (const room of rooms(firstFloor)) {
    const [start, ...rest] = room.points;
    context.beginPath();
    context.moveTo(start.x, start.y);
    for (const point of rest) context.lineTo(point.x, point.y);
    context.closePath();
    context.fill();
  }

  context.fillStyle = style.getPropertyValue('--project-preview-furniture').trim();
  for (const item of firstFloor.objects) {
    context.save();
    context.translate(item.x, item.y);
    context.rotate(item.rotation * Math.PI / 180);
    context.fillRect(-item.width / 2, -item.depth / 2, item.width, item.depth);
    context.restore();
  }

  context.strokeStyle = style.getPropertyValue('--project-preview-wall').trim();
  context.lineWidth = 3 / scale;
  context.lineCap = 'round';
  context.beginPath();
  for (const wall of firstFloor.walls) {
    context.moveTo(wall.a.x, wall.a.y);
    context.lineTo(wall.b.x, wall.b.y);
  }
  context.stroke();
  context.restore();
}

export function showNewProjectDialog({ dialog, opener, onCreate }) {
  const modal = dialog('Neues Projekt', `
    <form id="newProjectForm" class="projectStartForm">
      <div class="projectStartFields">
        <label for="newProjectName">Projektname</label>
        <input id="newProjectName" value="Mein Haus" maxlength="100">
        <label for="newProjectTemplate">Vorlage</label>
        <select id="newProjectTemplate"></select>
      </div>
      <figure id="newProjectPreview" class="projectStartPreview">
        <canvas width="512" height="288" aria-hidden="true"></canvas>
        <figcaption aria-live="polite"></figcaption>
      </figure>
      <p id="newProjectError" class="projectStartError" role="alert" hidden></p>
      <div class="projectStartActions">
        <button id="newProjectCancel" type="button">Abbrechen</button>
        <button id="newProjectSubmit" class="primary" type="submit">Projekt erstellen</button>
      </div>
    </form>`);
  modal.classList.add('projectStartModal');
  const form = modal.querySelector('form');
  const panel = form.closest('[role="dialog"]');
  const name = form.querySelector('#newProjectName');
  const choices = form.querySelector('#newProjectTemplate');
  const canvas = form.querySelector('canvas');
  const caption = form.querySelector('figcaption');
  const error = form.querySelector('#newProjectError');
  const submit = form.querySelector('#newProjectSubmit');
  const groups = [
    ['Grundvorlagen', standardTemplates],
    ['Beispielhäuser', [{ id: 'homecraft-signature', name: 'HomeCraft Haus' }, ...exampleHouseChoices]],
    ['Hausvorlagen', templateChoices],
    ['Raumvorlagen', roomTemplates],
  ];
  for (const [label, templates] of groups) {
    const group = document.createElement('optgroup');
    group.label = label;
    for (const { id, name: title } of templates) {
      const option = new Option(title, id);
      option.dataset.template = id;
      group.append(option);
    }
    choices.append(group);
  }

  const updatePreview = () => previewTemplate(canvas, caption, choices.value);
  const close = () => {
    modal.remove();
    opener?.focus();
  };
  modal.querySelector('[data-close]').onclick = close;
  form.querySelector('#newProjectCancel').onclick = close;
  modal.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const buttons = panel.querySelectorAll('button:not(:disabled), input, select');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  choices.onchange = updatePreview;
  form.onsubmit = event => {
    event.preventDefault();
    submit.disabled = true;
    error.hidden = true;
    try {
      onCreate(template(choices.value, name.value.trim() || 'Mein Haus'));
      close();
    } catch (reason) {
      error.textContent = reason.message;
      error.hidden = false;
      submit.disabled = false;
      submit.focus();
    }
  };
  updatePreview();
  name.focus();
  name.select();
}
