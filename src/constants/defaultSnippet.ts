export const DEFAULT_SNIPPET = `// Welcome to Code Phoenix AI 🔥
// This sample demonstrates detectable patterns.
// Click "Analyze Code" to see it in action.

var userName = "developer";
var score = 0;

function greetUser(name) {
  if (name == null) {
    console.log("No name provided");
    return;
  }
  var greeting = "Hello, " + name + "! Welcome back.";
  console.log(greeting);
  return greeting;
  score = score + 1; // unreachable
}

const fetchProfile = function(userId) {
  return fetch('/api/profile/' + userId)
    .then(function(response) {
      return response.json();
    });
};

function processArgs() {
  var items = Array.from(arguments);
  return items.map(function(item) {
    return item.toString();
  });
}

MyClass.prototype.render = function() {
  return "<div>" + this.name + "</div>";
};

export function formatName(first, last) {
  return first + " " + last;
}

export const APP_VERSION = "1.0.0";
`;
