// Quiz App State
let questions = [];
let currentQuestionIndex = 0;
let userAnswers = {};
let bookmarks = new Set();
let wrongAnswers = new Set();
let currentMode = 'quiz'; // quiz, bookmarks, wrong

// Load from localStorage
function loadState() {
    const saved = localStorage.getItem('quizState');
    if (saved) {
        const state = JSON.parse(saved);
        userAnswers = state.userAnswers || {};
        bookmarks = new Set(state.bookmarks || []);
        wrongAnswers = new Set(state.wrongAnswers || []);
    }
    
    const darkMode = localStorage.getItem('darkMode');
    if (darkMode === 'true') {
        document.body.classList.add('dark-mode');
        document.getElementById('theme-toggle').textContent = '☀️';
    }
}

// Save to localStorage
function saveState() {
    localStorage.setItem('quizState', JSON.stringify({
        userAnswers,
        bookmarks: Array.from(bookmarks),
        wrongAnswers: Array.from(wrongAnswers)
    }));
}

// Fetch questions from API
async function fetchQuestions(topic = '') {
    const url = topic ? `/api/questions?topic=${encodeURIComponent(topic)}` : '/api/questions';
    const response = await fetch(url);
    questions = await response.json();
    currentQuestionIndex = 0;
    updateStats();
    renderQuestion();
}

// Fetch topics for filter
async function fetchTopics() {
    const response = await fetch('/api/topics');
    const topics = await response.json();
    
    const select = document.getElementById('topic-filter');
    topics.forEach(topic => {
        const option = document.createElement('option');
        option.value = topic;
        option.textContent = topic;
        select.appendChild(option);
    });
}

// Render current question
function renderQuestion() {
    const container = document.getElementById('quiz-container');
    
    if (questions.length === 0) {
        container.innerHTML = '<div class="loading">No questions available</div>';
        return;
    }
    
    const question = questions[currentQuestionIndex];
    const userAnswer = userAnswers[question.id];
    const isBookmarked = bookmarks.has(question.id);
    
    let html = `
        <div class="question">
            <div class="question-header">
                <span>Question ${currentQuestionIndex + 1} of ${questions.length}</span>
                <span>Topic: ${question.topic}</span>
            </div>
            <div class="question-text">${question.question}</div>
            <div class="options">
    `;
    
    Object.entries(question.options).forEach(([key, value]) => {
        let classes = 'option';
        if (userAnswer === key) {
            classes += ' selected';
            if (userAnswer === question.answer) {
                classes += ' correct';
            } else {
                classes += ' incorrect';
            }
        }
        if (userAnswer && key === question.answer && userAnswer !== question.answer) {
            classes += ' correct';
        }
        
        html += `
            <div class="${classes}" data-option="${key}">
                <span class="option-label">${key}.</span> ${value}
            </div>
        `;
    });
    
    html += `</div></div>`;
    container.innerHTML = html;
    
    // Add click handlers to options
    container.querySelectorAll('.option').forEach(option => {
        option.addEventListener('click', () => selectAnswer(option.dataset.option));
    });
    
    // Update bookmark button
    const bookmarkBtn = document.getElementById('bookmark-btn');
    bookmarkBtn.textContent = isBookmarked ? '🔖 Bookmarked' : '🔖 Bookmark';
    bookmarkBtn.style.background = isBookmarked ? 'var(--success)' : 'var(--warning)';
    
    // Update navigation buttons
    document.getElementById('prev-btn').disabled = currentQuestionIndex === 0;
    document.getElementById('next-btn').disabled = currentQuestionIndex === questions.length - 1;
    
    updateStats();
}

// Select an answer
function selectAnswer(option) {
    const question = questions[currentQuestionIndex];
    
    if (userAnswers[question.id]) {
        return; // Already answered
    }
    
    userAnswers[question.id] = option;
    
    if (option !== question.answer) {
        wrongAnswers.add(question.id);
        // Show explanation modal
        showExplanation(question);
    }
    
    saveState();
    renderQuestion();
}

// Show explanation modal
function showExplanation(question) {
    const modal = document.getElementById('explanation-modal');
    const text = document.getElementById('explanation-text');
    
    text.innerHTML = `
        <p><strong>Correct Answer:</strong> ${question.answer}</p>
        <p style="margin-top: 1rem;">${question.explanation || 'No explanation available.'}</p>
    `;
    
    modal.classList.add('active');
}

// Update stats display
function updateStats() {
    const answered = Object.keys(userAnswers).filter(id => questions.some(q => q.id == id)).length;
    const correct = Object.entries(userAnswers).filter(([id, answer]) => {
        const q = questions.find(q => q.id == id);
        return q && q.answer === answer;
    }).length;
    
    document.getElementById('progress').textContent = `${answered} / ${questions.length}`;
    document.getElementById('score').textContent = `${correct} / ${answered || 1}`;
    document.getElementById('bookmark-count').textContent = bookmarks.size;
}

// Navigation
function nextQuestion() {
    if (currentQuestionIndex < questions.length - 1) {
        currentQuestionIndex++;
        renderQuestion();
    }
}

function prevQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        renderQuestion();
    }
}

// Toggle bookmark
function toggleBookmark() {
    const question = questions[currentQuestionIndex];
    if (bookmarks.has(question.id)) {
        bookmarks.delete(question.id);
    } else {
        bookmarks.add(question.id);
    }
    saveState();
    renderQuestion();
}

// Switch mode
function switchMode(mode) {
    currentMode = mode;
    
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-mode="${mode}"]`).classList.add('active');
    
    if (mode === 'quiz') {
        fetchQuestions();
    } else if (mode === 'bookmarks') {
        questions = questions.filter(q => bookmarks.has(q.id));
        currentQuestionIndex = 0;
        renderQuestion();
    } else if (mode === 'wrong') {
        questions = questions.filter(q => wrongAnswers.has(q.id));
        currentQuestionIndex = 0;
        renderQuestion();
    }
}

// Reset quiz
function resetQuiz() {
    if (confirm('Are you sure you want to reset all progress?')) {
        userAnswers = {};
        bookmarks = new Set();
        wrongAnswers = new Set();
        saveState();
        fetchQuestions();
    }
}

// Dark mode toggle
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    document.getElementById('theme-toggle').textContent = isDark ? '☀️' : '🌙';
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('next-btn').addEventListener('click', nextQuestion);
    document.getElementById('prev-btn').addEventListener('click', prevQuestion);
    document.getElementById('bookmark-btn').addEventListener('click', toggleBookmark);
    document.getElementById('reset-btn').addEventListener('click', resetQuiz);
    document.getElementById('theme-toggle').addEventListener('click', toggleDarkMode);
    
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });
    
    document.getElementById('topic-filter').addEventListener('change', (e) => {
        fetchQuestions(e.target.value);
    });
    
    // Modal close handlers
    document.querySelector('.close').addEventListener('click', () => {
        document.getElementById('explanation-modal').classList.remove('active');
    });
    
    document.getElementById('close-explanation').addEventListener('click', () => {
        document.getElementById('explanation-modal').classList.remove('active');
    });
    
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('explanation-modal');
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
}

// Initialize app
loadState();
fetchTopics();
fetchQuestions();
setupEventListeners();
