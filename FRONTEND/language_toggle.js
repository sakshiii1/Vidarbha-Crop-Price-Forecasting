document.addEventListener('DOMContentLoaded', () => {
    const languageToggle = document.getElementById('language-toggle');
    const langLabel = document.getElementById('lang-label');
    let translations = {};

    // Load translations
    fetch('translations.json')
        .then(response => response.json())
        .then(data => {
            translations = data;
            const savedLang = localStorage.getItem('preferredLanguage') || 'en';
            setLanguage(savedLang);
            if (savedLang === 'mr') {
                languageToggle.checked = true;
                langLabel.textContent = 'मराठी';
            }
        });

    languageToggle.addEventListener('change', () => {
        const lang = languageToggle.checked ? 'mr' : 'en';
        langLabel.textContent = languageToggle.checked ? 'मराठी' : 'English';
        setLanguage(lang);
        localStorage.setItem('preferredLanguage', lang);
        
        // Dispatch custom event for other scripts to react
        const event = new CustomEvent('languageChanged', { detail: { language: lang } });
        document.dispatchEvent(event);
    });

    function setLanguage(lang) {
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            if (translations[lang] && translations[lang][key]) {
                if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                    element.placeholder = translations[lang][key];
                } else if (element.tagName === 'SELECT') {
                    // For select elements, update the first disabled option
                    const firstOption = element.querySelector('option[disabled]');
                    if (firstOption) {
                        firstOption.textContent = translations[lang][key];
                    }
                } else {
                    // Check if it has icons inside
                    const icon = element.querySelector('i');
                    if (icon) {
                        element.innerHTML = `${icon.outerHTML} ${translations[lang][key]}`;
                    } else {
                        element.textContent = translations[lang][key];
                    }
                }
            }
        });

        // Special handling for dynamic elements or those with icons
        updateStaticWithIcons(lang);
    }

    function updateStaticWithIcons(lang) {
        // Title with icon
        const titleEl = document.querySelector('header h1');
        if (titleEl && translations[lang]['title']) {
            titleEl.innerHTML = `<i class="fas fa-seedling"></i> ${translations[lang]['title']}`;
        }
    }
});
