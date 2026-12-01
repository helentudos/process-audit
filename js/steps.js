/*
 * Step navigation: Start → Describe → Questions → Report.
 * Shows one step at a time, checks the fields of the current step before moving on,
 * updates the progress indicator and announces the step for screen readers.
 * Nothing the visitor types is stored or sent anywhere: it lives only in the form.
 */
(function () {
  'use strict';

  var STEPS = ['start', 'describe', 'questions', 'report'];
  var PROCESS_MIN = 50;
  var PROCESS_MAX = 3000;

  var form = document.getElementById('audit-form');
  if (!form) return;

  var sections = {};
  STEPS.forEach(function (name) { sections[name] = form.querySelector('[data-step="' + name + '"]'); });
  var progressItems = document.querySelectorAll('.progress li');
  var status = document.getElementById('step-status');
  var processField = document.getElementById('process');
  var counter = document.getElementById('process-count');

  var current = 'start';
  // Field id → { key, vars } of the error shown, so it can be re-translated on language change
  var errors = {};

  function t(key, vars) {
    return window.i18nT ? window.i18nT(key, vars) : key;
  }

  /* ---------- Errors ---------- */

  function errorElement(field) {
    var ids = (field.getAttribute('aria-describedby') || '').split(/\s+/);
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.classList.contains('field-error')) return el;
    }
    return null;
  }

  function renderError(field) {
    var el = errorElement(field);
    var err = errors[field.id];
    if (!el) return;
    if (err) {
      el.textContent = t(err.key, err.vars);
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }

  function setError(field, key, vars) {
    errors[field.id] = { key: key, vars: vars };
    field.setAttribute('aria-invalid', 'true');
    renderError(field);
  }

  function clearError(field) {
    // Fields that share one error element (frequency number and period) clear it together
    var el = errorElement(field);
    form.querySelectorAll('[aria-describedby]').forEach(function (other) {
      if (other === field || (el && errorElement(other) === el)) {
        delete errors[other.id];
        other.removeAttribute('aria-invalid');
      }
    });
    if (el) { el.textContent = ''; el.hidden = true; }
  }

  /* ---------- Validation ---------- */

  function checkWholeNumber(field) {
    var min = Number(field.min);
    var max = Number(field.max);
    var raw = field.value.trim();
    var value = Number(raw);
    if (raw === '' || !Number.isInteger(value) || value < min || value > max) {
      setError(field, 'error.number', { min: min, max: max });
      return false;
    }
    return true;
  }

  function checkChoice(field) {
    if (!field.value) {
      setError(field, 'error.choose');
      return false;
    }
    return true;
  }

  function checkProcess(field) {
    var length = field.value.trim().length;
    if (length < PROCESS_MIN) {
      setError(field, 'error.processShort', { min: PROCESS_MIN, count: length });
      return false;
    }
    if (field.value.length > PROCESS_MAX) {
      setError(field, 'error.processLong', { max: PROCESS_MAX });
      return false;
    }
    return true;
  }

  var validators = {
    describe: [
      [processField, checkProcess],
      [document.getElementById('industry'), checkChoice],
      [document.getElementById('team-size'), checkChoice]
    ],
    questions: [
      [document.getElementById('freq-count'), checkWholeNumber],
      [document.getElementById('minutes'), checkWholeNumber],
      [document.getElementById('people'), checkWholeNumber]
    ]
  };

  /** Checks every field of a step; focuses the first invalid one. */
  function validateStep(name) {
    var firstInvalid = null;
    (validators[name] || []).forEach(function (pair) {
      clearError(pair[0]);
      if (!pair[1](pair[0]) && !firstInvalid) firstInvalid = pair[0];
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  /* ---------- Navigation ---------- */

  function announce() {
    var index = STEPS.indexOf(current);
    status.textContent = t('progress.status', {
      current: index + 1,
      total: STEPS.length,
      name: t('progress.' + current)
    });
  }

  function show(name, moveFocus) {
    current = name;
    var index = STEPS.indexOf(name);

    STEPS.forEach(function (step) {
      sections[step].classList.toggle('is-active', step === name);
    });
    progressItems.forEach(function (item, i) {
      item.classList.toggle('is-done', i < index);
      item.classList.toggle('is-current', i === index);
    });
    announce();

    if (moveFocus) {
      window.scrollTo(0, 0);
      var heading = sections[name].querySelector('.step-title');
      if (heading) heading.focus({ preventScroll: true });
    }
  }

  function go(target) {
    var from = STEPS.indexOf(current);
    var to = STEPS.indexOf(target);
    if (to === -1 || to === from) return;
    // Moving forward checks the current step; going back never blocks
    if (to > from && !validateStep(current)) return;
    show(target, true);
  }

  function restart() {
    form.reset();
    Object.keys(errors).forEach(function (id) { clearError(document.getElementById(id)); });
    updateCounter();
    show('start', true);
  }

  /* ---------- Character counter ---------- */

  function updateCounter() {
    counter.textContent = processField.value.length + ' / ' + PROCESS_MAX;
  }

  /* ---------- Events ---------- */

  form.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-go')) go(button.getAttribute('data-go'));
    else if (button.hasAttribute('data-restart')) restart();
  });

  // The form is never submitted; Enter in a number field acts as the step's main button
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  form.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' || event.target.type !== 'number') return;
    event.preventDefault();
    var next = sections[current].querySelector('.btn-primary[data-go]');
    if (next) go(next.getAttribute('data-go'));
  });

  // An error disappears as soon as the field is changed
  form.addEventListener('input', function (event) {
    if (event.target === processField) updateCounter();
    if (event.target.id && errors[event.target.id]) clearError(event.target);
  });
  form.addEventListener('change', function (event) {
    if (event.target.id && errors[event.target.id]) clearError(event.target);
  });

  // Re-translate the status and any visible errors when the language changes
  document.addEventListener('i18n:applied', function () {
    announce();
    Object.keys(errors).forEach(function (id) { renderError(document.getElementById(id)); });
  });

  updateCounter();
  show('start', false);
})();
