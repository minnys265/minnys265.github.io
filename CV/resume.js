(function () {
    "use strict";

    // Visible slow fill: each bar takes this long to reach its percentage.
    var FILL_DURATION = 3000;
    var STAGGER = 120;
    var START_DELAY = 500;

    document.documentElement.classList.add("js-anim");

    function easeInOutSine(t) {
        return -(Math.cos(Math.PI * t) - 1) / 2;
    }

    function animateFill(bar) {
        var start = null;

        function step(now) {
            if (start === null) {
                start = now;
            }
            var progress = Math.min((now - start) / FILL_DURATION, 1);
            var current = easeInOutSine(progress) * bar.value;
            bar.fill.style.width = current + "%";
            bar.label.textContent = Math.round(current) + "%";
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                bar.fill.style.width = bar.value + "%";
                bar.label.textContent = bar.value + "%";
                bar.fill.classList.add("settled");
            }
        }

        bar.fill.style.width = "0%";
        bar.label.textContent = "0%";
        requestAnimationFrame(step);
    }

    function setup() {
        var tracks = Array.prototype.slice.call(document.querySelectorAll(".percent"));
        if (!tracks.length) {
            return;
        }

        var bars = tracks.map(function (track) {
            var fill = track.querySelector(".fill");
            if (!fill) {
                return null;
            }

            var value = parseInt(fill.getAttribute("data-percent"), 10) || 0;

            track.setAttribute("role", "progressbar");
            track.setAttribute("aria-valuemin", "0");
            track.setAttribute("aria-valuemax", "100");
            track.setAttribute("aria-valuenow", String(value));

            fill.style.width = "0%";

            var label = document.createElement("span");
            label.className = "pct";
            label.textContent = "0%";
            track.appendChild(label);

            return { track: track, fill: fill, label: label, value: value, done: false };
        }).filter(Boolean);

        function run(bar, delay) {
            if (bar.done) {
                return;
            }
            bar.done = true;
            setTimeout(function () {
                animateFill(bar);
            }, delay);
        }

        if (!("IntersectionObserver" in window)) {
            bars.forEach(function (bar, i) {
                run(bar, START_DELAY + i * STAGGER);
            });
            return;
        }

        var firstPass = true;
        var observer = new IntersectionObserver(function (entries) {
            var batch = entries.filter(function (entry) {
                return entry.isIntersecting;
            });
            var offset = firstPass ? START_DELAY : 0;
            firstPass = false;

            batch.forEach(function (entry, i) {
                var bar = bars.filter(function (b) {
                    return b.track === entry.target;
                })[0];
                if (bar) {
                    run(bar, offset + i * STAGGER);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });

        bars.forEach(function (bar) {
            observer.observe(bar.track);
        });
    }

    function completeAll() {
        Array.prototype.forEach.call(document.querySelectorAll(".percent"), function (track) {
            var fill = track.querySelector(".fill");
            var label = track.querySelector(".pct");
            var value = fill ? parseInt(fill.getAttribute("data-percent"), 10) || 0 : 0;
            if (fill) {
                fill.style.width = value + "%";
            }
            if (label) {
                label.textContent = value + "%";
            }
        });
    }

    window.addEventListener("beforeprint", completeAll);

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", setup);
    } else {
        setup();
    }
})();
