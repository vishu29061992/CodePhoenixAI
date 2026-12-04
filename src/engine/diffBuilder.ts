export type DiffLineType = 'unchanged' | 'added' | 'removed';

export interface DiffLine {
  type: DiffLineType;
  content: string;
  lineNumber: number; // 1-indexed: original position for unchanged/removed, improved position for added
}

// ---------------------------------------------------------------------------
// Myers shortest-edit-script diff (line-level)
// Reference: "An O(ND) Difference Algorithm and Its Variations" — Eugene Myers, 1986
// ---------------------------------------------------------------------------

type EditOp =
  | { type: 'equal'; aIdx: number; bIdx: number }
  | { type: 'delete'; aIdx: number }
  | { type: 'insert'; bIdx: number };

/**
 * Runs the Myers diff algorithm on two line arrays.
 * Returns a minimal edit script as a sequence of equal/delete/insert operations.
 */
function myersDiff(a: string[], b: string[]): EditOp[] {
  const n = a.length;
  const m = b.length;

  // Degenerate cases
  if (n === 0 && m === 0) return [];
  if (n === 0) return b.map((_, i) => ({ type: 'insert' as const, bIdx: i }));
  if (m === 0) return a.map((_, i) => ({ type: 'delete' as const, aIdx: i }));

  const max = n + m;
  // v maps diagonal index k (shifted by max) to the furthest x reached on diagonal k
  const v: number[] = new Array(2 * max + 1).fill(0);
  // trace[d] is a snapshot of v after processing edit distance d
  const trace: number[][] = [];

  for (let d = 0; d <= max; d++) {
    // snapshot before this iteration
    trace.push(v.slice());

    for (let k = -d; k <= d; k += 2) {
      const ki = k + max;
      let x: number;

      if (k === -d) {
        // Can only come from above (insert)
        x = v[ki + 1];
      } else if (k === d) {
        // Can only come from left (delete)
        x = v[ki - 1] + 1;
      } else if (v[ki - 1] < v[ki + 1]) {
        // Coming from above is further ahead
        x = v[ki + 1];
      } else {
        // Coming from left (delete) is further ahead
        x = v[ki - 1] + 1;
      }

      let y = x - k;

      // Extend along snake (equal lines)
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }

      v[ki] = x;

      if (x >= n && y >= m) {
        // Reached the end — backtrack to build the edit script
        return backtrack(trace, d, max, x, y);
      }
    }
  }

  return [];
}

function backtrack(
  trace: number[][],
  d: number,
  max: number,
  startX: number,
  startY: number,
): EditOp[] {
  const result: EditOp[] = [];
  let x = startX;
  let y = startY;

  for (let currentD = d; currentD >= 1; currentD--) {
    const v = trace[currentD];
    const k = x - y;
    const ki = k + max;

    // Determine which diagonal we came from
    let prevK: number;
    if (k === -currentD) {
      prevK = k + 1; // came from above (insert)
    } else if (k === currentD) {
      prevK = k - 1; // came from left (delete)
    } else if (v[ki - 1] < v[ki + 1]) {
      prevK = k + 1; // came from above (insert)
    } else {
      prevK = k - 1; // came from left (delete)
    }

    const prevX = v[prevK + max];
    const prevY = prevX - prevK;

    // Walk backwards along the snake (equal lines from (prevX,prevY) to the non-diagonal move)
    while (x > prevX + (prevK === k - 1 ? 1 : 0) && y > prevY + (prevK === k + 1 ? 0 : 0)) {
      // Simpler: the snake goes from (prevX + delta, prevY + delta) up to (x, y)
      // where delta = 1 if we came from left, 0 if from above
      break;
    }

    // Recompute: the edit move lands at (prevX + 1, prevY) [delete] or (prevX, prevY + 1) [insert]
    // After the move, the snake extends to (x, y)
    const moveEndX = prevK === k - 1 ? prevX + 1 : prevX; // after delete or insert
    const moveEndY = prevK === k - 1 ? prevY : prevY + 1;

    // Emit equal lines from (moveEndX, moveEndY) → (x, y) in forward order
    for (let ex = moveEndX, ey = moveEndY; ex < x && ey < y; ex++, ey++) {
      result.unshift({ type: 'equal', aIdx: ex, bIdx: ey });
    }

    // Emit the single non-diagonal move
    if (prevK === k - 1) {
      // delete: moved right on a
      result.unshift({ type: 'delete', aIdx: prevX });
    } else {
      // insert: moved down on b
      result.unshift({ type: 'insert', bIdx: prevY });
    }

    x = prevX;
    y = prevY;
  }

  // Remaining equal lines at the beginning
  for (let ex = 0, ey = 0; ex < x && ey < y; ex++, ey++) {
    result.unshift({ type: 'equal', aIdx: ex, bIdx: ey });
  }

  return result;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function buildDiff(original: string, improved: string): DiffLine[] {
  if (original === '' && improved === '') return [];

  const aLines = original.split('\n');
  const bLines = improved.split('\n');
  const edits = myersDiff(aLines, bLines);

  return edits.map((edit): DiffLine => {
    if (edit.type === 'equal') {
      return {
        type: 'unchanged',
        content: aLines[edit.aIdx],
        lineNumber: edit.aIdx + 1,
      };
    } else if (edit.type === 'delete') {
      return {
        type: 'removed',
        content: aLines[edit.aIdx],
        lineNumber: edit.aIdx + 1,
      };
    } else {
      return {
        type: 'added',
        content: bLines[edit.bIdx],
        lineNumber: edit.bIdx + 1,
      };
    }
  });
}
