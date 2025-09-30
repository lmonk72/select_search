<?php

namespace Drupal\select_search\Plugin\Field\FieldWidget;

use Drupal\Core\Field\FieldItemListInterface;
use Drupal\Core\Field\Plugin\Field\FieldWidget\OptionsSelectWidget;
use Drupal\Core\Form\FormStateInterface;

/**
 * Plugin implementation of the 'options_select_search' widget.
 *
 * @FieldWidget(
 *   id = "options_select_search",
 *   label = @Translation("Select (with search)"),
 *   field_types = {
 *     "list_string",
 *     "list_integer",
 *     "list_float"
 *   },
 *   multiple_values = TRUE
 * )
 */
class OptionsSelectSearchWidget extends OptionsSelectWidget {

  public static function defaultSettings() {
    return parent::defaultSettings() + [
      'fuzzy' => FALSE,
      'min_chars' => 0,
      'placeholder' => 'Type to filter…',
      'show_clear' => TRUE,
      'show_no_matches' => TRUE,
      'debounce_ms' => 120,
      'highlight' => TRUE,
    ];
  }

  public function settingsForm(array $form, FormStateInterface $form_state) {
    $elements = parent::settingsForm($form, $form_state);

    $elements['fuzzy'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Fuzzy search (Fuse.js)'),
      '#default_value' => $this->getSetting('fuzzy'),
    ];
    $elements['min_chars'] = [
      '#type' => 'number',
      '#title' => $this->t('Minimum characters before filtering'),
      '#default_value' => (int) $this->getSetting('min_chars'),
      '#min' => 0,
      '#step' => 1,
    ];
    $elements['placeholder'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Search placeholder'),
      '#default_value' => (string) $this->getSetting('placeholder'),
    ];
    $elements['show_clear'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Show clear button'),
      '#default_value' => (bool) $this->getSetting('show_clear'),
    ];
    $elements['show_no_matches'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Show “No matches” message'),
      '#default_value' => (bool) $this->getSetting('show_no_matches'),
    ];
    $elements['debounce_ms'] = [
      '#type' => 'number',
      '#title' => $this->t('Debounce (ms)'),
      '#default_value' => (int) $this->getSetting('debounce_ms'),
      '#min' => 0,
      '#step' => 10,
    ];
    $elements['highlight'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Highlight matched text'),
      '#default_value' => (bool) $this->getSetting('highlight'),
    ];

    return $elements;
  }

  public function formElement(FieldItemListInterface $items, $delta, array $element, array &$form, FormStateInterface $form_state) {
    $element = parent::formElement($items, $delta, $element, $form, $form_state);

    // Add our flags to the select element.
    $select = &$element['#options'] ? $element : $element;
    $element['#select_search'] = TRUE;
    $element['#select_search_fuzzy'] = (bool) $this->getSetting('fuzzy');
    $element['#select_search_min_chars'] = (int) $this->getSetting('min_chars');
    $element['#select_search_placeholder'] = (string) $this->getSetting('placeholder');
    $element['#select_search_show_clear'] = (bool) $this->getSetting('show_clear');
    $element['#select_search_show_no_matches'] = (bool) $this->getSetting('show_no_matches');
    $element['#select_search_debounce_ms'] = (int) $this->getSetting('debounce_ms');
    $element['#select_search_highlight'] = (bool) $this->getSetting('highlight');

    return $element;
  }

}
