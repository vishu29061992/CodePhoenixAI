import type { PhoenixScore, ScoreLabel } from '../types/analysis';

/**
 * Counts the number of exported functions, constants, and classes that lack JSDoc comments.
 * An export is considered documented if the immediately preceding non-empty line ends with `* /` (JSDoc closing).
 */
export function countUndocumentedExports(source: string): number {
  const exportMatches = [...source.matchAll(/export\s+(function|const|class)\s+\w+/g)];
  
  if (exportMatches.length === 0) {
    return 0;
  }

  const lines = source.split('\n');
  let undocumentedCount = 0;

  for (const match of exportMatches) {
    const exportIndex = match.index!;
    
    // Find the line number of this export
    let currentPosition = 0;
    let exportLineNumber = 0;
    
    for (let i = 0; i < lines.length; i++) {
      const lineLength = lines[i].length + 1; // +1 for newline character
      if (currentPosition + lineLength > exportIndex) {
        exportLineNumber = i;
        break;
      }
      currentPosition += lineLength;
    }

    // Check the immediately preceding non-empty line
    let isDocumented = false;
    for (let i = exportLineNumber - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (line.length > 0) {
        // Check if this line ends with */ (JSDoc closing comment)
        if (line.endsWith('*/')) {
          isDocumented = true;
        }
        break; // Stop at the first non-empty line
      }
    }

    if (!isDocumented) {
      undocumentedCount++;
    }
  }

  return undocumentedCount;
}

/**
 * Maps a numeric score to a health label.
 * - 'Healthy' for scores >= 80
 * - 'Needs Work' for scores 50-79
 * - 'Critical' for scores < 50
 */
export function getScoreLabel(value: number): ScoreLabel {
  if (value >= 80) {
    return 'Healthy';
  }
  if (value >= 50) {
    return 'Needs Work';
  }
  return 'Critical';
}

/**
 * Computes the Phoenix Score based on bug count, suggestion count, and undocumented export count.
 * Formula: 100 - (bugs * 5) - (suggestions * 3) - (undocumented * 2), clamped to [0, 100].
 */
export function computePhoenixScore(
  bugCount: number,
  suggestionCount: number,
  undocumentedExportCount: number
): PhoenixScore {
  const value = Math.max(0, 100 - bugCount * 5 - suggestionCount * 3 - undocumentedExportCount * 2);
  const label = getScoreLabel(value);
  
  const deductions: { reason: string; points: number }[] = [];
  
  if (bugCount > 0) {
    deductions.push({
      reason: `${bugCount} bugs found`,
      points: bugCount * 5
    });
  }
  
  if (suggestionCount > 0) {
    deductions.push({
      reason: `${suggestionCount} legacy patterns found`,
      points: suggestionCount * 3
    });
  }
  
  if (undocumentedExportCount > 0) {
    deductions.push({
      reason: `${undocumentedExportCount} undocumented exports`,
      points: undocumentedExportCount * 2
    });
  }

  return {
    value,
    label,
    deductions
  };
}
