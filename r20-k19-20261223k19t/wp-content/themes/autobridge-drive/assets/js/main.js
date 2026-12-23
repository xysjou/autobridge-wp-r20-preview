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
	// styling; after a form is successfully bound here the browser opens WhatsApp
	// in a new tab with the entered details. The server renders a neutral label
	// ("Submit inquiry" / "Submit message") and a neutral intro; they only switch
	// to the WhatsApp wording after the binding below completes. If JavaScript is
	// disabled, main.js fails to load or this binding throws, the page never
	// promises to open WhatsApp.
	var whatsappNumber = '8618696848703';
	var HANDOFF_WINDOW_MS = 1500;
	var fieldValue = function (form, name) {
		var field = form.elements.namedItem(name);
		return field ? String(field.value || '').trim() : '';
	};
	var buildHandoffUrl = function (message) {
		return 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message);
	};
	var bindWhatsAppForm = function (form, buildMessage) {
		if (form.getAttribute('data-abd-handoff')) {
			return;
		}
		var label = form.querySelector('[data-abd-label]');
		var labelWrap = form.querySelector('[data-abd-label-wa]');
		var introId = form.getAttribute('data-abd-intro-id');
		var intro = (introId ? document.getElementById(introId) : null) || form.querySelector('[data-abd-intro-wa]');
		var retry = form.querySelector('[data-abd-retry]');
		var retryLink = form.querySelector('[data-abd-retry-link]');
		var lastHandoffAt = 0;
		var lastRetryAt = 0;
		var requestId = 0;
		// Any edit, reset or cancel invalidates the previous retry URL/message.
		// The manual retry control is a real type=button so it stays reachable
		// by Tab and keyboard activation while visible; it never stores or reads
		// an old message. On edit the stale URL is removed but the control stays
		// available and rebuilds from the current fields at activation time.
		// Reset/cancel (and an empty required field on activation) withdraw it.
		var clearRetryUrl = function () {
			if (retryLink) {
				if (retryLink.tagName === 'A') { retryLink.removeAttribute('href'); }
				retryLink.removeAttribute('data-abd-url');
			}
			lastHandoffAt = 0;
			lastRetryAt = 0;
		};
		var invalidateRetry = function (hide) {
			requestId++;
			clearRetryUrl();
			if (hide && retry) { retry.hidden = true; }
		};
		var firstInvalidField = function () {
			var fields = form.querySelectorAll('input, select, textarea');
			for (var i = 0; i < fields.length; i++) {
				var field = fields[i];
				if (!field.required || field.disabled) {
					continue;
				}
				if (String(field.value || '').trim() === '') {
					return field;
				}
				if (field.willValidate && typeof field.checkValidity === 'function' && !field.checkValidity()) {
					return field;
				}
			}
			return null;
		};
		var openHandoff = function () {
			var current = ++requestId;
			var win = null;
			try {
				win = window.open('about:blank', '_blank');
			} catch (e) {
				win = null;
			}
			if (win) {
				try { win.opener = null; } catch (e) {}
			}
			var controller = new AbortController();
			var timer = window.setTimeout(function () { controller.abort(); }, 8000);
			var closeBlank = function () {
				try { if (win && !win.closed) { win.close(); } } catch (e) {}
			};
			window.fetch('/wp-admin/admin-ajax.php?action=abd_inquiry_status', {
				method: 'POST', mode: 'same-origin', credentials: 'same-origin', cache: 'no-store',
				referrerPolicy: 'no-referrer', redirect: 'error', signal: controller.signal
			}).then(function (response) {
				if (current !== requestId || firstInvalidField()) { closeBlank(); return; }
				if (response.status !== 204 || response.headers.get('X-ABD-Inquiry') !== 'enabled') {
					throw new Error('disabled');
				}
				var url = buildHandoffUrl(buildMessage());
				if (win && !win.closed) { win.location.replace(url); }
				else { window.location.assign(url); }
				showRetry();
			}).catch(function () {
				closeBlank();
				if (current === requestId) { showRetry(); }
			}).finally(function () { window.clearTimeout(timer); });
		};
		var showRetry = function () {
			if (retry && retryLink) {
				// A retry always rechecks permission. Do not persist a contact message in the DOM.
				retryLink.removeAttribute('href');
				retryLink.removeAttribute('data-abd-url');
				retry.hidden = false;
			}
		};
		var handoff = function (event) {
			if (event) {
				event.preventDefault();
			}
			var now = new Date().getTime();
			// One valid action triggers one handoff: ignore a second click or Enter
			// inside the short window; the form is never locked beyond it.
			if (now - lastHandoffAt < HANDOFF_WINDOW_MS) {
				return;
			}
			var invalid = firstInvalidField();
			if (invalid) {
				invalidateRetry(true);
				try { invalid.focus(); } catch (e) {}
				return;
			}
			lastHandoffAt = now;
			openHandoff();
		};
		var retryHandoff = function (event) {
			if (event) {
				event.preventDefault();
			}
			var now = new Date().getTime();
			if (now - lastRetryAt < 500) {
				return;
			}
			var invalid = firstInvalidField();
			if (invalid) {
				invalidateRetry(true);
				try { invalid.focus(); } catch (e) {}
				return;
			}
			lastRetryAt = now;
			// Rebuild from the CURRENT fields, never from a cached old URL.
			openHandoff();
		};
		form.addEventListener('submit', handoff);
		form.addEventListener('input', function () { invalidateRetry(false); }, true);
		form.addEventListener('change', function () { invalidateRetry(false); }, true);
		form.addEventListener('reset', function () {
			invalidateRetry(true);
			window.setTimeout(function () { invalidateRetry(true); }, 0);
		});
		form.addEventListener('click', function (event) {
			var target = event.target;
			if (target && target.closest && target.closest('button[type="reset"], input[type="reset"], [data-abd-cancel]')) {
				invalidateRetry(true);
				window.setTimeout(function () { invalidateRetry(true); }, 0);
			}
		});
		if (retryLink) {
			retryLink.addEventListener('click', retryHandoff);
		}
		if (intro && intro.getAttribute('data-abd-intro-wa')) {
			intro.textContent = intro.getAttribute('data-abd-intro-wa');
		}
		if (label && labelWrap && labelWrap.getAttribute('data-abd-label-wa')) {
			label.textContent = labelWrap.getAttribute('data-abd-label-wa');
		}
		form.setAttribute('data-abd-handoff', 'whatsapp');
	};
	// The static review snapshot and the dynamic preview both mark the document
	// as a preview. Never bind an outbound handoff, and prevent any surviving
	// non-demo form from submitting natively when JavaScript is enabled.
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
	if (abdPreviewMode) {
		var previewForms = document.querySelectorAll('.quote-form:not([data-abd-preview-demo="1"]), .abd-contact-form:not([data-abd-preview-demo="1"])');
		Array.prototype.forEach.call(previewForms, function (form) {
			form.setAttribute('data-abd-preview-disabled', '1');
			form.addEventListener('submit', function (event) { event.preventDefault(); });
		});
	}
	var quoteForms = abdPreviewMode ? [] : document.querySelectorAll('.quote-form[data-whatsapp="1"]');
	Array.prototype.forEach.call(quoteForms, function (form) {
		bindWhatsAppForm(form, function () {
			var lines = ['New sourcing inquiry'];
			[['Name', 'name'], ['Quantity', 'quantity'], ['Brand', 'brand'], ['Model', 'model'], ['Country', 'country']].forEach(function (row) {
				var value = fieldValue(form, row[1]);
				if (value) { lines.push(row[0] + ': ' + value); }
			});
			var pageUrl = String(window.location.origin || '') + String(window.location.pathname || '');
			pageUrl = pageUrl.replace(/[?#].*$/, '');
			lines.push('Page: ' + pageUrl);
			return lines.join('\n');
		});
	});
	var contactForms = abdPreviewMode ? [] : document.querySelectorAll('.abd-contact-form[data-whatsapp="1"]');
	Array.prototype.forEach.call(contactForms, function (form) {
		bindWhatsAppForm(form, function () {
			var topicField = form.elements.namedItem('abd_topic');
			var topic = topicField && topicField.options[topicField.selectedIndex] ? topicField.options[topicField.selectedIndex].text : '';
			var lines = ['New contact message', 'Name: ' + fieldValue(form, 'abd_name'), 'Email: ' + fieldValue(form, 'abd_email'), 'Topic: ' + topic, '', fieldValue(form, 'abd_message')];
			return lines.join('\n');
		});
	});

})();
