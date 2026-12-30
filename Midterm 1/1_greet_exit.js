// Exp 1.1: Custom EventEmitter that triggers "greet" and "exit"
const EventEmitter = require('events');

class MyEmitter extends EventEmitter {}
const emitter = new MyEmitter();

emitter.on('greet', (name) => {
  console.log(`Hello, ${name}! Welcome to Node.js.`);
});

emitter.on('exit', () => {
  console.log('Goodbye! Exiting the program.');
});

emitter.emit('greet', 'Student');
emitter.emit('exit');
