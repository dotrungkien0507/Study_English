import { AppState, CONFIG } from './state.js';
import { ApiService } from './api.js';
import { playAudio, playTone, getBase64, showConfirm, showInputModal } from './utils.js';

const Templates = {
    flashcard(word) {
        const escapedEnglish = (word.english || '').replace(/'/g, "\\'");
        return `
            <div class="flip-card-inner">
                <div class="flip-card-front">
                    <div class="absolute top-2 right-2 flex space-x-2 z-10">
                        <button data-id="${word.id}" class="btn-edit-word bg-white dark:bg-gray-700 bg-opacity-80 hover:bg-blue-500 dark:hover:bg-blue-600 hover:text-white text-blue-500 dark:text-blue-400 rounded-full w-8 h-8 flex items-center justify-center shadow transition-colors pointer-events-auto" title="Chỉnh sửa">✏️</button>
                        <button data-id="${word.id}" class="btn-delete-word bg-white dark:bg-gray-700 bg-opacity-80 hover:bg-red-500 dark:hover:bg-red-600 hover:text-white text-red-500 dark:text-red-400 rounded-full w-8 h-8 flex items-center justify-center shadow transition-colors pointer-events-auto" title="Xóa từ vựng">🗑️</button>
                    </div>
                    <img src="${word.image}" alt="${word.english}" class="h-32 w-full object-cover rounded mb-2">
                    <h3 class="text-xl font-bold text-indigo-600 dark:text-indigo-400">${word.english}</h3>
                    <p class="text-gray-500 dark:text-gray-400">${word.phonetic}</p>
                </div>
                <div class="flip-card-back">
                    <button data-audio="${escapedEnglish}" class="btn-replay-audio absolute top-2 right-2 bg-white dark:bg-gray-700 bg-opacity-80 hover:bg-indigo-100 dark:hover:bg-gray-600 text-indigo-600 dark:text-indigo-400 rounded-full w-8 h-8 flex items-center justify-center shadow transition-colors z-10" title="Nghe lại tiếng Anh">🔊</button>
                    <h3 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">${word.vietnamese}</h3>
                    ${word.example ? `<p class="text-sm italic text-gray-600 dark:text-gray-400 text-center px-2">VD: ${word.example}</p>` : ''}
                    <div class="mt-4 text-xs font-semibold bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-300 px-2 py-1 rounded">
                        ${word.topic} - ${word.lesson}
                    </div>
                </div>
            </div>
        `;
    }
};

// --- HELPER UI ---
function closeSidebar() {
    sidebar?.classList.add('-translate-x-full');
    sidebarOverlay?.classList.add('hidden');
}

async function finalizeAuth(username) {
    localStorage.setItem('study_english_user', username.toLowerCase());
    AppState.user = username.toLowerCase();
    showApp();
    await loadUserInfo();
    await loadUserData();
    closeSidebar();
}

// Sidebar Elements
const btnMenu = document.getElementById('btn-menu');
const btnCloseMenu = document.getElementById('btn-close-menu');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const avatarContainer = document.getElementById('avatar-container');
const sidebarAvatar = document.getElementById('sidebar-avatar');
const avatarInput = document.getElementById('avatar-input');
const sidebarUsername = document.getElementById('sidebar-username');
const btnToggleTheme = document.getElementById('btn-toggle-theme');

// Elements
const tabLearn = document.getElementById('tab-learn');
const tabPractice = document.getElementById('tab-practice');
const sectionLearn = document.getElementById('learn-section');
const sectionPractice = document.getElementById('practice-section');
const filterTopic = document.getElementById('filter-topic');
const filterLesson = document.getElementById('filter-lesson');
const sortCards = document.getElementById('sort-cards');
const searchInput = document.getElementById('search-input');
const flashcardContainer = document.getElementById('flashcard-container');
const btnShuffle = document.getElementById('btn-shuffle');

// Add Word Elements
const tabAdd = document.getElementById('tab-add');
const sectionAdd = document.getElementById('add-section');
const addEnglish = document.getElementById('add-english');
const addVietnamese = document.getElementById('add-vietnamese');
const addTopic = document.getElementById('add-topic');
const addLesson = document.getElementById('add-lesson');
const addPhonetic = document.getElementById('add-phonetic');
const addImage = document.getElementById('add-image');
const addImagePreview = document.getElementById('add-image-preview');
const addExample = document.getElementById('add-example');
const btnSaveWord = document.getElementById('btn-save-word');
const addFeedback = document.getElementById('add-feedback');

// Practice Elements
const practiceMode = document.getElementById('practice-mode');
const practiceContent = document.getElementById('practice-content');
const practiceAnswer = document.getElementById('practice-answer');
const btnSubmit = document.getElementById('btn-submit');
const practiceFeedback = document.getElementById('practice-feedback');
const scoreDisplay = document.getElementById('score-display');
const timeDisplay = document.getElementById('time-display');
const btnRestart = document.getElementById('btn-restart');

// Auth Elements
const authSection = document.getElementById('auth-section');
const appContainer = document.getElementById('app-container');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginUsernameInput = document.getElementById('login-username');
const loginPasswordInput = document.getElementById('login-password');
const btnLoginSubmit = document.getElementById('btn-login-submit');
const loginFeedback = document.getElementById('login-feedback');
const toggleToRegister = document.getElementById('toggle-to-register');

const regUsernameInput = document.getElementById('reg-username');
const regPasswordInput = document.getElementById('reg-password');
const regFullnameInput = document.getElementById('reg-fullname');
const regEmailInput = document.getElementById('reg-email');
const btnRegisterSubmit = document.getElementById('btn-register-submit');
const registerFeedback = document.getElementById('register-feedback');
const toggleToLogin = document.getElementById('toggle-to-login');

const btnLogout = document.getElementById('btn-logout');
const navUsername = document.getElementById('nav-username');

// Edit Elements
const editModal = document.getElementById('edit-modal');
const editId = document.getElementById('edit-id');
const editEnglish = document.getElementById('edit-english');
const editVietnamese = document.getElementById('edit-vietnamese');
const editTopic = document.getElementById('edit-topic');
const editLesson = document.getElementById('edit-lesson');
const editPhonetic = document.getElementById('edit-phonetic');
const editImage = document.getElementById('edit-image');
const editImagePreview = document.getElementById('edit-image-preview');
const editExample = document.getElementById('edit-example');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const btnSaveEdit = document.getElementById('btn-save-edit');
const editFeedback = document.getElementById('edit-feedback');

// Statistics Elements
const tabStats = document.getElementById('tab-stats');
const sectionStats = document.getElementById('stats-section');
const statTotalWords = document.getElementById('stat-total-words');
const statTotalTopics = document.getElementById('stat-total-topics');
const statTotalLessons = document.getElementById('stat-total-lessons');
const statsChartCanvas = document.getElementById('stats-chart');
let chartInstance = null;

// Change Password Elements
const btnChangePasswordNav = document.getElementById('btn-change-password');
const cpModal = document.getElementById('cp-modal');
const cpOldPassword = document.getElementById('cp-old-password');
const cpNewPassword = document.getElementById('cp-new-password');
const btnCancelCp = document.getElementById('btn-cancel-cp');
const btnSaveCp = document.getElementById('btn-save-cp');
const cpFeedback = document.getElementById('cp-feedback');

// Init
async function init() {
    // Apply Theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
        if (btnToggleTheme) btnToggleTheme.innerHTML = '☀️ Chế độ ban ngày';
    }

    setupEventListeners();
    const savedUser = localStorage.getItem('study_english_user');
    if (savedUser) {
        AppState.user = savedUser;
        showApp();
        await loadUserInfo();
        await loadUserData();
    } else {
        showAuth();
    }
}

function showAuth() {
    authSection.classList.remove('hidden');
    authSection.classList.add('flex');
    appContainer.classList.add('hidden');
}

function showApp() {
    authSection.classList.add('hidden');
    authSection.classList.remove('flex');
    appContainer.classList.remove('hidden');
    navUsername.textContent = `(${AppState.user})`;
}

async function loadUserInfo() {
    try {
        const response = await fetch(`/api/user_info?username=${AppState.user}`);
        if (response.ok) {
            const data = await response.json();
            sidebarAvatar.src = data.avatar;
            sidebarUsername.textContent = data.fullName;
        }
    } catch (e) {
        console.error(e);
    }
}

async function loadUserData() {
    try {
        const data = await ApiService.fetchData(AppState.user);
        AppState.vocab = data.vocabulary || [];
        populateFilters();
        handleFilter();
    } catch (error) {
        console.error("Lỗi tải dữ liệu", error);
        alert("Phiên đăng nhập bị lỗi hoặc dữ liệu không tồn tại. Vui lòng đăng nhập lại!");
        handleLogout();
    }
}

async function handleLogin() {
    const username = loginUsernameInput.value.trim();
    const password = loginPasswordInput.value.trim();
    if (!username || !password) {
        loginFeedback.textContent = 'Vui lòng nhập tài khoản và mật khẩu!';
        return;
    }
    
    try {
        const result = await ApiService.login({ username, password });
        if (result.success) {
            loginFeedback.textContent = '';
            loginUsernameInput.value = '';
            loginPasswordInput.value = '';
            await finalizeAuth(username);
        }
    } catch (error) {
        loginFeedback.textContent = error.message;
    }
}

async function handleRegister() {
    const username = regUsernameInput.value.trim();
    const password = regPasswordInput.value.trim();
    const fullName = regFullnameInput.value.trim();
    const email = regEmailInput.value.trim();

    if (!username || !password) {
        registerFeedback.textContent = 'Vui lòng nhập Tên đăng nhập và Mật khẩu!';
        return;
    }
    
    try {
        const result = await ApiService.register({ username, password, fullName, email });
        if (result.success) {
            registerFeedback.textContent = '';
            regUsernameInput.value = '';
            regPasswordInput.value = '';
            regFullnameInput.value = '';
            regEmailInput.value = '';
            await finalizeAuth(username);
        }
    } catch (error) {
        registerFeedback.textContent = error.message;
    }
}

function handleLogout() {
    localStorage.removeItem('study_english_user');
    AppState.user = null;
    AppState.vocab = [];
    AppState.displayVocab = [];
    flashcardContainer.innerHTML = '';
    showAuth();
    closeSidebar();
}

function unlockSpeech() {
    if (!AppState.audio.speechUnlocked && 'speechSynthesis' in window) {
        const silentUtterance = new SpeechSynthesisUtterance('');
        window.speechSynthesis.speak(silentUtterance);
        AppState.audio.speechUnlocked = true;
    }
    if (!AppState.audio.ctx) {
        AppState.audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } else if (AppState.audio.ctx.state === 'suspended') {
        AppState.audio.ctx.resume();
    }
}

function setupEventListeners() {
    // Lắng nghe sự kiện chạm/click đầu tiên trên toàn màn hình để mở khóa
    document.body.addEventListener('click', unlockSpeech, { once: true });
    document.body.addEventListener('touchstart', unlockSpeech, { once: true });

    // Sidebar
    btnMenu.addEventListener('click', () => {
        sidebar.classList.remove('-translate-x-full');
        sidebarOverlay.classList.remove('hidden');
    });
    btnCloseMenu.addEventListener('click', closeSidebar);
    sidebarOverlay.addEventListener('click', closeSidebar);
    
    // Avatar upload
    avatarContainer.addEventListener('click', () => avatarInput.click());
    avatarInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const base64 = await getBase64(file);
        
        try {
            const data = await ApiService.changeAvatar({ username: AppState.user, avatar: base64 });
            if (data.success) {
                sidebarAvatar.src = data.avatar;
                alert('Cập nhật ảnh đại diện thành công!');
            }
        } catch (error) {
            alert(error.message);
        }
        avatarInput.value = '';
    });

    // Hàm gọi AI nhận diện ảnh
    const performAiSuggestion = async (base64, targetInput, feedbackEl) => {
        if (!base64) return;
        const originalFeedback = feedbackEl.textContent;
        const originalClass = feedbackEl.className;
        
        feedbackEl.textContent = '🤖 AI đang nhận diện ảnh...';
        feedbackEl.className = 'mt-4 text-center font-semibold text-indigo-500 text-sm';

        try {
            const result = await ApiService.analyzeImage({ image: base64 });
            if (result.word && !targetInput.value.trim()) {
                targetInput.value = result.word;
                feedbackEl.textContent = `✅ AI gợi ý từ: "${result.word}"`;
                feedbackEl.className = 'mt-4 text-center font-semibold text-green-600 text-sm';
            } else {
                feedbackEl.textContent = originalFeedback;
                feedbackEl.className = originalClass;
            }
        } catch (error) {
            console.error("AI Suggestion failed", error);
            feedbackEl.textContent = originalFeedback;
            feedbackEl.className = originalClass;
        }
    };

    // Hiển thị Preview khi chọn file ảnh thủ công
    addImage.addEventListener('change', async () => {
        if (addImage.files[0]) {
            const base64 = await getBase64(addImage.files[0]);
            addImagePreview.src = base64;
            addImagePreview.classList.remove('hidden');
            performAiSuggestion(base64, addEnglish, addFeedback);
        } else {
            addImagePreview.classList.add('hidden');
        }
    });

    editImage.addEventListener('change', async () => {
        if (editImage.files[0]) {
            const base64 = await getBase64(editImage.files[0]);
            editImagePreview.src = base64;
            editImagePreview.classList.remove('hidden');
            performAiSuggestion(base64, editEnglish, editFeedback);
        } else {
            const oldImg = editId.dataset.oldImage;
            editImagePreview.src = oldImg || '';
            editImagePreview.classList.toggle('hidden', !oldImg);
        }
    });

    // Logic Kéo thả ảnh (Drag and Drop)
    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDragOver = (e) => {
        handleDrag(e);
        e.currentTarget.classList.add('dropzone-active');
    };

    const handleDragLeave = (e) => {
        handleDrag(e);
        e.currentTarget.classList.remove('dropzone-active');
    };

    const handleDrop = async (e) => {
        handleDrag(e);
        e.currentTarget.classList.remove('dropzone-active');
        
        const files = e.dataTransfer.files;
        if (files && files.length > 0 && files[0].type.startsWith('image/')) {
            const isAdd = e.currentTarget === sectionAdd;
            const targetInput = isAdd ? addImage : editImage;
            const targetPreview = isAdd ? addImagePreview : editImagePreview;
            
            // Gán file vào input
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(files[0]);
            targetInput.files = dataTransfer.files;

            // Hiển thị preview
            const base64 = await getBase64(files[0]);
            targetPreview.src = base64;
            targetPreview.classList.remove('hidden');
            
            const targetWordInput = isAdd ? addEnglish : editEnglish;
            const targetFeedback = isAdd ? addFeedback : editFeedback;
            performAiSuggestion(base64, targetWordInput, targetFeedback);
        }
    };

    [sectionAdd, editModal.firstElementChild].forEach(zone => {
        zone.addEventListener('dragover', handleDragOver);
        zone.addEventListener('dragleave', handleDragLeave);
        zone.addEventListener('drop', handleDrop);
    });

    // Auth
    toggleToRegister.addEventListener('click', () => {
        loginForm.classList.add('hidden');
        loginForm.classList.remove('block');
        registerForm.classList.remove('hidden');
        registerForm.classList.add('block');
        registerFeedback.textContent = '';
    });
    toggleToLogin.addEventListener('click', () => {
        registerForm.classList.add('hidden');
        registerForm.classList.remove('block');
        loginForm.classList.remove('hidden');
        loginForm.classList.add('block');
        loginFeedback.textContent = '';
    });

    btnLoginSubmit.addEventListener('click', handleLogin);
    btnRegisterSubmit.addEventListener('click', handleRegister);

    btnLogout.addEventListener('click', handleLogout);

    // Theme Toggle
    if (btnToggleTheme) {
        btnToggleTheme.addEventListener('click', () => {
            document.documentElement.classList.toggle('dark');
            const isDark = document.documentElement.classList.contains('dark');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
            btnToggleTheme.innerHTML = isDark ? '☀️ Chế độ ban ngày' : '🌙 Chế độ ban đêm';
            if (!sectionStats.classList.contains('hidden')) renderStatistics();
        });
    }

    // Tabs
    tabLearn.addEventListener('click', () => switchTab('learn'));
    tabPractice.addEventListener('click', () => switchTab('practice'));
    tabAdd.addEventListener('click', () => switchTab('add'));
    tabStats.addEventListener('click', () => switchTab('stats'));

    // Filters
    filterTopic.addEventListener('change', handleFilter);
    filterLesson.addEventListener('change', handleFilter);
    sortCards.addEventListener('change', handleFilter);
    btnShuffle.addEventListener('click', shuffleCards);

    // Event Delegation cho Flashcard Container (Sửa, Xóa, Nghe lại, Lật thẻ)
    flashcardContainer.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.btn-edit-word');
        const deleteBtn = e.target.closest('.btn-delete-word');
        const replayBtn = e.target.closest('.btn-replay-audio');
        const card = e.target.closest('.flip-card');

        if (editBtn) {
            e.stopPropagation();
            openEditModal(e, parseInt(editBtn.dataset.id));
        } else if (deleteBtn) {
            e.stopPropagation();
            deleteWord(e, parseInt(deleteBtn.dataset.id));
        } else if (replayBtn) {
            e.stopPropagation();
            playAudio(replayBtn.dataset.audio, 'en-US');
        } else if (card) {
            // Xử lý lật thẻ
            document.querySelectorAll('.flip-card.flipped').forEach(c => {
                if (c !== card) c.classList.remove('flipped');
            });
            
            card.classList.toggle('flipped');
            const isFlipped = card.classList.contains('flipped');
            const text = isFlipped ? card.dataset.vietnamese : card.dataset.english;
            const lang = isFlipped ? 'vi-VN' : 'en-US';
            playAudio(text, lang);
        }
    });

    // Search với kỹ thuật Debounce để tránh lag khi gõ
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            clearTimeout(AppState.ui.searchTimeout);
            AppState.ui.searchTimeout = setTimeout(() => {
                handleFilter();
            }, 300); // Chờ 300ms sau khi người dùng dừng gõ mới thực hiện lọc
        });
    }

    // Add Word
    btnSaveWord.addEventListener('click', handleAddWord);
    document.getElementById('btn-new-topic-add').onclick = () => handleAddNewOption(addTopic, 'chủ đề');
    document.getElementById('btn-new-lesson-add').onclick = () => handleAddNewOption(addLesson, 'bài học');
    document.getElementById('btn-new-topic-edit').onclick = () => handleAddNewOption(editTopic, 'chủ đề');
    document.getElementById('btn-new-lesson-edit').onclick = () => handleAddNewOption(editLesson, 'bài học');

    document.getElementById('btn-edit-topic-add').onclick = () => handleEditCategory(addTopic, 'topic');
    document.getElementById('btn-edit-lesson-add').onclick = () => handleEditCategory(addLesson, 'lesson');
    document.getElementById('btn-edit-topic-edit').onclick = () => handleEditCategory(editTopic, 'topic');
    document.getElementById('btn-edit-lesson-edit').onclick = () => handleEditCategory(editLesson, 'lesson');

    // Tính năng dán ảnh từ Clipboard (Ctrl + V)
    window.addEventListener('paste', async (e) => {
        const items = e.clipboardData.items;
        let imageFile = null;

        for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
                imageFile = item.getAsFile();
                break;
            }
        }

        if (imageFile) {
            // Xác định xem đang ở giao diện Thêm mới hay Chỉnh sửa
            const isAddSectionVisible = !sectionAdd.classList.contains('hidden');
            const isEditModalVisible = !editModal.classList.contains('hidden');

            let targetInput = null;
            let feedbackEl = null;

            if (isEditModalVisible) {
                targetInput = editImage;
                feedbackEl = editFeedback;
            } else if (isAddSectionVisible) {
                targetInput = addImage;
                feedbackEl = addFeedback;
            }

            if (targetInput) {
                // Sử dụng DataTransfer để gán file vào input file
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(imageFile);
                targetInput.files = dataTransfer.files;

                // Cập nhật Preview ngay lập tức
                const base64 = await getBase64(imageFile);
                const targetPreview = isEditModalVisible ? editImagePreview : addImagePreview;
                targetPreview.src = base64;
                targetPreview.classList.remove('hidden');
                
                const targetWordInput = isEditModalVisible ? editEnglish : addEnglish;
                performAiSuggestion(base64, targetWordInput, feedbackEl);

                // Thông báo cho người dùng
                feedbackEl.textContent = '📋 Đã dán ảnh từ clipboard!';
                feedbackEl.className = 'mt-4 text-center font-semibold text-green-600 text-sm';
                
                // Xóa thông báo sau 2 giây
                setTimeout(() => {
                    if (feedbackEl.textContent === '📋 Đã dán ảnh từ clipboard!') {
                        feedbackEl.textContent = '';
                    }
                }, 2000);
            }
        }
    });

    // Edit Word
    btnCancelEdit.addEventListener('click', closeEditModal);
    btnSaveEdit.addEventListener('click', submitEditWord);

    // Change Password
    btnChangePasswordNav.addEventListener('click', () => {
        openCpModal();
        closeSidebar();
    });
    btnCancelCp.addEventListener('click', closeCpModal);
    btnSaveCp.addEventListener('click', submitChangePassword);

    // Practice
    practiceMode.addEventListener('change', () => { if (AppState.practice.active) loadPracticeWord(); });
    btnSubmit.addEventListener('click', checkAnswer);
    practiceAnswer.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') checkAnswer();
    });
    btnRestart.addEventListener('click', startPracticeSession);
}

function switchTab(tab) {
    clearInterval(AppState.practice.timer);
    
    [sectionLearn, sectionPractice, sectionAdd, sectionStats].forEach(s => s.classList.add('hidden'));
    [tabLearn, tabPractice, tabAdd, tabStats].forEach(t => t.className = CONFIG.TABS.INACTIVE);
    
    const activeMap = {
        learn: { sec: sectionLearn, tab: tabLearn },
        practice: { sec: sectionPractice, tab: tabPractice, init: startPracticeSession },
        add: { sec: sectionAdd, tab: tabAdd },
        stats: { sec: sectionStats, tab: tabStats, init: renderStatistics }
    };

    const active = activeMap[tab];
    active.sec.classList.remove('hidden');
    active.tab.className = CONFIG.TABS.ACTIVE;
    if (active.init) active.init();
    
    closeSidebar();
}

async function handleAddWord() {
    let imageBase64 = '';
    const imageFile = addImage.files[0];
    if (imageFile) {
        imageBase64 = await getBase64(imageFile);
    }

    const wordData = {
        topic: addTopic.value.trim() || 'General',
        lesson: addLesson.value.trim() || 'Lesson 1',
        english: addEnglish.value.trim(),
        vietnamese: addVietnamese.value.trim(),
        phonetic: addPhonetic.value.trim(),
        image: imageBase64 || 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=400',
        example: addExample.value.trim()
    };

    if (!wordData.english || !wordData.vietnamese) {
        addFeedback.textContent = 'Vui lòng nhập ít nhất Từ tiếng Anh và Nghĩa tiếng Việt!';
        addFeedback.className = 'mt-4 text-center font-semibold text-red-500';
        return;
    }

    addFeedback.textContent = 'Đang lưu...';
    addFeedback.className = 'mt-4 text-center font-semibold text-gray-500';

    try {
        const result = await ApiService.addWord({ username: AppState.user, word: wordData });
        
        if (result.success) {
            addFeedback.textContent = 'Đã thêm từ vựng thành công! 🎉';
            addFeedback.className = 'mt-4 text-center font-semibold text-green-600';
            
            addEnglish.value = '';
            addVietnamese.value = '';
            addPhonetic.value = '';
            addExample.value = '';
            addImage.value = '';
            addImagePreview.src = '';
            addImagePreview.classList.add('hidden');
            addEnglish.focus();
            
            // Tải lại dữ liệu
            await loadUserData();
        } else {
            addFeedback.textContent = result.error || 'Có lỗi xảy ra!';
            addFeedback.className = 'mt-4 text-center font-semibold text-red-500';
        }
    } catch (error) {
        addFeedback.textContent = 'Lỗi kết nối máy chủ!';
        addFeedback.className = 'mt-4 text-center font-semibold text-red-500';
    }
}

function startPracticeSession() {
    AppState.practice.score = 0;
    AppState.practice.timeLeft = 60;
    AppState.practice.active = true;
    scoreDisplay.textContent = AppState.practice.score;
    timeDisplay.textContent = AppState.practice.timeLeft;
    practiceAnswer.disabled = false;
    btnSubmit.disabled = false;
    btnRestart.classList.add('hidden');
    
    clearInterval(AppState.practice.timer);
    AppState.practice.timer = setInterval(() => {
        AppState.practice.timeLeft--;
        timeDisplay.textContent = AppState.practice.timeLeft;
        if (AppState.practice.timeLeft <= 0) {
            endPracticeSession();
        }
    }, 1000);
    
    loadPracticeWord();
}

function endPracticeSession() {
    AppState.practice.active = false;
    clearInterval(AppState.practice.timer);
    practiceAnswer.disabled = true;
    btnSubmit.disabled = true;
    practiceFeedback.textContent = `Hết giờ! Tổng điểm: ${AppState.practice.score} 🎉`;
    practiceFeedback.className = 'mt-4 text-2xl font-bold text-indigo-700';
    btnRestart.classList.remove('hidden');
}

function populateFilters() {
    filterTopic.innerHTML = '<option value="all">Tất cả</option>';
    filterLesson.innerHTML = '<option value="all">Tất cả</option>';

    const topics = [...new Set(AppState.vocab.map(w => w.topic))].filter(Boolean).sort((a, b) => CONFIG.COLLATOR.compare(a, b));
    const lessons = [...new Set(AppState.vocab.map(w => w.lesson))].filter(Boolean).sort((a, b) => CONFIG.COLLATOR.compare(a, b));

    const fillSelect = (el, items, isFilter = false) => {
        let html = isFilter ? `<option value="all">Tất cả</option>` : '';
        items.forEach(item => {
            html += `<option value="${item}">${item}</option>`;
        });
        el.innerHTML = html;
    };

    fillSelect(filterTopic, topics, true);
    fillSelect(filterLesson, lessons, true);
    fillSelect(addTopic, topics);
    fillSelect(addLesson, lessons);
    fillSelect(editTopic, topics);
    fillSelect(editLesson, lessons);
}

function handleAddNewOption(selectEl, typeName) {
    showInputModal(`Thêm ${typeName} mới`, `Nhập tên ${typeName}...`, (newValue) => {
        const val = newValue.trim();
        const existing = Array.from(selectEl.options).find(o => o.value === val);
        if (existing) {
            selectEl.value = val;
        } else {
            const opt = new Option(val, val);
            selectEl.add(opt, 0);
            selectEl.value = val;
        }
    });
}

function handleEditCategory(selectEl, type) {
    const oldName = selectEl.value;
    if (!oldName) return;
    
    const typeName = type === 'topic' ? 'chủ đề' : 'bài học';
    showInputModal(`Sửa tên ${typeName}`, `Nhập tên mới cho ${oldName}`, async (newName) => {
        const val = newName.trim();
        if (!val || val === oldName) return;
        
        try {
            const result = await ApiService.renameCategory({
                username: AppState.user,
                type: type,
                oldName: oldName,
                newName: val
            });
            if (result.success) {
                await refreshAppView();
                selectEl.value = val;
            }
        } catch (error) {
            alert(error.message);
        }
    }, oldName);
}

function handleFilter() {
    const topic = filterTopic.value;
    const lesson = filterLesson.value;
    const sort = sortCards.value;
    const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';

    // Tối ưu hóa: Lọc dữ liệu trong một vòng lặp duy nhất (Single Pass)
    const filtered = AppState.vocab.filter(w => 
        (topic === 'all' || w.topic === topic) && 
        (lesson === 'all' || w.lesson === lesson) &&
        (searchTerm === '' || 
            (w.english || '').toLowerCase().includes(searchTerm) || 
            (w.vietnamese || '').toLowerCase().includes(searchTerm))
    );

    // Thực hiện sắp xếp Flashcards
    if (sort === 'topic') {
        filtered.sort((a, b) => CONFIG.COLLATOR.compare(a.topic || '', b.topic || ''));
    } else if (sort === 'lesson') {
        filtered.sort((a, b) => CONFIG.COLLATOR.compare(a.lesson || '', b.lesson || ''));
    } else if (sort === 'az') {
        filtered.sort((a, b) => CONFIG.COLLATOR.compare(a.english || '', b.english || ''));
    } else {
        filtered.sort((a, b) => (a.id || 0) - (b.id || 0));
    }

    AppState.displayVocab = filtered;
    renderFlashcards(AppState.displayVocab);
}

async function refreshAppView() {
    const currentTopic = filterTopic.value;
    const currentLesson = filterLesson.value;
    await loadUserData();
    if ([...filterTopic.options].some(o => o.value === currentTopic)) filterTopic.value = currentTopic;
    if ([...filterLesson.options].some(o => o.value === currentLesson)) filterLesson.value = currentLesson;
    handleFilter();
}

function shuffleCards() {
    for (let i = AppState.displayVocab.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [AppState.displayVocab[i], AppState.displayVocab[j]] = [AppState.displayVocab[j], AppState.displayVocab[i]];
    }
    renderFlashcards(AppState.displayVocab);
}

function renderStatistics() {
    const totalWords = AppState.vocab.length;
    const topics = [...new Set(AppState.vocab.map(w => w.topic))];
    const lessons = [...new Set(AppState.vocab.map(w => w.lesson))];

    statTotalWords.textContent = totalWords;
    statTotalTopics.textContent = topics.length;
    statTotalLessons.textContent = lessons.length;

    const topicCounts = {};
    AppState.vocab.forEach(w => {
        topicCounts[w.topic] = (topicCounts[w.topic] || 0) + 1;
    });

    if (chartInstance) {
        chartInstance.destroy();
    }

    Chart.defaults.color = document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151';
    chartInstance = new Chart(statsChartCanvas, {
        type: 'bar',
        data: {
            labels: Object.keys(topicCounts),
            datasets: [{
                label: 'Số lượng từ vựng theo chủ đề',
                data: Object.values(topicCounts),
                backgroundColor: 'rgba(79, 70, 229, 0.7)',
                borderColor: 'rgba(67, 56, 202, 1)',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
    });
}

async function deleteWord(event, id) {
    event.stopPropagation(); // Ngăn phát âm thanh khi nhấn nút xóa
    showConfirm('Bạn có chắc chắn muốn xóa từ vựng này không?', async () => {
        try {
            await ApiService.deleteWord({ username: AppState.user, id: id });
            await refreshAppView();
        } catch (error) {
            alert(error.message);
        }
    });
}

function openEditModal(event, id) {
    event.stopPropagation(); // Ngăn phát âm thanh
    const word = AppState.vocab.find(w => w.id === id);
    if (!word) return;

    editId.value = word.id;
    editEnglish.value = word.english;
    editVietnamese.value = word.vietnamese;
    editTopic.value = word.topic;
    editLesson.value = word.lesson;
    editPhonetic.value = word.phonetic || '';
    editImage.value = '';
    editId.dataset.oldImage = word.image || '';
    editImagePreview.src = word.image || '';
    editImagePreview.classList.toggle('hidden', !word.image);
    editExample.value = word.example || '';
    editFeedback.textContent = '';

    editModal.classList.remove('hidden');
}

function closeEditModal() {
    editModal.classList.add('hidden');
    editImagePreview.src = '';
    editImagePreview.classList.add('hidden');
}

async function submitEditWord() {
    let imageBase64 = '';
    const imageFile = editImage.files[0];
    if (imageFile) {
        imageBase64 = await getBase64(imageFile);
    }

    const wordData = {
        id: parseInt(editId.value),
        topic: editTopic.value.trim() || 'General',
        lesson: editLesson.value.trim() || 'Lesson 1',
        english: editEnglish.value.trim(),
        vietnamese: editVietnamese.value.trim(),
        phonetic: editPhonetic.value.trim(),
        image: imageBase64 || editId.dataset.oldImage || 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=400',
        example: editExample.value.trim()
    };

    if (!wordData.english || !wordData.vietnamese) {
        editFeedback.textContent = 'Vui lòng nhập ít nhất Từ tiếng Anh và Nghĩa tiếng Việt!';
        editFeedback.className = 'mt-4 text-center font-semibold text-red-500 text-sm';
        return;
    }

    editFeedback.textContent = 'Đang lưu...';
    editFeedback.className = 'mt-4 text-center font-semibold text-gray-500 text-sm';

    try {
        const result = await ApiService.editWord({ username: AppState.user, word: wordData });
        
        if (result.success) {
            closeEditModal();
            await refreshAppView();
        } else {
            editFeedback.textContent = result.error || 'Có lỗi xảy ra!';
            editFeedback.className = 'mt-4 text-center font-semibold text-red-500 text-sm';
        }
    } catch (error) {
        editFeedback.textContent = 'Lỗi kết nối máy chủ!';
        editFeedback.className = 'mt-4 text-center font-semibold text-red-500 text-sm';
    }
}

function renderFlashcards(data) {
    flashcardContainer.innerHTML = '';
    // Tạo một DocumentFragment để chứa các thẻ card trước khi đưa vào DOM
    const fragment = document.createDocumentFragment();

    data.forEach(word => {
        const card = document.createElement('div');
        card.className = 'flip-card';
        card.dataset.english = word.english;
        card.dataset.vietnamese = word.vietnamese;
        card.innerHTML = Templates.flashcard(word);
        // Thêm card vào fragment (không gây Reflow)
        fragment.appendChild(card);
    });
    // Đưa toàn bộ fragment vào container một lần duy nhất (chỉ gây Reflow 1 lần)
    flashcardContainer.appendChild(fragment);
}

function openCpModal() {
    cpOldPassword.value = '';
    cpNewPassword.value = '';
    cpFeedback.textContent = '';
    cpModal.classList.remove('hidden');
}

function closeCpModal() {
    cpModal.classList.add('hidden');
}

async function submitChangePassword() {
    const oldPassword = cpOldPassword.value.trim();
    const newPassword = cpNewPassword.value.trim();

    if (!oldPassword || !newPassword) {
        cpFeedback.textContent = 'Vui lòng nhập đầy đủ thông tin!';
        cpFeedback.className = 'mt-4 text-center font-semibold text-red-500 text-sm';
        return;
    }

    cpFeedback.textContent = 'Đang lưu...';
    cpFeedback.className = 'mt-4 text-center font-semibold text-gray-500 text-sm';

    try {
        const result = await ApiService.changePassword({ username: AppState.user, oldPassword, newPassword });
        
        if (result.success) {
            cpFeedback.textContent = 'Đổi mật khẩu thành công!';
            cpFeedback.className = 'mt-4 text-center font-semibold text-green-600 text-sm';
            setTimeout(closeCpModal, 1500);
        } else {
            cpFeedback.textContent = result.error || 'Có lỗi xảy ra!';
            cpFeedback.className = 'mt-4 text-center font-semibold text-red-500 text-sm';
        }
    } catch (error) {
        cpFeedback.textContent = 'Lỗi kết nối máy chủ!';
        cpFeedback.className = 'mt-4 text-center font-semibold text-red-500 text-sm';
    }
}

// Practice Logic
function loadPracticeWord() {
    if (AppState.vocab.length === 0) return;
    const randomIndex = Math.floor(Math.random() * AppState.vocab.length);
    AppState.practice.word = AppState.vocab[randomIndex];
    const mode = practiceMode.value;

    practiceAnswer.value = '';
    practiceFeedback.textContent = '';
    practiceFeedback.className = 'mt-4 text-lg font-semibold';

    if (mode === 'image') {
        practiceContent.innerHTML = `<img src="${AppState.practice.word.image}" class="h-48 w-full object-cover rounded shadow">`;
    } else if (mode === 'vietnamese') {
        practiceContent.innerHTML = `<h3 class="text-3xl font-bold text-indigo-700 dark:text-indigo-400">${AppState.practice.word.vietnamese}</h3>`;
    } else if (mode === 'phonetic') {
        practiceContent.innerHTML = `<h3 class="text-3xl font-bold text-gray-700 dark:text-gray-300">${AppState.practice.word.phonetic}</h3>`;
    } else if (mode === 'listen') {
        practiceContent.innerHTML = `
            <button id="btn-practice-listen" class="text-7xl hover:scale-110 transition-transform cursor-pointer focus:outline-none">🎧</button>
            <p class="mt-4 text-gray-500 dark:text-gray-400 font-medium">Nhấn vào biểu tượng để nghe lại</p>
        `;
        document.getElementById('btn-practice-listen').addEventListener('click', () => playAudio(AppState.practice.word.english));
    }

    // Tự động phát âm từ tiếng Anh khi câu hỏi hiện ra
    playAudio(AppState.practice.word.english);
}

function checkAnswer() {
    if (!AppState.practice.active) return;

    const userAnswer = practiceAnswer.value.trim().toLowerCase();
    const correctAnswer = AppState.practice.word.english.toLowerCase();

    if (userAnswer === correctAnswer) {
        playTone('correct');
        AppState.practice.score += 10;
        scoreDisplay.textContent = AppState.practice.score;
        practiceFeedback.textContent = "Chính xác! 🎉 +10 điểm";
        practiceFeedback.classList.add('text-green-600');
        practiceFeedback.classList.remove('text-red-600');
        setTimeout(() => {
            if (AppState.practice.active) loadPracticeWord();
        }, 1000);
    } else {
        playTone('incorrect');
        practiceFeedback.textContent = `Sai rồi! Đáp án đúng là: ${AppState.practice.word.english}`;
        practiceFeedback.classList.add('text-red-600');
        practiceFeedback.classList.remove('text-green-600');
    }
    
    practiceAnswer.value = '';
    practiceAnswer.focus();
}

init();