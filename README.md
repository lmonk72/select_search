# Select Search

**Select Search** is a lightweight Drupal 10/11 module that enhances `<select>` elements with a built-in search box.  
It is designed to make long option lists easier to use, both in the admin interface and on front-end forms.

---

## Features

- Adds a text input above select lists to filter options in real time.
- Two search modes:
  - **Substring search** (default, fast, no dependencies).
  - **Fuzzy search** (optional, powered by [Fuse.js]).
- Works with:
  - Core Form API selects (`#type => 'select'`).
  - Field widgets (via **Select (with search)** widget).
  - Views exposed filters.
- Optional “niceties”:
  - Clear button to reset search.
  - “No matches” message when filtering returns nothing.
  - Highlighting of matched text.
  - Debounced input for performance.
  - Optgroup support (groups hidden if all children hidden).
- Accessible: search box is linked to the select with ARIA attributes, keyboard navigation preserved.
- No-JS fallback: form still works normally without JavaScript.

---

## Installation

1. Place the module in `web/modules/custom/select_search`.
2. Enable the module:

   ```bash
   drush en select_search
   drush cr
   ```

3. (Optional) Download `fuse.min.js` (v6+) and place it into `select_search/assets/js/`  
   if you want fuzzy search support.

---

## Configuration

Navigate to:

```
Configuration → User interface → Select Search
```

Here you can set defaults:

- Auto-enable in admin forms
- Use fuzzy search by default
- Minimum characters before filtering
- Search placeholder text
- Show clear button
- Show “No matches” message
- Debounce delay (ms)
- Highlight matched text

A **Configure** link is also available on the Extend page.

---

## Usage

### 1. Form API (per element)

Opt-in with the `#select_search` property:

```php
$form['job_role'] = [
  '#type' => 'select',
  '#title' => t('Job role'),
  '#options' => $allowed_values,
  '#empty_option' => t('- Select -'),
  '#select_search' => TRUE,
  '#select_search_fuzzy' => TRUE, // Optional
  '#select_search_placeholder' => t('Search roles…'),
];
```

### 2. CSS class opt-in

```php
$form['job_role']['#attributes']['class'][] = 'select-search';
```

### 3. Views exposed filters

Add `select-search` class in a `hook_form_views_exposed_form_alter()`:

```php
function MYMODULE_form_views_exposed_form_alter(&$form, $form_state) {
  foreach ($form as &$el) {
    if (is_array($el) && ($el['#type'] ?? NULL) === 'select') {
      $el['#attributes']['class'][] = 'select-search';
    }
  }
}
```

### 4. Field widget (admin friendly)

- Go to **Structure → Content types → [Your type] → Manage form display**.
- For your *List (text)* / *List (integer)* field, change the widget to **Select (with search)**.
- Click the gear ⚙️ to adjust fuzzy search, min chars, placeholder, etc.

---

## Development notes

- The JavaScript uses a Drupal behavior to scan for selects marked for enhancement (`#select_search` or `.select-search`).
- Filtering is done by toggling `option.hidden` for performance.
- With highlighting enabled, option labels are re-rendered with `<mark>` tags around matched text.  
  If a theme strips HTML from `<option>`, disable highlighting.
- For large selects (thousands of options), use a debounce delay ≥120ms.

---

## Limitations

- `<select>` elements with extremely large option counts (10k+) may still be slow.
- Highlighting inside `<option>` may not render consistently in all browsers/themes.
- Does not replace advanced autocomplete widgets like [Chosen] or [Select2]; this is meant to be a **lightweight, native select enhancement**.

---

## License

GPL-2.0+ (same as Drupal core).

---

## Credits

- Concept & scaffolding: [Lawrence Monk]  
- Development: Custom Drupal module, powered by Drupal behaviors and Fuse.js (for fuzzy search).  
- Inspired by the need to make long select lists easier to use.

---

[Fuse.js]: https://fusejs.io/
[Chosen]: https://harvesthq.github.io/chosen/
[Select2]: https://select2.org/
