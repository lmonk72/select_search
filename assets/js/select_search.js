(function (Drupal, once, drupalSettings) {
  'use strict';

  function debounce(fn, ms) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function makeId(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 9);
  }

  Drupal.behaviors.selectSearch = {
    attach(context) {
      const configs = drupalSettings.selectSearch || [];
      configs.forEach((cfg) => {
        const select = context.querySelector(cfg.selector);
        if (!select || !once('select-search', select).length) return;

        // Build a consistent array of options.
        const allOptions = Array.from(select.options).map((o, index) => {
          let label = o.text;
          
          // Special handling for job title field - make empty option truly blank
          if (select.name === 'field_job_title' && (o.value === '_none' || o.value === '')) {
            label = '';
          }
          
          return {
            value: o.value,
            label: label,
            disabled: o.disabled,
            index,
          };
        }).filter(o => o.value !== '' || select.options.length === 1); // keep empty option if it's the only one

        const useFuse = !!cfg.fuzzy && typeof window.Fuse === 'function';
        let fuse;
        if (useFuse) {
          fuse = new window.Fuse(allOptions, {
            keys: ['label'],
            threshold: 0.4,
            ignoreLocation: true,
            minMatchCharLength: 1
          });
        }

        // ====== COMBOBOX MODE ======
        if (cfg.combobox) {
          // Hide original select, keep for submission & states.
          select.classList.add('select-search__original-select');
          select.setAttribute('aria-hidden', 'true');
          select.style.position = 'absolute';
          select.style.left = '-9999px';

          // Wrapper
          const wrap = document.createElement('div');
          wrap.className = 'select-search__combo';
          select.parentNode.insertBefore(wrap, select);
          wrap.appendChild(select);

          // Input (combobox)
          const input = document.createElement('input');
          input.type = 'text';
          input.className = 'select-search__combo-input';
          input.setAttribute('role', 'combobox');
          input.setAttribute('aria-autocomplete', 'list');
          input.setAttribute('aria-expanded', 'false');
          input.setAttribute('aria-haspopup', 'listbox');
          input.setAttribute('placeholder', cfg.placeholder || 'Type to filter…');
          wrap.insertBefore(input, select);

          // Clear button
          let clearBtn = null;
          if (cfg.showClear) {
            clearBtn = document.createElement('button');
            clearBtn.type = 'button';
            clearBtn.className = 'select-search__clear';
            clearBtn.textContent = '×';
            clearBtn.setAttribute('aria-label', 'Clear');
            wrap.insertBefore(clearBtn, select);
          }

          // Listbox (popup)
          const listbox = document.createElement('div');
          listbox.className = 'select-search__listbox';
          listbox.setAttribute('role', 'listbox');
          listbox.hidden = true;
          wrap.appendChild(listbox);

          // No matches
          let noMatches = null;
          if (cfg.showNoMatches) {
            noMatches = document.createElement('div');
            noMatches.className = 'select-search__no-matches';
            noMatches.textContent = 'No matches';
            noMatches.hidden = true;
            wrap.appendChild(noMatches);
          }

          // Selected label (prefill input from select value)
          const current = select.value;
          if (current) {
            const found = allOptions.find(o => o.value === current);
            if (found) input.value = found.label;
          }

          // Helpers
          let activeIndex = -1;
          let filtered = allOptions.slice();

          function setExpanded(expanded) {
            input.setAttribute('aria-expanded', expanded ? 'true' : 'false');
            listbox.hidden = !expanded;
          }

          function renderList(items, query) {
            listbox.innerHTML = '';
            const rx = query && cfg.highlight ? new RegExp(`(${escapeRegExp(query)})`, 'ig') : null;

            items.forEach((item, i) => {
              const opt = document.createElement('div');
              opt.className = 'select-search__option';
              opt.setAttribute('role', 'option');
              opt.dataset.value = item.value;
              opt.dataset.index = String(item.index);
              if (item.disabled) {
                opt.setAttribute('aria-disabled', 'true');
                opt.classList.add('is-disabled');
              }
              let label = rx ? item.label.replace(rx, '<mark>$1</mark>') : item.label;
              
              // For empty labels, use a non-breaking space to prevent collapse
              if (label === '' || label === '&nbsp;') {
                label = '&nbsp;';
              }
              
              opt.innerHTML = label;
              listbox.appendChild(opt);
            });

            // Update "no matches"
            if (noMatches) {
              noMatches.hidden = items.length !== 0 || !query || (query.length < (cfg.minChars || 0));
            }
          }

          function filter(query) {
            const q = (query || '').trim();
            const doFilter = q.length >= (cfg.minChars || 0);
            if (!doFilter) {
              filtered = allOptions.slice();
            } else if (useFuse) {
              filtered = fuse.search(q).map(r => r.item);
            } else {
              const low = q.toLowerCase();
              filtered = allOptions.filter(i => i.label.toLowerCase().includes(low));
            }
            activeIndex = filtered.length ? 0 : -1;
            renderList(filtered, q);
            setExpanded(true);
            updateActiveDescendant();
          }

          function choose(item) {
            if (!item) return;
            // Set select value & dispatch change.
            select.value = item.value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            // Reflect label in input.
            input.value = item.label;
            // Close popup.
            setExpanded(false);
          }

          function currentItem() {
            if (activeIndex < 0 || activeIndex >= filtered.length) return null;
            return filtered[activeIndex];
          }

          function updateActiveDescendant() {
            // simple active styling
            Array.from(listbox.children).forEach((el, i) => {
              if (i === activeIndex) {
                el.classList.add('is-active');
                const id = el.id || makeId('opt');
                el.id = id;
                input.setAttribute('aria-activedescendant', id);
                // ensure visible
                el.scrollIntoView({ block: 'nearest' });
              } else {
                el.classList.remove('is-active');
              }
            });
          }

          // Wire events
          const runFilter = debounce(() => filter(input.value), cfg.debounceMs || 120);

          input.addEventListener('input', () => runFilter());
          input.addEventListener('focus', () => {
            // open with current filter
            filter(input.value);
          });
          input.addEventListener('keydown', (e) => {
            const open = input.getAttribute('aria-expanded') === 'true';
            switch (e.key) {
              case 'ArrowDown':
                e.preventDefault();
                if (!open) setExpanded(true);
                if (filtered.length) {
                  activeIndex = Math.min(activeIndex + 1, filtered.length - 1);
                  updateActiveDescendant();
                }
                break;
              case 'ArrowUp':
                e.preventDefault();
                if (filtered.length) {
                  activeIndex = Math.max(activeIndex - 1, 0);
                  updateActiveDescendant();
                }
                break;
              case 'Enter':
                if (open) {
                  e.preventDefault();
                  choose(currentItem());
                }
                break;
              case 'Escape':
                if (open) {
                  e.preventDefault();
                  setExpanded(false);
                }
                break;
            }
          });

          listbox.addEventListener('mousedown', (e) => {
            // Prevent input blur before we handle click.
            e.preventDefault();
          });

          listbox.addEventListener('click', (e) => {
            const optEl = e.target.closest('.select-search__option');
            if (!optEl) return;
            const idx = Array.from(listbox.children).indexOf(optEl);
            activeIndex = idx;
            updateActiveDescendant();
            choose(filtered[activeIndex]);
          });

          document.addEventListener('click', (e) => {
            if (!wrap.contains(e.target)) {
              setExpanded(false);
            }
          });

          if (clearBtn) {
            clearBtn.addEventListener('click', () => {
              input.value = '';
              filter('');
              input.focus();
            });
          }

          // Initial render: closed
          renderList(allOptions, '');
          setExpanded(false);
          return; // done for combobox mode
        }

        // ====== FALLBACK: inline filter native select ======
        // (previous implementation retained)
        const wrapper = document.createElement('div');
        wrapper.className = 'select-search__wrapper';
        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(select);

        const input = document.createElement('input');
        input.type = 'search';
        input.className = 'select-search__input';
        input.setAttribute('aria-controls', select.id);
        input.setAttribute('placeholder', cfg.placeholder || 'Type to filter…');
        wrapper.insertBefore(input, select);

        let clearBtn = null;
        if (cfg.showClear) {
          clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'select-search__clear';
          clearBtn.textContent = '×';
          clearBtn.setAttribute('aria-label', 'Clear filter');
          wrapper.insertBefore(clearBtn, select);
          clearBtn.addEventListener('click', () => {
            input.value = '';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.focus();
          });
        }

        let noMatches = null;
        if (cfg.showNoMatches) {
          noMatches = document.createElement('div');
          noMatches.className = 'select-search__no-matches';
          noMatches.textContent = 'No matches';
          noMatches.hidden = true;
          wrapper.appendChild(noMatches);
        }

        const originalLabels = new Map();
        Array.from(select.options).forEach((o) => originalLabels.set(o.value, o.text));

        function highlight(label, query) {
          if (!cfg.highlight || !query) return label;
          try {
            const rx = new RegExp(`(${escapeRegExp(query)})`, 'ig');
            return label.replace(rx, '<mark>$1</mark>');
          } catch {
            return label;
          }
        }

        function setOptionLabelHTML(opt, html) {
          opt.innerHTML = '';
          const span = document.createElement('span');
          span.innerHTML = html;
          opt.appendChild(span);
        }

        function restoreLabels() {
          Array.from(select.options).forEach((o) => o.text = originalLabels.get(o.value) || o.text);
        }

        function filterInline(query) {
          const q = (query || '').trim();
          const doFilter = q.length >= (cfg.minChars || 0);
          let matched = allOptions;

          if (doFilter) {
            if (useFuse) matched = fuse.search(q).map(r => r.item);
            else {
              const low = q.toLowerCase();
              matched = allOptions.filter(i => i.label.toLowerCase().includes(low));
            }
          }

          const set = new Set(matched.map(m => m.value));

          Array.from(select.options).forEach((o) => {
            o.hidden = !set.has(o.value);
            if (cfg.highlight) {
              if (set.has(o.value) && q) setOptionLabelHTML(o, highlight(o.text, q));
              else o.text = originalLabels.get(o.value) || o.text;
            }
          });

          if (noMatches) noMatches.hidden = matched.length !== 0 || !doFilter;
        }

        const runFilterInline = debounce(() => filterInline(input.value), cfg.debounceMs || 120);
        input.addEventListener('input', runFilterInline);
        input.addEventListener('search', runFilterInline);
      });
    }
  };
})(Drupal, once, drupalSettings);
