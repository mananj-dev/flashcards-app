// In-memory deck of flashcards about Machine Learning basics
// Each card: { question: string, answer: string }
const deck = [
  {
    question: "What is Machine Learning (ML)?",
    answer:
      "A field of AI where algorithms learn patterns from data to make predictions or decisions without being explicitly programmed for each task."
  },
  {
    question: "What is supervised learning?",
    answer:
      "A learning paradigm where the model is trained on labeled data (input-output pairs) to learn a mapping from inputs to outputs."
  },
  {
    question: "What is unsupervised learning?",
    answer:
      "A learning paradigm using unlabeled data, where the goal is to discover structure (e.g., clusters, embeddings) in the data."
  },
  {
    question: "Give one example of a supervised learning task.",
    answer: "Examples: spam detection, house price prediction, image classification."
  },
  {
    question: "What is overfitting?",
    answer:
      "When a model learns noise or details specific to the training data and performs poorly on new, unseen data."
  },
  {
    question: "What is underfitting?",
    answer:
      "When a model is too simple to capture the underlying patterns in the data and performs poorly on both training and test data."
  },
  {
    question: "What is a training set vs. test set?",
    answer:
      "The training set is used to fit the model's parameters; the test set is held out and used to evaluate model performance on unseen data."
  },
  {
    question: "What is a feature in ML?",
    answer:
      "An individual measurable property or characteristic used as an input to a model."
  }
];

// State variables
let currentIndex = 0;
let isFlipped = false; // whether the card is currently showing the back (answer)
let hasShownAnswer = false; // whether the answer has been shown for current card
let score = 0; // total score (1 point per correct answer)
let answeredQuestions = new Set(); // track which question indices have been answered
let shownAnswerQuestions = new Set(); // track which questions have had their answer shown
let visitedQuestions = new Set(); // track which questions have been visited/viewed
let questionScores = new Array(deck.length).fill(0); // track score per question (0 or 1)
let isDarkMode = true; // default to dark mode
let countdownInterval = null; // store countdown interval for clearing

// DOM elements
const cardEl = document.getElementById("flashcard");
const questionEl = document.getElementById("question-text");
const answerEl = document.getElementById("answer-text");

const cardPositionEl = document.getElementById("card-position");
const cardTotalEl = document.getElementById("card-total");
const cardTotalScoreEl = document.getElementById("card-total-score");

const scoreDisplayEl = document.getElementById("score-display");

const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const toggleAnswerBtn = document.getElementById("toggle-answer-btn");
const knewBtn = document.getElementById("knew-btn");
const didntBtn = document.getElementById("didnt-btn");
const statusMessageEl = document.getElementById("status-message");
const darkModeToggle = document.getElementById("dark-mode-toggle");

// Results screen elements
const resultsScreen = document.getElementById("results-screen");
const finalScoreValue = document.getElementById("final-score-value");
const finalTotalValue = document.getElementById("final-total-value");
const scorePercentage = document.getElementById("score-percentage");
const tryAgainBtn = document.getElementById("try-again-btn");

/**
 * Render the current card's contents and update UI labels.
 */
function renderCard() {
  const card = deck[currentIndex];
  const isAnswered = answeredQuestions.has(currentIndex);
  const hasShownAnswerForThis = shownAnswerQuestions.has(currentIndex);

  // Mark this card as visited
  visitedQuestions.add(currentIndex);

  questionEl.textContent = card.question;
  answerEl.textContent = card.answer;

  cardPositionEl.textContent = currentIndex + 1;
  cardTotalEl.textContent = deck.length;
  cardTotalScoreEl.textContent = deck.length;

  // Reset flip state for new card (unless answer was already shown)
  if (hasShownAnswerForThis) {
    isFlipped = true;
    hasShownAnswer = true;
    setFlipped(true);
  } else {
    isFlipped = false;
    hasShownAnswer = false;
    setFlipped(false);
  }

  // Update navigation buttons
  updateNavigationButtons();
  
  // If this question has been answered or answer was shown, disable Previous
  if (isAnswered || hasShownAnswerForThis) {
    prevBtn.disabled = true;
  }

  // Disable scoring buttons if already answered
  knewBtn.disabled = isAnswered;
  didntBtn.disabled = isAnswered;

  // Update button text/state
  if (isAnswered) {
    knewBtn.textContent = questionScores[currentIndex] === 1 ? "✓ I knew it ✅" : "I knew it ✅";
    didntBtn.textContent = questionScores[currentIndex] === 0 ? "✗ I didn't ❌" : "I didn't ❌";
  } else {
    knewBtn.textContent = "I knew it ✅";
    didntBtn.textContent = "I didn't ❌";
  }

  // Clear status message and countdown when moving to a new card
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  statusMessageEl.textContent = "";

  // Check if quiz is complete (all questions visited or answered)
  checkQuizCompletion();
}

/**
 * Flip the card visually.
 * @param {boolean} flipped - true to show back (answer), false to show front (question)
 */
function setFlipped(flipped) {
  isFlipped = flipped;
  if (isFlipped) {
    cardEl.classList.add("flipped");
  } else {
    cardEl.classList.remove("flipped");
  }
}

/**
 * Move to the next card (doesn't wrap, stops at end).
 */
function goToNextCard() {
  if (currentIndex < deck.length - 1) {
    currentIndex++;
    renderCard();
    updateNavigationButtons();
  } else {
    // Already at last card - mark as visited and check completion
    visitedQuestions.add(currentIndex);
    updateNavigationButtons();
    checkQuizCompletion();
  }
}

/**
 * Move to the previous card (doesn't wrap, stops at beginning).
 */
function goToPrevCard() {
  if (currentIndex > 0) {
    currentIndex--;
    renderCard();
    updateNavigationButtons();
  }
}

/**
 * Update navigation button states based on current position and answered status.
 */
function updateNavigationButtons() {
  // Disable Previous at first card or if current/previous card answer was shown
  if (currentIndex === 0) {
    prevBtn.disabled = true;
  } else if (shownAnswerQuestions.has(currentIndex) || shownAnswerQuestions.has(currentIndex - 1)) {
    // Disable Previous if current or previous card answer was shown
    prevBtn.disabled = true;
  } else if (answeredQuestions.has(currentIndex - 1)) {
    // Disable Previous if previous card was answered
    prevBtn.disabled = true;
  } else {
    prevBtn.disabled = false;
  }

  // Disable Next at last card
  if (currentIndex === deck.length - 1) {
    nextBtn.disabled = true;
  } else {
    nextBtn.disabled = false;
  }
}

/**
 * Update score labels in the UI.
 */
function updateScoreUI() {
  scoreDisplayEl.textContent = score;
}

/**
 * Toggle the show answer - when clicked, show answer and move to next card.
 */
function toggleAnswerMode() {
  if (hasShownAnswer || answeredQuestions.has(currentIndex) || shownAnswerQuestions.has(currentIndex)) {
    return; // Already shown or answered
  }

  // Clear any existing countdown
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }

  // Mark that answer has been shown for this question
  shownAnswerQuestions.add(currentIndex);
  
  // Show the answer
  setFlipped(true);
  hasShownAnswer = true;

  // Disable Previous button once answer is shown
  prevBtn.disabled = true;
  updateNavigationButtons();

  // Show countdown message
  let countdown = 10;
  statusMessageEl.textContent = `Moving to next card in ${countdown} seconds...`;
  
  countdownInterval = setInterval(() => {
    countdown--;
    if (countdown > 0) {
      statusMessageEl.textContent = `Moving to next card in ${countdown} seconds...`;
    } else {
      clearInterval(countdownInterval);
      countdownInterval = null;
      statusMessageEl.textContent = "";
      
      // Auto-advance to next card after 10 seconds
      if (currentIndex < deck.length - 1) {
        goToNextCard();
      } else {
        // If on last card, check if quiz is complete
        checkQuizCompletion();
      }
    }
  }, 1000);
}

/**
 * Handle the "I knew it" action:
 * - Record score (1 point) if not already answered
 * - Move to the next card
 */
function handleKnew() {
  // Clear any countdown if user answers manually
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }

  // Only score if this question hasn't been answered yet
  if (!answeredQuestions.has(currentIndex)) {
    answeredQuestions.add(currentIndex);
    questionScores[currentIndex] = 1; // 1 point for correct
    score += 1;
    updateScoreUI();
    statusMessageEl.textContent = "Nice! Moving to the next card.";
  }

  // Disable Previous button
  prevBtn.disabled = true;

  // Move to next card or check completion if on last card
  if (currentIndex < deck.length - 1) {
    goToNextCard();
  } else {
    // On last card - check completion immediately
    checkQuizCompletion();
  }
}

/**
 * Handle the "I didn't" action:
 * - Record score (0 points) if not already answered
 * - Move to the next card
 */
function handleDidnt() {
  // Clear any countdown if user answers manually
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }

  // Only score if this question hasn't been answered yet
  if (!answeredQuestions.has(currentIndex)) {
    answeredQuestions.add(currentIndex);
    questionScores[currentIndex] = 0; // 0 points for incorrect
    updateScoreUI();
    statusMessageEl.textContent = "No worries, you'll get it next time. Next card!";
  }

  // Disable Previous button
  prevBtn.disabled = true;

  // Move to next card or check completion if on last card
  if (currentIndex < deck.length - 1) {
    goToNextCard();
  } else {
    // On last card - check completion immediately
    checkQuizCompletion();
  }
}

/**
 * Check if all questions are completed and show results screen.
 * Shows results when all questions have been visited (either answered or skipped).
 */
function checkQuizCompletion() {
  // Check if all questions have been visited (answered or just viewed via Next button)
  if (visitedQuestions.size === deck.length) {
    // All questions visited - show results screen
    // Use a small delay to ensure UI updates are complete
    setTimeout(() => {
      showResultsScreen();
    }, 100);
  }
}

/**
 * Show the results screen with final score.
 */
function showResultsScreen() {
  const appContainer = document.querySelector(".app-container");
  appContainer.style.display = "none";
  resultsScreen.classList.remove("hidden");

  finalScoreValue.textContent = score;
  finalTotalValue.textContent = deck.length;
  const percentage = Math.round((score / deck.length) * 100);
  scorePercentage.textContent = `${percentage}%`;
}

/**
 * Reset the quiz and start over.
 */
function resetQuiz() {
  currentIndex = 0;
  isFlipped = false;
  hasShownAnswer = false;
  score = 0;
  answeredQuestions.clear();
  shownAnswerQuestions.clear();
  visitedQuestions.clear();
  questionScores.fill(0);

  // Clear any countdown
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }

  // Hide results screen and show app
  resultsScreen.classList.add("hidden");
  const appContainer = document.querySelector(".app-container");
  appContainer.style.display = "block";

  // Reset navigation buttons
  prevBtn.disabled = true;
  if (deck.length === 1) {
    nextBtn.disabled = true;
  } else {
    nextBtn.disabled = false;
  }

  updateScoreUI();
  renderCard();
}

/**
 * Toggle dark/light mode.
 */
function toggleDarkMode() {
  isDarkMode = !isDarkMode;
  document.body.classList.toggle("light-mode", !isDarkMode);
  darkModeToggle.textContent = isDarkMode ? "🌙" : "☀️";
  
  // Save preference to localStorage
  localStorage.setItem("darkMode", isDarkMode);
}

/**
 * Attach all event listeners.
 */
function setupEventListeners() {
  // Flip card on click (only if answer hasn't been shown via button)
  cardEl.addEventListener("click", () => {
    if (!hasShownAnswer && !answeredQuestions.has(currentIndex)) {
      setFlipped(!isFlipped);
    }
  });

  // Navigation
  nextBtn.addEventListener("click", goToNextCard);
  prevBtn.addEventListener("click", goToPrevCard);

  // Show Answer button - shows answer and auto-advances
  toggleAnswerBtn.addEventListener("click", toggleAnswerMode);

  // Scoring
  knewBtn.addEventListener("click", handleKnew);
  didntBtn.addEventListener("click", handleDidnt);

  // Dark mode toggle
  darkModeToggle.addEventListener("click", toggleDarkMode);

  // Try again button
  tryAgainBtn.addEventListener("click", resetQuiz);
}

/**
 * Initialize the app.
 */
function init() {
  if (!deck || deck.length === 0) {
    statusMessageEl.textContent = "No flashcards found.";
    // Disable buttons since there is nothing to study
    [prevBtn, nextBtn, toggleAnswerBtn, knewBtn, didntBtn].forEach((btn) => {
      btn.disabled = true;
    });
    return;
  }

  // Load dark mode preference
  const savedDarkMode = localStorage.getItem("darkMode");
  if (savedDarkMode !== null) {
    isDarkMode = savedDarkMode === "true";
  }
  document.body.classList.toggle("light-mode", !isDarkMode);
  darkModeToggle.textContent = isDarkMode ? "🌙" : "☀️";

  cardTotalEl.textContent = deck.length;
  cardTotalScoreEl.textContent = deck.length;
  updateScoreUI();
  
  // Initialize navigation buttons (Previous disabled at start)
  prevBtn.disabled = true;
  if (deck.length === 1) {
    nextBtn.disabled = true;
    // If only one card, mark it as visited immediately
    visitedQuestions.add(0);
    checkQuizCompletion();
  }
  
  renderCard();
  setupEventListeners();
}

// Run initialization when the script loads
init();


