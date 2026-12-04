import type { Rule } from '../../types/analysis';

export const MOD_RULES: Rule[] = [
  {
    id: 'MOD-001',
    name: 'var → const/let',
    rationale:
      'var has function scope and hoisting behavior that frequently leads to subtle bugs. Replacing it with const (for values that never change) or let (for values that do) gives predictable block scoping and makes intent clear.',
    pattern: 'var declaration that can be replaced with const or let',
    semanticallySafe: true,
    explanation: {
      en: 'Replace var with const (if the value is never reassigned) or let (if it is) for predictable block scoping.',
      hi: 'var को const (यदि मान कभी पुनः नहीं दिया गया) या let (यदि दिया गया है) से बदलें, ब्लॉक स्कोपिंग के लिए।',
    },
  },
  {
    id: 'MOD-002',
    name: 'Function Expression → Arrow Function',
    rationale:
      'Traditional function expressions capture their own this, which causes well-known bugs when used as callbacks. Arrow functions inherit this from the enclosing lexical scope and have terser syntax, reducing both code and cognitive overhead.',
    pattern:
      'function expression that is not a constructor and does not use this or arguments',
    semanticallySafe: true,
    explanation: {
      en: 'Arrow functions have cleaner syntax and lexically bind this, reducing common bugs with callbacks.',
      hi: 'एरो फ़ंक्शन में स्वच्छ सिंटैक्स होता है और this को लेक्सिकली बाइंड करता है, जो कॉलबैक के साथ सामान्य बग को कम करता है।',
    },
  },
  {
    id: 'MOD-003',
    name: 'Callback → async/await',
    rationale:
      'Nested .then() chains create deeply indented "callback pyramids" that are hard to read and hard to handle errors in uniformly. async/await flattens the control flow to look synchronous, making error handling with try/catch straightforward.',
    pattern:
      '.then(function or .then(( pattern indicating Promise callback chains',
    semanticallySafe: true,
    explanation: {
      en: 'async/await makes asynchronous code read like synchronous code, improving readability and error handling.',
      hi: 'async/await असंकालिक कोड को समकालिक कोड की तरह पढ़ने योग्य बनाता है, पठनीयता और त्रुटि हैंडलिंग में सुधार करता है।',
    },
  },
  {
    id: 'MOD-004',
    name: 'prototype Class → ES6 Class',
    rationale:
      'Manually assigning methods to Constructor.prototype is verbose, easy to get wrong (forgetting new, losing the prototype chain), and unfamiliar to developers trained on modern JavaScript. ES6 class syntax is concise, declarative, and directly supported by documentation generators and IDEs.',
    pattern:
      '.prototype.functionName = function pattern for class method definition',
    semanticallySafe: true,
    explanation: {
      en: 'ES6 class syntax is clearer, more concise, and better supported by modern tooling and documentation generators.',
      hi: 'ES6 class सिंटैक्स अधिक स्पष्ट, संक्षिप्त है और आधुनिक टूलिंग और दस्तावेज़ीकरण जेनरेटर द्वारा बेहतर समर्थित है।',
    },
  },
  {
    id: 'MOD-005',
    name: 'String Concatenation → Template Literal',
    rationale:
      'String concatenation with + requires careful quoting and becomes hard to read with more than one or two interpolated values. Template literals embed expressions directly in the string using ${}, eliminating quoting errors and improving readability.',
    pattern:
      'string literal + variable/expression concatenation',
    semanticallySafe: true,
    explanation: {
      en: 'Template literals are more readable and less error-prone than string concatenation, especially with multiple variables.',
      hi: 'टेम्पलेट लिटरल स्ट्रिंग संयोजन की तुलना में अधिक पठनीय और कम त्रुटि-प्रवण हैं, विशेष रूप से कई चरों के साथ।',
    },
  },
  {
    id: 'MOD-006',
    name: 'arguments → Rest Parameters',
    rationale:
      "The arguments object is an array-like but not a real array, so array methods cannot be called on it directly. It is also unavailable inside arrow functions. Rest parameters (...args) produce a real Array, work in all function types, and make variadic signatures explicit in the function signature.",
    pattern: 'arguments object usage inside function bodies',
    semanticallySafe: true,
    explanation: {
      en: 'Rest parameters (...args) are explicit, work with arrow functions, and are compatible with array methods unlike arguments.',
      hi: 'रेस्ट पैरामीटर (...args) स्पष्ट हैं, एरो फ़ंक्शन के साथ काम करते हैं, और arguments के विपरीत array मेथड्स के साथ संगत हैं।',
    },
  },
];
