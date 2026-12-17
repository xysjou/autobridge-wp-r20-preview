/* AutoBridge Drive — minimal front-end behaviour */
(function () {
	'use strict';

	var menuToggle = document.querySelector('.menu-toggle');
	var nav = document.querySelector('.primary-nav');
	var searchToggle = document.querySelector('.search-toggle');
	var searchPanel = document.querySelector('.header-search');
	var header = document.querySelector('.site-header');

	if (menuToggle && nav) {
		menuToggle.addEventListener('click', function () {
			var isOpen = nav.classList.toggle('is-open');
			menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
			if (isOpen && searchPanel && !searchPanel.hidden) {
				searchPanel.hidden = true;
				if (searchToggle) {
					searchToggle.setAttribute('aria-expanded', 'false');
				}
			}
		});
	}

	if (searchToggle && searchPanel) {
		searchToggle.addEventListener('click', function () {
			var willOpen = searchPanel.hidden;
			searchPanel.hidden = !willOpen;
			searchToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
			if (willOpen) {
				if (nav) {
					nav.classList.remove('is-open');
				}
				if (menuToggle) {
					menuToggle.setAttribute('aria-expanded', 'false');
				}
				var field = searchPanel.querySelector('.search-field');
				if (field) {
					window.setTimeout(function () {
						field.focus();
					}, 60);
				}
			}
		});
	}

	document.addEventListener('keydown', function (event) {
		if (event.key !== 'Escape') {
			return;
		}
		if (nav && nav.classList.contains('is-open')) {
			nav.classList.remove('is-open');
			if (menuToggle) {
				menuToggle.setAttribute('aria-expanded', 'false');
				menuToggle.focus();
			}
		}
		if (searchPanel && !searchPanel.hidden) {
			searchPanel.hidden = true;
			if (searchToggle) {
				searchToggle.setAttribute('aria-expanded', 'false');
				searchToggle.focus();
			}
		}
	});

	if (header) {
		var onScroll = function () {
			if (window.scrollY > 8) {
				header.classList.add('is-scrolled');
			} else {
				header.classList.remove('is-scrolled');
			}
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
	}

	// Owner-approved WhatsApp handoff. Keep the visible form markup and button
	// styling; the browser opens WhatsApp in a new tab with the entered details.
	var whatsappNumber = '8618696848703';
	var fieldValue = function (form, name) {
		var field = form.elements.namedItem(name);
		return field ? String(field.value || '').trim() : '';
	};
	var openWhatsApp = function (message) {
		var url = 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message);
		var link = document.createElement('a');
		link.href = url;
		link.target = '_blank';
		link.rel = 'noopener noreferrer';
		link.style.display = 'none';
		document.body.appendChild(link);
		link.click();
		// Keep the anchor in the DOM for one tick; removing it immediately can
		// cancel the new-tab navigation in some browsers.
		window.setTimeout(function () {
			if (link.parentNode) {
				link.parentNode.removeChild(link);
			}
		}, 1000);
	};
	// The static review snapshot marks the document as a preview. Even if a
	// form node survives an older snapshot, never bind an outbound handoff.
	var abdPreviewMode = document.documentElement.hasAttribute('data-abd-preview');

	// R20-K11 preview mode: local WhatsApp message DEMO only.
	// Nothing is sent, submitted, stored, persisted, written to the URL or
	// reported anywhere; the dialog is purely local and closable.
	if (abdPreviewMode) {
		var demoForms = document.querySelectorAll('form[data-abd-preview-demo="1"]');
		Array.prototype.forEach.call(demoForms, function (form) {
			Array.prototype.forEach.call(form.querySelectorAll('[data-abd-demo-field]'), function (el) {
				el.disabled = false;
				el.removeAttribute('disabled');
			});
			Array.prototype.forEach.call(form.querySelectorAll('[data-abd-demo-submit]'), function (btn) {
				btn.disabled = false;
				btn.removeAttribute('disabled');
			});
			var dialog = form.querySelector('.abd-wa-demo');
			var msgEl = dialog ? dialog.querySelector('.abd-wa-demo__msg') : null;
			var errEl = dialog ? dialog.querySelector('.abd-wa-demo__err') : null;
			var closeBtn = dialog ? dialog.querySelector('.abd-wa-demo__close') : null;
			var requiredMsg = form.getAttribute('data-abd-demo-required') || 'Please complete the required fields.';
			var buildMessage = function () {
				var lines = [document.title];
				var isQuote = form.classList.contains('quote-form');
				var rows = isQuote ? form.querySelectorAll('tr') : form.querySelectorAll('.form-row');
				Array.prototype.forEach.call(rows, function (row) {
					var label = row.querySelector('label');
					var field = row.querySelector('input, select, textarea');
					if (!label || !field) { return; }
					var value = String(field.value || '').trim();
					if (field.tagName === 'SELECT' && field.options[field.selectedIndex]) {
						value = String(field.options[field.selectedIndex].text || '').trim();
					}
					if (value !== '') {
						lines.push(label.textContent.replace(/\s+/g, ' ').trim() + ': ' + value);
					}
				});
				lines.push(window.location.pathname);
				return lines.join('\n');
			};
			var closeDialog = function () {
				if (!dialog) { return; }
				dialog.hidden = true;
				if (msgEl) { msgEl.textContent = ''; }
				if (errEl) { errEl.hidden = true; }
				var submitBtn = form.querySelector('[data-abd-demo-submit]');
				if (submitBtn) { submitBtn.focus(); }
			};
			Array.prototype.forEach.call(form.querySelectorAll('[data-abd-demo-submit]'), function (btn) {
				btn.addEventListener('click', function (event) {
					event.preventDefault();
					var invalid = null;
					Array.prototype.forEach.call(form.querySelectorAll('[data-abd-demo-field]'), function (field) {
						if (invalid) { return; }
						if ((field.required && String(field.value || '').trim() === '') ||
							(field.willValidate && !field.checkValidity())) {
							invalid = field;
						}
					});
					if (invalid) {
						if (dialog) { dialog.hidden = false; if (msgEl) { msgEl.textContent = ''; } }
						if (errEl) { errEl.textContent = requiredMsg; errEl.hidden = false; }
						invalid.focus();
						return;
					}
					if (!dialog) { return; }
					if (msgEl) { msgEl.textContent = buildMessage(); }
					if (errEl) { errEl.hidden = true; }
					dialog.hidden = false;
					if (closeBtn) { closeBtn.focus(); }
				});
			});
			form.addEventListener('submit', function (event) { event.preventDefault(); });
			form.addEventListener('keydown', function (event) {
				if (event.key === 'Enter' && event.target && event.target.tagName !== 'TEXTAREA' && event.target.tagName !== 'BUTTON') {
					var submitBtn = form.querySelector('[data-abd-demo-submit]');
					if (submitBtn) { event.preventDefault(); submitBtn.click(); }
				}
			});
			if (closeBtn) { closeBtn.addEventListener('click', closeDialog); }
			if (dialog) {
				dialog.addEventListener('click', function (event) { if (event.target === dialog) { closeDialog(); } });
			}
			document.addEventListener('keydown', function (event) {
				if (event.key === 'Escape' && dialog && !dialog.hidden) { closeDialog(); }
			});
		});
	}
	var quoteForms = abdPreviewMode ? [] : document.querySelectorAll('.quote-form[data-whatsapp="1"]');
	Array.prototype.forEach.call(quoteForms, function (form) {
		form.addEventListener('submit', function (event) {
			event.preventDefault();
			var lines = ['New sourcing inquiry'];
			[['Name', 'name'], ['Quantity', 'quantity'], ['Brand', 'brand'], ['Model', 'model'], ['Country', 'country']].forEach(function (row) {
				var value = fieldValue(form, row[1]);
				if (value) { lines.push(row[0] + ': ' + value); }
			});
			var pageUrl = String(window.location.origin || '') + String(window.location.pathname || '');
			pageUrl = pageUrl.replace(/[?#].*$/, '');
			lines.push('Page: ' + pageUrl);
			openWhatsApp(lines.join('\n'));
		});
	});
	var contactForms = abdPreviewMode ? [] : document.querySelectorAll('.abd-contact-form[data-whatsapp="1"]');
	Array.prototype.forEach.call(contactForms, function (form) {
		form.addEventListener('submit', function (event) {
			event.preventDefault();
			var topicField = form.elements.namedItem('abd_topic');
			var topic = topicField && topicField.options[topicField.selectedIndex] ? topicField.options[topicField.selectedIndex].text : '';
			var lines = ['New contact message', 'Name: ' + fieldValue(form, 'abd_name'), 'Email: ' + fieldValue(form, 'abd_email'), 'Topic: ' + topic, '', fieldValue(form, 'abd_message')];
			openWhatsApp(lines.join('\n'));
		});
	});

})();
