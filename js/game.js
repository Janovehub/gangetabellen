// Spillstatus
const GAME_STATE = {
    currentQuestion: 0,
    totalQuestions: 10,
    correctAnswers: 0,
    startTime: null,
    totalTime: 0,
    penaltyTime: 0,
    questions: [],
    isAnswering: false,
    timerInterval: null
};

// ===================================================================
// SPØRSMÅLSBANK – Gangetabellen 1-10
// ===================================================================

function generateQuestions() {
    const questions = [];
    const usedPairs = new Set();
    
    while (questions.length < GAME_STATE.totalQuestions) {
        // Random factor between 1-10
        const a = Math.floor(Math.random() * 10) + 1;
        const b = Math.floor(Math.random() * 10) + 1;
        
        // Create unique key for this pair (smaller first for consistency)
        const key = a < b ? `${a}x${b}` : `${b}x${a}`;
        
        if (!usedPairs.has(key)) {
            usedPairs.add(key);
            questions.push({
                a: a,
                b: b,
                correct: a * b
            });
        }
        
        // Safety: if we've exhausted all pairs, break
        if (usedPairs.size >= 100) break;
    }
    
    return questions;
}

// ===================================================================
// HJELPEFUNKSJONER
// ===================================================================

function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ===================================================================
// SPILLFUNKSJONER
// ===================================================================

function initGame() {
    // Last beste tid fra highscores
    const highscores = JSON.parse(localStorage.getItem('gangetabellenHighscores')) || [];
    if (highscores.length > 0) {
        document.getElementById('best-time').textContent = formatTime(highscores[0].finalTime);
    }

    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('play-again-btn').addEventListener('click', startGame);
    document.getElementById('back-btn').addEventListener('click', showStartScreen);
    
    // Enter-tast sender svaret
    document.getElementById('answer-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleSubmit();
        }
    });
    
    // Submit button
    document.getElementById('submit-btn').addEventListener('click', handleSubmit);
}

function startGame() {
    GAME_STATE.currentQuestion = 0;
    GAME_STATE.correctAnswers = 0;
    GAME_STATE.penaltyTime = 0;
    GAME_STATE.isAnswering = false;

    // Generate multiplication questions
    GAME_STATE.questions = generateQuestions();

    // Timer starts when game screen is shown (first question appears)
    GAME_STATE.startTime = Date.now();

    showScreen('game-screen');
    showQuestion();
    startTimer();
}

function startTimer() {
    const timerElement = document.getElementById('timer');

    GAME_STATE.timerInterval = setInterval(() => {
        if (GAME_STATE.currentQuestion >= GAME_STATE.totalQuestions) {
            clearInterval(GAME_STATE.timerInterval);
            return;
        }

        const elapsed = Math.floor((Date.now() - GAME_STATE.startTime) / 1000);
        const totalTime = elapsed + GAME_STATE.penaltyTime;
        timerElement.textContent = formatTime(totalTime);
    }, 100);
}

function showQuestion() {
    const question = GAME_STATE.questions[GAME_STATE.currentQuestion];

    document.getElementById('question-counter').textContent =
        `Spørsmål ${GAME_STATE.currentQuestion + 1}/${GAME_STATE.totalQuestions}`;

    // Vis gangestykket
    document.getElementById('problem-display').innerHTML = 
        `${question.a} <span class="operator">×</span> ${question.b}`;

    // Nullstill input
    const input = document.getElementById('answer-input');
    input.value = '';
    input.focus();

    document.getElementById('feedback').textContent = '';
    document.getElementById('feedback').className = 'feedback';

    GAME_STATE.isAnswering = true;
}

function handleSubmit() {
    if (!GAME_STATE.isAnswering) return;

    const input = document.getElementById('answer-input');
    const userAnswer = parseInt(input.value, 10);
    const question = GAME_STATE.questions[GAME_STATE.currentQuestion];
    const feedback = document.getElementById('feedback');

    // Sjekk om svaret er tomt
    if (isNaN(userAnswer)) {
        feedback.textContent = 'Skriv et tall!';
        feedback.className = 'feedback wrong';
        return;
    }

    GAME_STATE.isAnswering = false;

    const isCorrect = userAnswer === question.correct;

    if (isCorrect) {
        feedback.textContent = 'Riktig!';
        feedback.className = 'feedback correct';
        GAME_STATE.correctAnswers++;
    } else {
        feedback.textContent = `Feil! Riktig svar er ${question.correct}. +10 sek`;
        feedback.className = 'feedback wrong';
        GAME_STATE.penaltyTime += 10;
        
        // Vis riktig svar i input
        input.value = question.correct;
    }

    // Deaktiver input midlertidig
    input.disabled = true;

    setTimeout(() => {
        input.disabled = false;
        GAME_STATE.currentQuestion++;

        if (GAME_STATE.currentQuestion < GAME_STATE.totalQuestions) {
            showQuestion();
        } else {
            endGame();
        }
    }, 1500);
}

function endGame() {
    clearInterval(GAME_STATE.timerInterval);
    
    const totalTime = Math.floor((Date.now() - GAME_STATE.startTime) / 1000);
    const finalTime = totalTime + GAME_STATE.penaltyTime;

    // Lagre resultatet i highscore-liste
    const newResult = {
        finalTime: finalTime,
        totalTime: totalTime,
        correctAnswers: GAME_STATE.correctAnswers,
        totalQuestions: GAME_STATE.totalQuestions,
        date: new Date().toLocaleDateString('no-NO')
    };

    // Hent eksisterende highscores eller lag ny array
    let highscores = JSON.parse(localStorage.getItem('gangetabellenHighscores')) || [];
    highscores.push(newResult);

    // Sorter etter total tid (raskest først)
    highscores.sort((a, b) => a.finalTime - b.finalTime);

    // Behold kun top 10
    highscores = highscores.slice(0, 10);

    // Lagre tilbake
    localStorage.setItem('gangetabellenHighscores', JSON.stringify(highscores));

    // Oppdater beste tid på startskjermen
    const bestTime = formatTime(highscores[0].finalTime);
    localStorage.setItem('gangetabellenBestTime', bestTime);
    document.getElementById('best-time').textContent = bestTime;

    // Vis resultater
    document.getElementById('total-time').textContent = formatTime(totalTime);
    document.getElementById('penalty-time').textContent = `+${formatTime(GAME_STATE.penaltyTime)}`;
    document.getElementById('final-time').textContent = formatTime(finalTime);
    document.getElementById('correct-count').textContent = `${GAME_STATE.correctAnswers}/${GAME_STATE.totalQuestions}`;

    // Vis highscore-tabell
    displayHighscores(highscores);

    showScreen('result-screen');
}

function displayHighscores(highscores) {
    const tbody = document.getElementById('highscore-list');
    tbody.innerHTML = '';

    highscores.forEach((score, index) => {
        const row = document.createElement('tr');
        if (index === 0) row.classList.add('first-place');
        if (index === 1) row.classList.add('second-place');
        if (index === 2) row.classList.add('third-place');

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${formatTime(score.finalTime)}</td>
            <td>${score.correctAnswers}/${score.totalQuestions}</td>
            <td>${score.date}</td>
        `;
        tbody.appendChild(row);
    });
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function showStartScreen() {
    showScreen('start-screen');
}

// Start
document.addEventListener('DOMContentLoaded', initGame);
