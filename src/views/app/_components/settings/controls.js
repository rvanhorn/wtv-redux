import { icon } from '../../../../components/icons.js';
import { VIEW_ENTRIES } from '../../../../components/navbar.js';
import { ACCENT_OPTIONS } from '../../../../features/accent.js';
import { makeElement } from '../../../../utils/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Each layout as the boxes of its drawing: x, y, width, height, and corner radius.
const LAYOUT_DRAWINGS = {
  grid: [0, 1, 2].flatMap((x) => [0, 1].map((y) => [6 + x * 30, y * 30, 26, 18, 3])),
  compact: [0, 1, 2, 3, 4].flatMap((x) => [0, 1, 2].map((y) => [6 + x * 18, y * 20, 14, 12, 2])),
  list: [0, 1, 2].flatMap((y) => [
    [6, y * 20, 22, 14, 2],
    [34, 2 + y * 20, 44, 3, 1],
    [34, 8 + y * 20, 58, 3, 1],
  ]),
};

/** A name, a line of help, and the controls for it. `labelFor` makes the text a label of that control. */
export function settingRow(title, help, controls = [], { labelFor = '' } = {}) {
  const row = makeElement('div', 'whtv-setting');
  const text = makeElement(labelFor ? 'label' : 'div', 'whtv-setting-text');
  if (labelFor) text.htmlFor = labelFor;
  text.append(makeElement('span', 'whtv-setting-title', title));
  if (help) text.append(makeElement('span', 'whtv-setting-help', help));
  row.append(text);
  if (controls.length) {
    const slot = makeElement('div', 'whtv-setting-control');
    slot.append(...controls);
    row.append(slot);
  }
  return row;
}

/** A name above a picker that needs the full width. */
export function settingStack(titleId, title, picker) {
  const stack = makeElement('div', 'whtv-setting-stack');
  const heading = makeElement('span', 'whtv-setting-title', title);
  heading.id = titleId;
  picker.setAttribute('aria-labelledby', titleId);
  stack.append(heading, picker);
  return stack;
}

function radioOption(className, name, value, label, drawing) {
  const option = makeElement('label', className);
  const input = makeElement('input');
  input.type = 'radio';
  input.name = name;
  input.value = value;
  option.append(input, drawing, makeElement('span', '', label));
  return { option, input };
}

export function accentPicker() {
  const group = makeElement('div', 'whtv-accent-options');
  group.setAttribute('role', 'radiogroup');
  for (const { id, label, color, text } of ACCENT_OPTIONS) {
    const swatch = makeElement('span', 'whtv-accent-swatch');
    swatch.append(icon('check'));
    const { option, input } = radioOption('whtv-accent-option', 'whtv-setting-accent', id, label, swatch);
    option.style.setProperty('--swatch', color);
    option.style.setProperty('--swatch-text', text);
    input.dataset.preference = 'accent';
    group.append(option);
  }
  return group;
}

function layoutDrawing(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 98 56');
  svg.setAttribute('aria-hidden', 'true');
  for (const [x, y, width, height, rx] of LAYOUT_DRAWINGS[name]) {
    const box = document.createElementNS(SVG_NS, 'rect');
    for (const [key, value] of Object.entries({ x, y, width, height, rx })) box.setAttribute(key, value);
    svg.append(box);
  }
  return svg;
}

export function layoutPicker() {
  const group = makeElement('div', 'whtv-layout-options');
  group.setAttribute('role', 'radiogroup');
  for (const [value, label] of VIEW_ENTRIES) {
    const { option, input } = radioOption(
      'whtv-layout-option',
      'whtv-setting-view',
      value,
      label,
      layoutDrawing(value),
    );
    input.dataset.filter = 'view';
    group.append(option);
  }
  return group;
}

export function checkRadio(group, value) {
  group.querySelectorAll('input').forEach((input) => {
    input.checked = input.value === value;
  });
}

export function preferenceSwitch(id, name) {
  const input = makeElement('input', 'whtv-switch');
  input.type = 'checkbox';
  input.id = id;
  input.setAttribute('role', 'switch');
  input.dataset.preference = name;
  return input;
}

/**
 * A native select, so that its choices open over the edge of the window and as a phone's own picker.
 * `setting` names what it changes, as the `filter` or the `preference` it holds.
 */
export function settingSelect(id, setting, entries) {
  const select = makeElement('select', 'whtv-button');
  select.id = id;
  Object.assign(select.dataset, setting);
  for (const [value, label] of entries) select.append(new Option(label, value));
  const box = makeElement('span', 'whtv-setting-select');
  box.append(select, icon('down'));
  return { box, select };
}

export function externalLink(label, href, iconName, className = 'whtv-button') {
  const link = makeElement('a', className);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.append(icon(iconName), makeElement('span', '', label));
  return link;
}

export function keyCaps(keys) {
  const caps = makeElement('span', 'whtv-keys');
  caps.append(...keys.map((key) => makeElement('kbd', '', key)));
  return caps;
}
