// lib/fuzzySearch.ts
// Provides a zero-dependency fuzzy search engine using Levenshtein distance
// for approximate string matching. Used for product search with typo tolerance
// and relevance scoring.

export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // Substitution
          Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1) // Insertion, Deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// Computes a relevance score (0-100) for how well a query matches a target string.
// Gives higher priority to exact matches, substring matches, and individual word matching.
export function fuzzyMatchScore(query: string, target: string): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase().trim();

  if (!q || !t) return 0;

  // Highest priority: exact or substring matches.
  if (t === q) return 100;
  if (t.includes(q)) return 80 + (q.length / t.length) * 15;

  // Performs word-level matching with typo tolerance for multi-word queries.
  const qWords = q.split(/\s+/);
  const tWords = t.split(/\s+/);

  let totalScore = 0;

  for (const qWord of qWords) {
    let maxWordScore = 0;
    for (const tWord of tWords) {
      if (tWord.includes(qWord)) {
        maxWordScore = Math.max(maxWordScore, 75);
      } else {
        const dist = levenshteinDistance(qWord, tWord);
        const maxLength = Math.max(qWord.length, tWord.length);
        const similarity = 1 - dist / maxLength;

        if (similarity >= 0.5) {
          maxWordScore = Math.max(maxWordScore, Math.round(similarity * 65));
        }
      }
    }
    totalScore += maxWordScore;
  }

  return totalScore / qWords.length;
}

// Searches an array of products using fuzzy matching against title, category, SKU, and details.
// Returns results sorted by relevance, filtered to a minimum score threshold.
export function searchProductsFuzzy<
  T extends { title: string; category: string; sku?: string | null; details?: string | null }
>(products: T[], query: string, limit: number = 5): T[] {
  if (!query || !query.trim()) return [];

  const scored = products
    .map((product) => {
      // Weighted scoring to prioritize title and SKU matches.
      const titleScore = fuzzyMatchScore(query, product.title) * 1.5;
      const categoryScore = fuzzyMatchScore(query, product.category) * 1.2;
      const skuScore = product.sku ? fuzzyMatchScore(query, product.sku) * 1.4 : 0;
      const detailsScore = product.details ? fuzzyMatchScore(query, product.details) * 0.7 : 0;

      const maxScore = Math.max(titleScore, categoryScore, skuScore, detailsScore);

      return { product, score: maxScore };
    })
    .filter((item) => item.score >= 35) // Minimum threshold to exclude irrelevant results.
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.product);
}
