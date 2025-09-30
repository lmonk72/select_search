<?php

namespace Drupal\select_search\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;

class SettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'select_search_settings_form';
  }

  protected function getEditableConfigNames(): array {
    return ['select_search.settings'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
  $config = $this->config('select_search.settings');

  $form['auto_enable_admin_forms'] = [
    '#type' => 'checkbox',
    '#title' => $this->t('Auto-enable on admin forms'),
    '#default_value' => $config->get('auto_enable_admin_forms') ?? TRUE,
    '#description' => $this->t('Automatically add Select Search to selects on admin routes.'),
  ];

  $form['default_fuzzy'] = [
    '#type' => 'checkbox',
    '#title' => $this->t('Use fuzzy search by default'),
    '#default_value' => $config->get('default_fuzzy') ?? FALSE,
    '#description' => $this->t('Uses Fuse.js to match approximate strings.'),
  ];

  $form['default_min_chars'] = [
    '#type' => 'number',
    '#title' => $this->t('Minimum characters before filtering'),
    '#default_value' => $config->get('default_min_chars') ?? 0,
    '#min' => 0,
    '#step' => 1,
  ];

  $form['default_placeholder'] = [
    '#type' => 'textfield',
    '#title' => $this->t('Search placeholder'),
    '#default_value' => $config->get('default_placeholder') ?? $this->t('Type to filter…'),
  ];

  $form['default_show_clear'] = [
    '#type' => 'checkbox',
    '#title' => $this->t('Show clear button'),
    '#default_value' => $config->get('default_show_clear') ?? TRUE,
  ];

  $form['default_show_no_matches'] = [
    '#type' => 'checkbox',
    '#title' => $this->t('Show “No matches” message'),
    '#default_value' => $config->get('default_show_no_matches') ?? TRUE,
  ];

  $form['default_debounce_ms'] = [
    '#type' => 'number',
    '#title' => $this->t('Debounce (ms)'),
    '#default_value' => $config->get('default_debounce_ms') ?? 120,
    '#min' => 0,
    '#step' => 10,
  ];

  $form['default_highlight'] = [
    '#type' => 'checkbox',
    '#title' => $this->t('Highlight matched text'),
    '#default_value' => $config->get('default_highlight') ?? TRUE,
  ];

  return parent::buildForm($form, $form_state);
}


  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->configFactory()->getEditable('select_search.settings')
      ->set('auto_enable_admin_forms', (bool) $form_state->getValue('auto_enable_admin_forms'))
      ->set('default_fuzzy', (bool) $form_state->getValue('default_fuzzy'))
      ->set('default_min_chars', (int) $form_state->getValue('default_min_chars'))
      ->set('default_placeholder', (string) $form_state->getValue('default_placeholder'))
      ->set('default_show_clear', (bool) $form_state->getValue('default_show_clear'))
      ->set('default_show_no_matches', (bool) $form_state->getValue('default_show_no_matches'))
      ->set('default_debounce_ms', (int) $form_state->getValue('default_debounce_ms'))
      ->set('default_highlight', (bool) $form_state->getValue('default_highlight'))
      ->save();

    parent::submitForm($form, $form_state);
  }

}
