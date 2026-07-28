'use strict';

/*
 * baza_table.js - tiny dynamic table data binding lib
 * @version 0.4.0
 * @author Vitaliy (Vi+) Yermolenko
 */

class BazaTable {
  #tableEl;
  #template;
  #rowInstances = new Map();
  #tbody;
  #nextRowId = 0;
  #computed = {};   // {field: {deps:[...], calc:fn}}

  constructor(tableSelector, computed = {}, templateId = null) {
    this.#tableEl = document.querySelector(tableSelector);

    // Derive template id if not provided
    if (!templateId) {
      templateId = `tmpl-${this.#tableEl.id || tableSelector.replace(/^#/, '')}`;
    }

    this.#template = document.getElementById(templateId);
    if (!this.#tableEl || !this.#template) {
      console.error('BazaTable: table or template not found');
      return;
    }

    this.#computed = computed;
    this.#tbody = this.#tableEl.querySelector('tbody') ||
      this.#tableEl.appendChild(document.createElement('tbody'));
  }


  // public API
  size() { return this.#rowInstances.size; }

  getRowById(id) { return this.#rowInstances.get(id); }


  addRow(item) { return this.#addRow(item); }


  removeRow(id) {
    const baza = this.#rowInstances.get(id);
    if (!baza) return;

    const rowEl = document.querySelector(`[data-row-id="${baza.rowId}"]`);
    if (rowEl) rowEl.remove();
    this.#rowInstances.delete(id);

    if (this.#rowInstances.size === 0) this.#tableEl.classList.add('hidden');
    return baza;
  }


  setData(data) {
    this.#tbody.innerHTML = '';
    this.#rowInstances.clear();
    this.#tableEl.classList.toggle('hidden', !data || data.length === 0);
    data.forEach(item => this.#addRow(item));
  }


  // private
  #addRow(item) {
    const rowId = `baza-row-${++this.#nextRowId}`;
    const tr = document.createElement('tr');
    tr.setAttribute('data-row-id', rowId);
    tr.innerHTML = this.#template.innerHTML;

    // pre-fill with initial data
    tr.querySelectorAll('[baza-bind]').forEach(el => {
      const key = el.getAttribute('baza-bind');
      const val = item[key] ?? '';
      if (/INPUT|TEXTAREA|SELECT/i.test(el.tagName)) {
        el.value = val;
      } else {
        el.textContent = val;
      }
    });

    // compute derived fields
    Object.entries(this.#computed).forEach(([key, rule]) => {
      if (item[key] === undefined) item[key] = rule.calc(item);
      const el = tr.querySelector(`[baza-bind="${key}"]`);
      if (el) el.textContent = item[key];
    });

    this.#tbody.appendChild(tr);

    // create Baza instance for two-way binding
    const baza = new Baza(item, `[data-row-id="${rowId}"]`);
    baza.model.hidden = false;
    baza.rowEl = tr;
    baza.rowId = rowId;
    this.#rowInstances.set(item.id, baza);

    // auto-recalculate computed fields
    Object.entries(this.#computed).forEach(([targetKey, rule]) => {
      rule.deps.forEach(dep => baza.on(dep, () => {
        baza.model[targetKey] = rule.calc(baza.model);
      }));
    });

    return baza;
  }
}

window.BazaTable = BazaTable;
