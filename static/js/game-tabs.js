document.addEventListener('DOMContentLoaded', () => {

    const tabs = document.querySelectorAll('.game-tab');

    const sections = document.querySelectorAll('.game-section');

    tabs.forEach((tab) => {

        tab.addEventListener('click', () => {

            const selectedGame = tab.dataset.gameTab;

            tabs.forEach((item) => {

                item.classList.remove('active');
                item.setAttribute('aria-pressed', 'false');

            });

            tab.classList.add('active');
            tab.setAttribute('aria-pressed', 'true');

            sections.forEach((section) => {

                section.hidden =
                    selectedGame !== 'all' &&
                    section.dataset.gameSection !== selectedGame;

            });

            if (window.sound) {
                window.sound?.playTabSwitch();
            }

        });

    });

});