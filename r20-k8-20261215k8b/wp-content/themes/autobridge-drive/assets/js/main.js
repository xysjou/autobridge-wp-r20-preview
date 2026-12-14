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
	var quoteForms = abdPreviewMode ? [] : document.querySelectorAll('.quote-form[data-whatsapp="1"]');
	Array.prototype.forEach.call(quoteForms, function (form) {
		form.addEventListener('submit', function (event) {
			event.preventDefault();
			var lines = ['New sourcing inquiry'];
			[['Name', 'name'], ['Quantity', 'quantity'], ['Brand', 'brand'], ['Model', 'model'], ['Country', 'country']].forEach(function (row) {
				var value = fieldValue(form, row[1]);
				if (value) { lines.push(row[0] + ': ' + value); }
			});
			lines.push('Page: ' + window.location.href);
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

// Scheme-B disclosure: reveal the full four-element credit record.
document.addEventListener('click', function (event) {
	var toggle = event.target.closest('.card-credit-toggle');
	if (!toggle) { return; }
	var panel = document.getElementById(toggle.getAttribute('aria-controls'));
	if (!panel) { return; }
	var willOpen = panel.hidden;
	panel.hidden = !willOpen;
	toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
});

})();
