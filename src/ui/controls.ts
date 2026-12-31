export const btn = (action: string, text: string, css = '', disabled = false, attr = '') =>
  `<button data-a="${action}" class="${css}" ${disabled ? 'disabled' : ''} ${attr}>${text}</button>`
export const go = (action: string, label: string, disabled = false) =>
  btn(action, label, 'go', disabled)
export const stat = (label: string, value: string | number) =>
  `<div><small>${label}</small><strong>${value}</strong></div>`
export const head = (tag: string, title: string, hint = '') =>
  `<div class="heading"><small>${tag}</small><h2>${title}</h2>${hint ? `<p>${hint}</p>` : ''}</div>`
export const row = (title: string, value: string | number = '') =>
  `<div class="row"><span>${title}</span><b>${value}</b></div>`
export const money = (n: number) => (n < 0 ? '−£' + Math.abs(n) : '£' + n)
export const sign = (n: number) => (n > 0 ? '+' : '') + money(n)
