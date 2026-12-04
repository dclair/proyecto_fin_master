(function () {
    'use strict';

    function initEventForm() {
        const eventForm = document.getElementById('eventForm');
        const isOnlineCheckbox = document.getElementById('id_is_online');
        const streamUrlInput = document.getElementById('id_stream_url');
        const titleInput = document.getElementById('id_title');
        const descInput = document.getElementById('id_description');
        const hobbySelect = document.getElementById('id_hobby');
        const locationInput = document.getElementById('id_location');
        const dateInput = document.getElementById('id_event_date');
        const maxParticipantsInput = document.getElementById('id_max_participants');
        const levelSelect = document.getElementById('id_level');

        function getFieldErrorEl(fieldName) {
            return document.getElementById(`error-${fieldName}`);
        }

        function getTinyMceContainer() {
            if (!descInput) return null;
            const group = descInput.closest('.hubs-input-group');
            return group ? group.querySelector('.tox-tinymce') : null;
        }

        function setFieldError(fieldName, message, controlEl) {
            const errorEl = getFieldErrorEl(fieldName);
            if (errorEl) {
                errorEl.textContent = message;
                errorEl.classList.add('d-block');
            }
            if (fieldName === 'hobby' && hobbySelect) {
                hobbySelect.classList.add('is-invalid');
                if (hobbySelect.tomselect && hobbySelect.tomselect.wrapper) {
                    hobbySelect.tomselect.wrapper.classList.add('is-invalid');
                }
            } else if (fieldName === 'description' && descInput) {
                descInput.classList.add('is-invalid');
                const tox = getTinyMceContainer();
                if (tox) tox.classList.add('is-invalid');
            } else if (controlEl) {
                controlEl.classList.add('is-invalid');
            }
        }

        function clearFieldError(fieldName, controlEl) {
            const errorEl = getFieldErrorEl(fieldName);
            if (errorEl) {
                errorEl.textContent = '';
                errorEl.classList.remove('d-block');
            }
            if (fieldName === 'hobby' && hobbySelect) {
                hobbySelect.classList.remove('is-invalid');
                if (hobbySelect.tomselect && hobbySelect.tomselect.wrapper) {
                    hobbySelect.tomselect.wrapper.classList.remove('is-invalid');
                }
            } else if (fieldName === 'description' && descInput) {
                descInput.classList.remove('is-invalid');
                const tox = getTinyMceContainer();
                if (tox) tox.classList.remove('is-invalid');
            } else if (controlEl) {
                controlEl.classList.remove('is-invalid');
            }
        }

        function clearAllErrors() {
            clearFieldError('title', titleInput);
            clearFieldError('description', descInput);
            clearFieldError('hobby', hobbySelect);
            clearFieldError('stream_url', streamUrlInput);
            clearFieldError('location', locationInput);
            clearFieldError('event_date', dateInput);
            clearFieldError('max_participants', maxParticipantsInput);
            clearFieldError('level', levelSelect);
        }

        function hasDescriptionContent() {
            if (!descInput) return true;
            const raw = descInput.value || '';
            const hasEditor = typeof tinymce !== 'undefined' && tinymce.get('id_description');
            if (!hasEditor) {
                return raw.trim().length > 0;
            }
            const tmp = document.createElement('div');
            tmp.innerHTML = raw;
            const plainText = (tmp.textContent || tmp.innerText || '').replace(/\u00a0/g, ' ').trim();
            const hasEmbeddedMedia = Boolean(tmp.querySelector('img, video, iframe, audio'));
            return plainText.length > 0 || hasEmbeddedMedia;
        }

        function activateSubmitSpinner() {
            const submitBtn = document.getElementById('submit-btn');
            if (!submitBtn) return;
            const spinner = document.getElementById('btn-spinner');
            const icon = document.getElementById('btn-icon');
            const text = document.getElementById('btn-text');

            submitBtn.disabled = true;
            if (spinner) spinner.classList.remove('d-none');
            if (icon) icon.classList.add('d-none');
            if (text) text.textContent = 'Procesando...';
        }

        function focusInvalidField(item) {
            if (!item) return;
            const { name, element } = item;
            const row = element ? element.closest('.mb-4') : null;
            if (row && typeof row.scrollIntoView === 'function') {
                row.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }

            if (name === 'hobby' && hobbySelect && hobbySelect.tomselect) {
                hobbySelect.tomselect.focus();
                return;
            }
            if (name === 'description' && typeof tinymce !== 'undefined' && tinymce.get('id_description')) {
                tinymce.get('id_description').focus();
                return;
            }
            if (element && typeof element.focus === 'function') {
                element.focus({ preventScroll: true });
            }
        }

        if (isOnlineCheckbox && streamUrlInput) {
            const containerRow = streamUrlInput.closest('.mb-4');
            function toggleStreamUrl() {
                if (isOnlineCheckbox.checked) {
                    containerRow.classList.remove('d-none');
                    clearFieldError('location', locationInput);
                } else {
                    containerRow.classList.add('d-none');
                    clearFieldError('stream_url', streamUrlInput);
                }
            }
            isOnlineCheckbox.addEventListener('change', toggleStreamUrl);
            toggleStreamUrl();
        }

        // Limpieza en vivo al corregir campos
        if (titleInput) titleInput.addEventListener('input', () => clearFieldError('title', titleInput));
        if (descInput) descInput.addEventListener('input', () => clearFieldError('description', descInput));
        if (hobbySelect) hobbySelect.addEventListener('change', () => clearFieldError('hobby', hobbySelect));
        if (streamUrlInput) streamUrlInput.addEventListener('input', () => clearFieldError('stream_url', streamUrlInput));
        if (locationInput) locationInput.addEventListener('input', () => {
            clearFieldError('location', locationInput);
            clearFieldError('stream_url', streamUrlInput);
        });
        if (dateInput) dateInput.addEventListener('input', () => clearFieldError('event_date', dateInput));
        if (maxParticipantsInput) maxParticipantsInput.addEventListener('input', () => clearFieldError('max_participants', maxParticipantsInput));
        if (levelSelect) levelSelect.addEventListener('change', () => clearFieldError('level', levelSelect));

        if (!eventForm) return;

        eventForm.addEventListener('submit', function (e) {
            if (typeof tinymce !== 'undefined') {
                tinymce.triggerSave();
            }

            clearAllErrors();
            let firstInvalid = null;

            function recordInvalid(name, message, element) {
                setFieldError(name, message, element);
                if (!firstInvalid) {
                    firstInvalid = { name, element };
                }
            }

            if (titleInput && !titleInput.value.trim()) {
                recordInvalid('title', 'Introduce un título para el evento.', titleInput);
            }

            if (descInput && !hasDescriptionContent()) {
                recordInvalid('description', 'Añade una descripción para el evento.', descInput);
            }

            if (hobbySelect && !hobbySelect.value.trim()) {
                recordInvalid('hobby', 'Selecciona una terapia para encuadrar el evento.', hobbySelect);
            }

            const isOnline = Boolean(isOnlineCheckbox && isOnlineCheckbox.checked);
            const streamUrlVal = streamUrlInput ? streamUrlInput.value.trim() : '';
            const locationVal = locationInput ? locationInput.value.trim() : '';

            if (isOnline && streamUrlVal && streamUrlInput && !streamUrlInput.checkValidity()) {
                recordInvalid('stream_url', 'Introduce una URL válida (por ejemplo, https://...).', streamUrlInput);
            }

            if (!isOnline && !locationVal) {
                recordInvalid('location', 'Debes especificar un lugar físico si el evento no es online.', locationInput);
            } else if (isOnline && !streamUrlVal && !locationVal) {
                recordInvalid('stream_url', 'Debes proveer al menos el enlace de transmisión o un lugar físico.', streamUrlInput);
            }

            if (dateInput && (!dateInput.value || !dateInput.checkValidity())) {
                recordInvalid('event_date', 'Selecciona una fecha y hora válidas para el evento.', dateInput);
            }

            if (maxParticipantsInput && (!maxParticipantsInput.value || !maxParticipantsInput.checkValidity() || Number(maxParticipantsInput.value) < 1)) {
                recordInvalid('max_participants', 'El aforo máximo debe ser al menos 1.', maxParticipantsInput);
            }

            if (levelSelect && !levelSelect.value) {
                recordInvalid('level', 'Selecciona el nivel de la actividad.', levelSelect);
            }

            if (firstInvalid) {
                e.preventDefault();
                e.stopPropagation();
                focusInvalidField(firstInvalid);
                return;
            }

            activateSubmitSpinner();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEventForm);
    } else {
        initEventForm();
    }
})();
