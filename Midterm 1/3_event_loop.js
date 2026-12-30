// Exp 1.3: Visualize the event loop
const fs = require('fs');

console.log('1. Start (synchronous)');

setTimeout(() => console.log('setTimeout (timers phase)'), 0);
setImmediate(() => console.log('setImmediate (check phase)'));
process.nextTick(() => console.log('process.nextTick (runs before the event loop starts)'));
Promise.resolve().then(() => console.log('Promise.then (microtask)'));

// Inside an I/O callback, setImmediate always runs before setTimeout
fs.readFile(__filename, () => {
  console.log('--- inside I/O callback ---');
  setTimeout(() => console.log('I/O: setTimeout'), 0);
  setImmediate(() => console.log('I/O: setImmediate'));
  process.nextTick(() => console.log('I/O: nextTick'));
});

console.log('2. End (synchronous)');
