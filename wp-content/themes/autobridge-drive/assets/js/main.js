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


})();
