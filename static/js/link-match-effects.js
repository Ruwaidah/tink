class LinkMatchEffects {

    constructor() {

        this.layer =
            document.getElementById('connectionLayer');

        this.namespace =
            'http://www.w3.org/2000/svg';

    }


    createElement(type, attributes = {}) {

        const element = document.createElementNS(
            this.namespace,
            type
        );

        Object.entries(attributes).forEach(
            ([key, value]) => {

                element.setAttribute(key, value);

            }
        );

        return element;

    }


    getCenter(element) {

        const card = element.getBoundingClientRect();

        const layer =
            this.layer.getBoundingClientRect();

        return {

            x: card.left - layer.left + card.width / 2,

            y: card.top - layer.top + card.height / 2

        };

    }


    getColor(multiplier) {

        const colors = {

            1: '#40c4ff',

            2: '#c084fc',

            3: '#ffd740'

        };

        return colors[multiplier] || colors[1];

    }


    createLightning(start, end) {

        const segments = 14;

        const dx = end.x - start.x;
        const dy = end.y - start.y;

        const distance = Math.hypot(dx, dy) || 1;

        let path = `M ${start.x} ${start.y}`;

        for (let i = 1; i < segments; i++) {

            const progress = i / segments;

            const offset =
                (Math.random() - 0.5) * 24;

            const x =
                start.x + dx * progress
                - (dy / distance) * offset;

            const y =
                start.y + dy * progress
                + (dx / distance) * offset;

            path += ` L ${x} ${y}`;

        }

        path += ` L ${end.x} ${end.y}`;

        return path;

    }


    burst(group, position, color) {

        for (let i = 0; i < 14; i++) {

            const angle =
                Math.random() * Math.PI * 2;

            const distance =
                15 + Math.random() * 45;

            const particle = this.createElement(
                'circle',
                {
                    cx: position.x,
                    cy: position.y,
                    r: 1 + Math.random() * 2.5,
                    fill: color,
                    class: 'link-energy-particle'
                }
            );

            particle.style.setProperty(
                '--dx',
                `${Math.cos(angle) * distance}px`
            );

            particle.style.setProperty(
                '--dy',
                `${Math.sin(angle) * distance}px`
            );

            group.appendChild(particle);

        }

    }


    floatingPoints(
        group,
        start,
        end,
        points,
        color
    ) {

        const width = this.layer.clientWidth;

        const x = Math.max(
            42,
            Math.min(
                width - 42,
                (start.x + end.x) / 2
            )
        );

        const y = Math.max(
            45,
            (start.y + end.y) / 2
        );

        const text = this.createElement(
            'text',
            {
                x,
                y,
                fill: color,
                'text-anchor': 'middle',
                class: 'link-floating-points'
            }
        );

        text.textContent = `+${points}`;

        group.appendChild(text);

    }


    connect(
        firstElement,
        secondElement,
        points,
        multiplier
    ) {

        if (!this.layer) return;

        const start =
            this.getCenter(firstElement);

        const end =
            this.getCenter(secondElement);

        const color =
            this.getColor(multiplier);

        const group = this.createElement('g');

        const path =
            this.createLightning(start, end);


        // Outer electrical glow

        const glow = this.createElement(
            'path',
            {
                d: path,
                fill: 'none',
                stroke: color,
                'stroke-width': 8,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                pathLength: 1,
                class: 'link-lightning-glow'
            }
        );


        // Bright electrical core

        const core = this.createElement(
            'path',
            {
                d: path,
                fill: 'none',
                stroke: '#ffffff',
                'stroke-width': 2,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                pathLength: 1,
                class: 'link-lightning-core'
            }
        );


        group.appendChild(glow);
        group.appendChild(core);


        // Particle bursts

        this.burst(group, start, color);
        this.burst(group, end, color);


        // Floating reward

        this.floatingPoints(
            group,
            start,
            end,
            points,
            color
        );


        this.layer.appendChild(group);

        setTimeout(() => {

            group.remove();

        }, 950);

    }

    celebrate(overlay) {

        this.celebration?.remove();

        if (
            window.matchMedia(
                '(prefers-reduced-motion: reduce)'
            ).matches
        ) {
            return;
        }

        const container = document.createElement('div');

        container.className = 'link-victory-confetti';

        container.setAttribute('aria-hidden', 'true');

        this.celebration = container;

        const colors = [
            '#ffd740',
            '#40c4ff',
            '#c084fc',
            '#34d399',
            '#ffffff'
        ];

        for (let i = 0; i < 65; i++) {

            const particle = document.createElement('span');

            particle.className = 'link-confetti-piece';

            particle.style.left =
                `${Math.random() * 100}%`;

            particle.style.backgroundColor =
                colors[Math.floor(Math.random() * colors.length)];

            particle.style.setProperty(
                '--drift',
                `${Math.random() * 100 - 50}px`
            );

            particle.style.setProperty(
                '--fall',
                `${overlay.clientHeight + 24}px`
            );

            particle.style.setProperty(
                '--rotation',
                `${Math.random() * 1080 - 540}deg`
            );

            particle.style.animationDuration =
                `${1.2 + Math.random() * 0.8}s`;

            particle.style.animationDelay =
                `${Math.random() * 0.4}s`;

            container.appendChild(particle);

        }

        overlay.appendChild(container);

        setTimeout(() => {

            container.remove();

        }, 2500);

    }


    clear() {

        this.layer?.replaceChildren();

        this.celebration?.remove();

        this.celebration = null;

    }

}