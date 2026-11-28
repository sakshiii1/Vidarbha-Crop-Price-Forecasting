document.addEventListener('DOMContentLoaded', () => {
    const chatBubble = document.getElementById('chat-bubble');
    const chatWindow = document.getElementById('chat-window');
    const closeChat = document.getElementById('close-chat');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const voiceBtn = document.getElementById('voice-btn');
    const chatMessages = document.getElementById('chat-messages');
    const optionBtns = document.querySelectorAll('.option-btn');

    // Speech Recognition Setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            chatInput.value = transcript;
            voiceBtn.classList.remove('recording');
            sendMessage();
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            voiceBtn.classList.remove('recording');
            if (event.error === 'not-allowed') {
                const currentLang = localStorage.getItem('preferredLanguage') || 'en';
                const errorMsg = currentLang === 'mr' ? 'व्हॉइस असिस्टंट वापरण्यासाठी मायक्रोफोन प्रवेश आवश्यक आहे.' : 'Microphone access is required to use voice assistant.';
                addMessage(errorMsg, 'bot');
            }
        };

        recognition.onend = () => {
            voiceBtn.classList.remove('recording');
        };
    }

    // Dispatch language change to other components
    function updateBotLanguage(lang) {
        // Update welcome message text
        const welcomeMsg = chatMessages.querySelector('.bot-message[data-i18n="vbot_welcome"]');
        if (welcomeMsg) {
            fetch('translations.json')
                .then(r => r.json())
                .then(trans => {
                    welcomeMsg.textContent = trans[lang]['vbot_welcome'];
                });
        }
        
        // Update input placeholder
        fetch('translations.json')
            .then(r => r.json())
            .then(trans => {
                chatInput.placeholder = trans[lang]['vbot_placeholder'];
            });
            
        // Update option buttons
        fetch('translations.json')
            .then(r => r.json())
            .then(trans => {
                optionBtns.forEach(btn => {
                    const optionKey = `vbot_option_${btn.getAttribute('data-option')}`;
                    if (trans[lang][optionKey]) {
                        btn.textContent = trans[lang][optionKey];
                    }
                });
            });
    }

    // Listen for language change event
    document.addEventListener('languageChanged', (e) => {
        const lang = e.detail.language;
        updateBotLanguage(lang);
    });

    // Handle initial language
    const initialLang = localStorage.getItem('preferredLanguage') || 'en';
    updateBotLanguage(initialLang);

    voiceBtn.addEventListener('click', () => {
        if (!recognition) {
            alert("Speech recognition not supported in this browser.");
            return;
        }
        const currentLang = localStorage.getItem('preferredLanguage') || 'en';
        recognition.lang = currentLang === 'mr' ? 'mr-IN' : 'en-US';
        
        if (voiceBtn.classList.contains('recording')) {
            recognition.stop();
        } else {
            voiceBtn.classList.add('recording');
            recognition.start();
        }
    });

    // Toggle chat window
    chatBubble.addEventListener('click', () => {
        chatWindow.classList.toggle('hidden');
        if (!chatWindow.classList.contains('hidden')) {
            chatInput.focus();
        }
    });

    closeChat.addEventListener('click', () => {
        chatWindow.classList.add('hidden');
    });

    // Handle option buttons
    optionBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const text = btn.textContent;
            handleUserMessage(text);
        });
    });

    // Handle send button
    sendBtn.addEventListener('click', () => {
        sendMessage();
    });

    // Handle enter key
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    function sendMessage() {
        const message = chatInput.value.trim();
        if (message) {
            handleUserMessage(message);
            chatInput.value = '';
        }
    }

    function handleUserMessage(message) {
        addMessage(message, 'user');
        const currentLang = localStorage.getItem('preferredLanguage') || 'en';
        
        fetch('http://127.0.0.1:5000/chatbot', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: message,
                lang: currentLang
            })
        })
        .then(response => response.json())
        .then(data => {
            addMessage(data.response, 'bot');
            speakText(data.response, currentLang);
        })
        .catch(error => {
            console.error('Error:', error);
            const errorMsg = currentLang === 'mr' ? 'क्षमस्व, काहीतरी चुकले.' : 'Sorry, something went wrong.';
            addMessage(errorMsg, 'bot');
        });
    }

    function addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message');
        messageDiv.classList.add(sender === 'user' ? 'user-message' : 'bot-message');
        messageDiv.textContent = text;
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function speakText(text, lang) {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = lang === 'mr' ? 'mr-IN' : 'en-US';
            
            // Try to find a Marathi voice if lang is 'mr'
            if (lang === 'mr') {
                const voices = window.speechSynthesis.getVoices();
                const marathiVoice = voices.find(v => v.lang === 'mr-IN' || v.lang.includes('mr'));
                if (marathiVoice) utterance.voice = marathiVoice;
            }
            
            window.speechSynthesis.speak(utterance);
        }
    }
});
