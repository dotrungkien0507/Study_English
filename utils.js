import { AppState } from './state.js';

export function playAudio(text, lang = 'en-US') {
    if (AppState.audio.current) {
        AppState.audio.current.pause();
        AppState.audio.current.currentTime = 0;
    }
    const tl = lang === 'en-US' ? 'en' : 'vi';
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text)}`;
    
    AppState.audio.current = new Audio(url);
    AppState.audio.current.play().catch(error => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = lang;
            window.speechSynthesis.speak(utterance);
        }
    });
}

export function playTone(type) {
    if (!AppState.audio.ctx) return;
    const osc = AppState.audio.ctx.createOscillator();
    const gain = AppState.audio.ctx.createGain();
    osc.connect(gain);
    gain.connect(AppState.audio.ctx.destination);
    
    if (type === 'correct') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, AppState.audio.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, AppState.audio.ctx.currentTime + 0.5);
    } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, AppState.audio.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, AppState.audio.ctx.currentTime + 0.3);
    }
    osc.start();
    osc.stop(AppState.audio.ctx.currentTime + 0.5);
}

export function getBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

export function showConfirm(message, onConfirm) {
    let modal = document.getElementById('confirm-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'confirm-modal';
        modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 hidden px-4';
        modal.innerHTML = `
            <div class="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-sm w-full p-6 text-center transform transition-all scale-95 opacity-0 duration-200" id="confirm-modal-content">
                <div class="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </div>
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Xác nhận</h3>
                <p id="confirm-modal-text" class="text-gray-600 dark:text-gray-400 mb-6"></p>
                <div class="flex space-x-3">
                    <button id="confirm-modal-no" class="flex-1 py-2.5 rounded-lg font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">Không</button>
                    <button id="confirm-modal-yes" class="flex-1 py-2.5 rounded-lg font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors shadow-lg shadow-red-500/30">Có, Xóa ngay</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    const content = document.getElementById('confirm-modal-content');
    const text = document.getElementById('confirm-modal-text');
    text.textContent = message;
    modal.classList.remove('hidden');
    setTimeout(() => {
        content.classList.remove('scale-95', 'opacity-0');
        content.classList.add('scale-100', 'opacity-100');
    }, 10);
    const close = () => {
        content.classList.add('opacity-0');
        setTimeout(() => modal.classList.add('hidden'), 200);
    };
    document.getElementById('confirm-modal-no').onclick = close;
    document.getElementById('confirm-modal-yes').onclick = () => { close(); onConfirm(); };
}

export function showInputModal(title, placeholder, onConfirm, defaultValue = '') {
    let modal = document.getElementById('input-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'input-modal';
        modal.className = 'fixed inset-0 z-[110] flex items-center justify-center bg-black bg-opacity-50 hidden px-4';
        modal.innerHTML = `
            <div class="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-sm w-full p-6 transform transition-all scale-95 opacity-0 duration-200" id="input-modal-content">
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4" id="input-modal-title"></h3>
                <input type="text" id="input-modal-field" class="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white p-2 rounded-md mb-6 focus:outline-none focus:border-indigo-500" autocomplete="off">
                <div class="flex space-x-3">
                    <button id="input-modal-cancel" class="flex-1 py-2 rounded-lg font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 transition-colors">Hủy</button>
                    <button id="input-modal-submit" class="flex-1 py-2 rounded-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30">Thêm</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    const content = document.getElementById('input-modal-content');
    const titleEl = document.getElementById('input-modal-title');
    const inputEl = document.getElementById('input-modal-field');
    
    titleEl.textContent = title;
    inputEl.placeholder = placeholder;
    inputEl.value = defaultValue;
    
    modal.classList.remove('hidden');
    setTimeout(() => {
        content.classList.remove('scale-95', 'opacity-0');
        content.classList.add('scale-100', 'opacity-100');
        inputEl.focus();
    }, 10);

    const close = () => {
        content.classList.add('opacity-0');
        setTimeout(() => modal.classList.add('hidden'), 200);
    };

    const handleSubmit = () => {
        const val = inputEl.value.trim();
        if (val) {
            onConfirm(val);
            close();
        } else {
            // Thêm hiệu ứng rung nếu dữ liệu trống
            content.classList.add('animate-shake');
            inputEl.focus();
            // Xóa class sau khi animation kết thúc để có thể kích hoạt lại lần sau
            content.addEventListener('animationend', () => {
                content.classList.remove('animate-shake');
            }, { once: true });
        }
    };

    document.getElementById('input-modal-cancel').onclick = close;
    document.getElementById('input-modal-submit').onclick = handleSubmit;
    inputEl.onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); // Ngăn chặn hành vi mặc định
            handleSubmit();
        }
    };
}