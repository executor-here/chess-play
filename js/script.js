/**
 * ChessPlay Homepage — Interactive Script
 * Handles mobile navigation, interactive chessboard preview,
 * action modals (Play Now, Sign Up, Log In), and toast notifications.
 */

// ---------------------------------------------------------
// 1. Toast Notification Helper
// ---------------------------------------------------------
const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;

  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3600);
}

// ---------------------------------------------------------
// 2. Mobile Navigation Menu
// ---------------------------------------------------------
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

function closeMobileMenu() {
  if (!menuToggle || !mainNav) return;
  mainNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
}

if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a, button').forEach((item) => {
    item.addEventListener('click', closeMobileMenu);
  });
}

// ---------------------------------------------------------
// 3. Interactive Chessboard Preview
// ---------------------------------------------------------
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const PIECE_SYMBOLS = {
  wK: '\u2654',
  wQ: '\u2655',
  wR: '\u2656',
  wB: '\u2657',
  wN: '\u2658',
  wP: '\u2659',
  bK: '\u265A',
  bQ: '\u265B',
  bR: '\u265C',
  bB: '\u265D',
  bN: '\u265E',
  bP: '\u265F',
};

const PIECE_NAMES = {
  K: 'King',
  Q: 'Queen',
  R: 'Rook',
  B: 'Bishop',
  N: 'Knight',
  P: 'Pawn',
};

function createInitialBoard() {
  return [
    ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
    ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
    ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR'],
  ];
}

const chessboardEl = document.getElementById('chessboard');
const boardStatusEl = document.getElementById('boardStatus');
const moveCounterEl = document.getElementById('moveCounter');
const flipBoardBtn = document.getElementById('flipBoardBtn');
const resetBoardBtn = document.getElementById('resetBoardBtn');

let boardState = createInitialBoard();
let selectedSquare = null;
let lastMove = null;
let isFlipped = false;
let moveCount = 0;

function toSquareName(row, col) {
  return `${FILES[col]}${8 - row}`;
}

function describePiece(code) {
  const color = code[0] === 'w' ? 'White' : 'Black';
  const name = PIECE_NAMES[code[1]] || 'Piece';
  return `${color} ${name}`;
}

function renderBoard() {
  if (!chessboardEl) return;
  chessboardEl.innerHTML = '';

  for (let displayRow = 0; displayRow < 8; displayRow++) {
    for (let displayCol = 0; displayCol < 8; displayCol++) {
      const row = isFlipped ? 7 - displayRow : displayRow;
      const col = isFlipped ? 7 - displayCol : displayCol;
      const piece = boardState[row][col];
      const squareName = toSquareName(row, col);

      const squareBtn = document.createElement('button');
      squareBtn.type = 'button';
      squareBtn.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
      squareBtn.setAttribute(
        'aria-label',
        piece ? `${squareName}, ${describePiece(piece)}` : `${squareName}, empty`
      );

      if (
        selectedSquare &&
        selectedSquare.row === row &&
        selectedSquare.col === col
      ) {
        squareBtn.classList.add('selected');
      }

      if (
        lastMove &&
        ((lastMove.from.row === row && lastMove.from.col === col) ||
          (lastMove.to.row === row && lastMove.to.col === col))
      ) {
        squareBtn.classList.add('last-move');
      }

      if (displayCol === 0) {
        const rankLabel = document.createElement('span');
        rankLabel.className = 'coord-rank';
        rankLabel.textContent = String(8 - row);
        squareBtn.appendChild(rankLabel);
      }

      if (displayRow === 7) {
        const fileLabel = document.createElement('span');
        fileLabel.className = 'coord-file';
        fileLabel.textContent = FILES[col];
        squareBtn.appendChild(fileLabel);
      }

      if (piece) {
        const pieceEl = document.createElement('span');
        pieceEl.className = `piece ${piece[0] === 'w' ? 'piece-white' : 'piece-black'}`;
        pieceEl.textContent = PIECE_SYMBOLS[piece];
        squareBtn.appendChild(pieceEl);
      }

      squareBtn.addEventListener('click', () => handleSquareClick(row, col));
      chessboardEl.appendChild(squareBtn);
    }
  }
}

function handleSquareClick(row, col) {
  const clickedPiece = boardState[row][col];

  if (!selectedSquare) {
    if (!clickedPiece) {
      if (boardStatusEl) {
        boardStatusEl.textContent = 'Select a chess piece first to make a move.';
      }
      return;
    }
    selectedSquare = { row, col };
    if (boardStatusEl) {
      boardStatusEl.textContent = `Selected ${describePiece(clickedPiece)} on ${toSquareName(row, col)}. Choose a destination square.`;
    }
    renderBoard();
    return;
  }

  // Clicking the same square cancels selection
  if (selectedSquare.row === row && selectedSquare.col === col) {
    selectedSquare = null;
    if (boardStatusEl) {
      boardStatusEl.textContent = 'Selection cleared. Click any piece to move.';
    }
    renderBoard();
    return;
  }

  const movingPiece = boardState[selectedSquare.row][selectedSquare.col];
  const fromSquare = toSquareName(selectedSquare.row, selectedSquare.col);
  const toSquare = toSquareName(row, col);

  // If clicking a friendly piece, switch selection instead of capturing own piece
  if (clickedPiece && clickedPiece[0] === movingPiece[0]) {
    selectedSquare = { row, col };
    if (boardStatusEl) {
      boardStatusEl.textContent = `Selected ${describePiece(clickedPiece)} on ${toSquare}. Choose a destination square.`;
    }
    renderBoard();
    return;
  }

  // Execute move on preview board
  boardState[row][col] = movingPiece;
  boardState[selectedSquare.row][selectedSquare.col] = null;
  lastMove = {
    from: { row: selectedSquare.row, col: selectedSquare.col },
    to: { row, col },
  };
  selectedSquare = null;
  moveCount += 1;

  const captureNote = clickedPiece ? ` (captured ${describePiece(clickedPiece)})` : '';
  if (boardStatusEl) {
    boardStatusEl.textContent = `Moved ${describePiece(movingPiece)}: ${fromSquare} \u2192 ${toSquare}${captureNote}`;
  }
  if (moveCounterEl) {
    moveCounterEl.textContent = `Moves made: ${moveCount}`;
  }

  renderBoard();
}

if (flipBoardBtn) {
  flipBoardBtn.addEventListener('click', () => {
    isFlipped = !isFlipped;
    renderBoard();
    showToast(`Board flipped to ${isFlipped ? 'Black' : 'White'} perspective.`);
  });
}

if (resetBoardBtn) {
  resetBoardBtn.addEventListener('click', () => {
    boardState = createInitialBoard();
    selectedSquare = null;
    lastMove = null;
    moveCount = 0;
    if (boardStatusEl) {
      boardStatusEl.textContent =
        'White to move — Click any piece to select and move it.';
    }
    if (moveCounterEl) {
      moveCounterEl.textContent = 'Moves made: 0';
    }
    renderBoard();
    showToast('Chessboard reset to the starting position.');
  });
}

renderBoard();

// ---------------------------------------------------------
// 4. Interactive Modal Dialogs (Play Now, Sign Up, Log In)
// ---------------------------------------------------------
const modalBackdrop = document.getElementById('modalBackdrop');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');

function openModal(title, contentNode) {
  if (!modalBackdrop || !modalTitle || !modalBody) return;
  modalTitle.textContent = title;
  modalBody.innerHTML = '';
  modalBody.appendChild(contentNode);
  modalBackdrop.hidden = false;
  modalClose?.focus();
}

function closeModal() {
  if (!modalBackdrop) return;
  modalBackdrop.hidden = true;
}

if (modalClose) {
  modalClose.addEventListener('click', closeModal);
}

if (modalBackdrop) {
  modalBackdrop.addEventListener('click', (event) => {
    if (event.target === modalBackdrop) {
      closeModal();
    }
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeModal();
    closeMobileMenu();
  }
});

function buildPlayNowContent() {
  const wrapper = document.createElement('div');
  let selectedControl = 'Rapid 10 min';

  const helper = document.createElement('p');
  helper.className = 'modal-helper';
  helper.textContent = 'Choose a time control to get matched with an opponent:';
  wrapper.appendChild(helper);

  const optionsGrid = document.createElement('div');
  optionsGrid.className = 'time-options';

  const controls = [
    { label: 'Blitz', time: '3 min' },
    { label: 'Rapid', time: '10 min' },
    { label: 'Daily', time: '1 day' },
  ];

  controls.forEach((ctrl, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `time-option${idx === 1 ? ' is-active' : ''}`;
    btn.textContent = ctrl.label;

    const sub = document.createElement('span');
    sub.textContent = ctrl.time;
    btn.appendChild(sub);

    btn.addEventListener('click', () => {
      optionsGrid.querySelectorAll('.time-option').forEach((el) => {
        el.classList.remove('is-active');
      });
      btn.classList.add('is-active');
      selectedControl = `${ctrl.label} ${ctrl.time}`;
    });

    optionsGrid.appendChild(btn);
  });

  wrapper.appendChild(optionsGrid);

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'btn btn-primary btn-lg btn-block';
  startBtn.textContent = 'Start Match';
  startBtn.addEventListener('click', () => {
    closeModal();
    showToast(`Matchmaking started for ${selectedControl}. Good luck!`);
  });
  wrapper.appendChild(startBtn);

  return wrapper;
}

function buildAuthForm(mode) {
  const form = document.createElement('form');
  form.className = 'modal-form';

  const isSignUp = mode === 'signup';

  if (isSignUp) {
    const userField = document.createElement('div');
    userField.className = 'form-field';
    const userLabel = document.createElement('label');
    userLabel.setAttribute('for', 'authUsername');
    userLabel.textContent = 'Username';
    const userInput = document.createElement('input');
    userInput.id = 'authUsername';
    userInput.type = 'text';
    userInput.required = true;
    userInput.placeholder = 'Grandmaster2026';
    userField.append(userLabel, userInput);
    form.appendChild(userField);
  }

  const emailField = document.createElement('div');
  emailField.className = 'form-field';
  const emailLabel = document.createElement('label');
  emailLabel.setAttribute('for', 'authEmail');
  emailLabel.textContent = 'Email Address';
  const emailInput = document.createElement('input');
  emailInput.id = 'authEmail';
  emailInput.type = 'email';
  emailInput.required = true;
  emailInput.placeholder = 'player@example.com';
  emailField.append(emailLabel, emailInput);
  form.appendChild(emailField);

  const passField = document.createElement('div');
  passField.className = 'form-field';
  const passLabel = document.createElement('label');
  passLabel.setAttribute('for', 'authPassword');
  passLabel.textContent = 'Password';
  const passInput = document.createElement('input');
  passInput.id = 'authPassword';
  passInput.type = 'password';
  passInput.required = true;
  passInput.minLength = 6;
  passInput.placeholder = 'At least 6 characters';
  passField.append(passLabel, passInput);
  form.appendChild(passField);

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn-primary btn-lg';
  submitBtn.textContent = isSignUp ? 'Create Free Account' : 'Log In';
  form.appendChild(submitBtn);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const emailVal = emailInput.value.trim();
    if (!emailVal) return;

    closeModal();
    if (isSignUp) {
      const usernameEl = form.querySelector('#authUsername');
      const username = usernameEl ? usernameEl.value.trim() : 'Player';
      showToast(`Welcome to ChessPlay, ${username}! Your free account is ready.`);
    } else {
      showToast(`Signed in as ${emailVal}. Ready for your next game!`);
    }
  });

  return form;
}

// ---------------------------------------------------------
// 5. Button & Card Click Handlers
// ---------------------------------------------------------
document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.getAttribute('data-action');
    if (action === 'play-now') {
      openModal('Play Online', buildPlayNowContent());
    } else if (action === 'signup') {
      openModal('Create Your Free Account', buildAuthForm('signup'));
    } else if (action === 'login') {
      openModal('Log In to ChessPlay', buildAuthForm('login'));
    } else if (action === 'play-bots') {
      showToast('Bot Arena ready — practice against adaptive AI opponents.');
    } else if (action === 'play-guest') {
      showToast('Guest session started — jump straight onto the board!');
      document.getElementById('board-preview')?.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

document.querySelectorAll('[data-feature]').forEach((button) => {
  button.addEventListener('click', () => {
    const feature = button.getAttribute('data-feature');
    showToast(`Opening ${feature} — ready to play and improve your chess.`);
  });
});

document.querySelectorAll('[data-social]').forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    const platform = link.getAttribute('data-social');
    showToast(`ChessPlay on ${platform} — community link selected.`);
  });
});
