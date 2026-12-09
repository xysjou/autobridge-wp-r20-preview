/* AutoBridge Drive language wheel */
(function () {
	'use strict';

	var wheels = document.querySelectorAll('[data-language-wheel]');
	if (!wheels.length) {
		return;
	}

	var closeOthers = function (except) {
		wheels.forEach(function (wheel) {
			if (wheel !== except) {
				wheel.open = false;
			}
		});
	};

	wheels.forEach(function (wheel) {
		var trigger = wheel.querySelector('.language-wheel__trigger');
		var links = Array.prototype.slice.call(wheel.querySelectorAll('.language-wheel__link'));
		if (!trigger || !links.length) {
			return;
		}

		var sync = function () {
			trigger.setAttribute('aria-expanded', wheel.open ? 'true' : 'false');
		};

		sync();
		wheel.addEventListener('toggle', function () {
			sync();
			if (wheel.open) {
				closeOthers(wheel);
			}
		});

		document.addEventListener('click', function (event) {
			if (!wheel.contains(event.target)) {
				wheel.open = false;
			}
		});

		wheel.addEventListener('keydown', function (event) {
			if (event.key === 'Escape') {
				wheel.open = false;
				trigger.focus();
			}
		});

		// Rolling the pointer wheel over the trigger opens the list and moves
		// focus through the language options without navigating immediately.
		trigger.addEventListener('wheel', function (event) {
			if (Math.abs(event.deltaY) < 6) {
				return;
			}

			event.preventDefault();

			if (!wheel.open) {
				wheel.open = true;
				sync();
			}

			var currentIndex = links.findIndex(function (link) {
				return link.getAttribute('aria-current') === 'true';
			});
			var step = event.deltaY > 0 ? 1 : -1;
			var next = (currentIndex + step + links.length) % links.length;
			links[next].focus();
		}, { passive: false });
	});
})();
