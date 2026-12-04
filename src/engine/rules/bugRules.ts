import type { Rule } from '../../types/analysis';

export const BUG_RULES: Rule[] = [
  {
    id: 'BUG-001',
    name: 'Unused Variable',
    rationale:
      'Unused variables bloat the codebase, confuse readers, and can hide mistakes where the developer intended to use a value but never did.',
    pattern:
      'Variable declared with var/let/const but never referenced thereafter in the same scope',
    explanation: {
      en: 'This variable is declared but never used. Remove it or use it to avoid confusion.',
      hi: 'यह वेरिएबल घोषित किया गया है लेकिन कभी उपयोग नहीं किया गया। भ्रम से बचने के लिए इसे हटाएं या उपयोग करें।',
    },
  },
  {
    id: 'BUG-002',
    name: 'Loose Equality',
    rationale:
      "JavaScript's == and != operators perform type coercion before comparing, which produces surprising results (e.g. 0 == false is true). Strict equality === and !== skip coercion and make intent explicit.",
    pattern: 'Use of == or != instead of === or !==',
    explanation: {
      en: 'Using == or != can cause unexpected type coercion. Use === or !== for strict equality checks.',
      hi: '== या != का उपयोग अप्रत्याशित प्रकार रूपांतरण का कारण बन सकता है। सख्त समानता जांच के लिए === या !== का उपयोग करें।',
    },
  },
  {
    id: 'BUG-003',
    name: 'Unhandled Promise',
    rationale:
      'A Promise chain that has .then() but no .catch() will silently swallow rejections, making failures invisible and hard to debug in production.',
    pattern: '.then() call without a corresponding .catch() for error handling',
    explanation: {
      en: 'This Promise chain lacks error handling. Add a .catch() to handle potential rejections.',
      hi: 'इस Promise श्रृंखला में त्रुटि हैंडलिंग का अभाव है। संभावित अस्वीकृतियों को संभालने के लिए .catch() जोड़ें।',
    },
  },
  {
    id: 'BUG-004',
    name: 'var in Function Scope',
    rationale:
      'var is hoisted to the top of its containing function and leaks out of block-level constructs like if or for, often causing variables to hold values the developer did not intend. let and const are block-scoped and behave more predictably.',
    pattern:
      'Use of var keyword which has function scope and hoisting behavior',
    explanation: {
      en: 'var has function scope and is hoisted, which can cause subtle bugs. Use let or const instead.',
      hi: 'var का फ़ंक्शन स्कोप है और यह होइस्ट होता है, जो सूक्ष्म बग का कारण बन सकता है। इसके बजाय let या const का उपयोग करें।',
    },
  },
  {
    id: 'BUG-005',
    name: 'Unreachable Code',
    rationale:
      'Statements placed after a return or throw in the same block can never execute. Their presence usually indicates a logic error — either the return/throw is misplaced, or the extra statements were meant to run conditionally.',
    pattern:
      'Code statements appearing after return or throw in the same block',
    explanation: {
      en: 'This code will never execute because it follows a return or throw statement. Remove it to avoid confusion.',
      hi: 'यह कोड कभी निष्पादित नहीं होगा क्योंकि यह return या throw स्टेटमेंट के बाद है। भ्रम से बचने के लिए इसे हटाएं।',
    },
  },
  {
    id: 'BUG-006',
    name: 'Console in Production',
    rationale:
      'console.* calls left in production code can expose sensitive data in browser dev-tools, pollute logs, and slow down rendering in tight loops. A dedicated logging library with configurable levels should be used instead.',
    pattern: 'console.log/warn/error/debug/info calls left in production code',
    explanation: {
      en: 'Console statements should be removed before production deployment. Use a proper logging library instead.',
      hi: 'उत्पादन परिनियोजन से पहले console स्टेटमेंट हटाए जाने चाहिए। इसके बजाय एक उचित लॉगिंग लाइब्रेरी का उपयोग करें।',
    },
  },
];
