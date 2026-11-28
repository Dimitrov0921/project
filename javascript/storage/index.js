// 1. Class definition
class Person {
  constructor(name, age) {
    this.name = name;
    this.age = age;
  }

  describe() {
    return `${this.name} is ${this.age} years old.`;
  }
}

// 2. Conditionals (if, else if, else)
function checkAgeCategory(age) {
  if (age < 13) {
    return "child";
  } else if (age < 20) {
    return "teenager";
  } else {
    return "adult";
  }
}

// 3. Loops (for, while, for...of)
function runLoops() {
  const lines = [];

  // Standard for loop
  for (let i = 1; i <= 3; i++) {
    lines.push(`for loop count: ${i}`);
  }

  // While loop
  let countdown = 2;
  while (countdown > 0) {
    lines.push(`while countdown: ${countdown}`);
    countdown--;
  }

  // For...of loop
  const fruits = ["apple", "banana", "cherry"];
  for (const fruit of fruits) {
    lines.push(`fruit: ${fruit}`);
  }

  return lines;
}

// 4. Main function hooked to DOM
function executeDemo() {
  const outputEl = document.getElementById("out");
  const user = new Person("Alice", 25);
  const category = checkAgeCategory(user.age);
  const loopResults = runLoops();

  outputEl.innerText = [
    `User: ${user.describe()}`,
    `Category: ${category}`,
    "--- Loop Results ---",
    ...loopResults
  ].join("\n");
}

document.getElementById("run-btn").addEventListener("click", executeDemo);
