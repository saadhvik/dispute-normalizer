/** A spring with no bounce, as a CSS easing: 1 - (1 + wt)e^(-wt). */
export const SPRING = `linear(${Array.from({ length: 21 }, (_, i) => {
  const x = (i / 20) * 7.5;
  return i === 20 ? "1" : (1 - (1 + x) * Math.exp(-x)).toFixed(4);
}).join(", ")})`;

/** Time for each part of the reading, in ms. Marks light up one by one, then their quotes travel and are checked. */
export function plan(quotes: number, inferred: number) {
  const marks = Array.from({ length: quotes }, (_, i) => 260 + i * 260);
  const read = 260 + quotes * 260 + 100;
  const flights = Array.from({ length: quotes }, (_, i) => read + i * 200);
  const checked = quotes ? flights[quotes - 1] + FLIGHT : read;
  const fields = Array.from({ length: inferred }, (_, i) => checked - 160 + i * 70);
  const gate = checked + inferred * 70 + 60;
  return { marks, read, flights, fields, gate, reply: gate + 220, end: gate + 620 };
}
export const FLIGHT = 620;

export type Item = { id: string; group: string };
export type Place = { x: number; y: number };

/** Where every tile goes when a list is split into groups laid out in columns. */
export function arrange(items: Item[], groups: string[], width: number, columns: number, step: number, label: number) {
  const gap = 32;
  const columnWidth = (width - gap * (columns - 1)) / columns;
  const perRow = Math.max(1, Math.floor((columnWidth + step * 0.2) / step));
  const members = groups.map((g) => items.filter((i) => i.group === g));
  const places: Record<string, Place> = {};
  const labels: Record<string, Place> = {};
  let y = 0;
  for (let row = 0; row < groups.length; row += columns) {
    let tallest = 0;
    for (let c = 0; c < columns && row + c < groups.length; c++) {
      const x = c * (columnWidth + gap);
      labels[groups[row + c]] = { x, y };
      members[row + c].forEach((item, i) => {
        places[item.id] = { x: x + (i % perRow) * step, y: y + label + Math.floor(i / perRow) * step };
      });
      tallest = Math.max(tallest, Math.ceil(members[row + c].length / perRow));
    }
    y += label + tallest * step + 20;
  }
  return { places, labels, height: y - 20 };
}
