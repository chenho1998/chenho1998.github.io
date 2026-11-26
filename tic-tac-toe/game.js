/*
 * Tic-tac-toe rules and an unbeatable computer player (minimax).
 * Works in the browser (window.TTT) and in Node (module.exports) for testing.
 */
(function (root) {
  'use strict';

  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6],            // diagonals
  ];

  /** Returns { winner: 'X'|'O', line: [a,b,c] }, { winner: 'draw' }, or null if the game is still going. */
  function result(board) {
    for (const line of LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return board.every(Boolean) ? { winner: 'draw' } : null;
  }

  const other = (mark) => (mark === 'X' ? 'O' : 'X');

  /**
   * Score a position from `ai`'s point of view with `turn` to move.
   * Wins score higher the sooner they happen; losses score higher the later they happen.
   */
  function minimax(board, turn, ai, depth, alpha, beta) {
    const r = result(board);
    if (r) {
      if (r.winner === 'draw') return 0;
      return r.winner === ai ? 10 - depth : depth - 10;
    }
    const maximizing = turn === ai;
    let best = maximizing ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue;
      board[i] = turn;
      const score = minimax(board, other(turn), ai, depth + 1, alpha, beta);
      board[i] = null;
      if (maximizing) { best = Math.max(best, score); alpha = Math.max(alpha, score); }
      else { best = Math.min(best, score); beta = Math.min(beta, score); }
      if (beta <= alpha) break;
    }
    return best;
  }

  /** All moves for `ai` that are tied for the best score. Every one of them is optimal. */
  function bestMoves(board, ai) {
    let best = -Infinity;
    let moves = [];
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue;
      const next = board.slice();
      next[i] = ai;
      const score = minimax(next, other(ai), ai, 1, -Infinity, Infinity);
      if (score > best) { best = score; moves = [i]; }
      else if (score === best) moves.push(i);
    }
    return moves;
  }

  /** Picks one of the optimal moves at random, so the computer doesn't play the same game every time. */
  function bestMove(board, ai, random = Math.random) {
    const moves = bestMoves(board, ai);
    return moves[Math.floor(random() * moves.length)];
  }

  const api = { LINES, result, other, bestMoves, bestMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TTT = api;
})(this);
