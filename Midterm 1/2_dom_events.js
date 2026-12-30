// Exp 1.2: Simulate DOM-like event handling using events
const EventEmitter = require('events');

class Element extends EventEmitter {
  constructor(id) {
    super();
    this.id = id;
  }
  addEventListener(type, handler) {
    this.on(type, handler);
  }
  removeEventListener(type, handler) {
    this.off(type, handler);
  }
  dispatchEvent(type) {
    this.emit(type, { type, target: this.id });
  }
}

const button = new Element('submitBtn');

function handleClick(event) {
  console.log(`${event.type} event on #${event.target}`);
}

button.addEventListener('click', handleClick);
button.addEventListener('mouseover', (e) => console.log(`Mouse is over #${e.target}`));
button.once('focus', (e) => console.log(`#${e.target} focused (runs only once)`));

button.dispatchEvent('mouseover');
button.dispatchEvent('click');
button.dispatchEvent('focus');
button.dispatchEvent('focus'); // ignored

button.removeEventListener('click', handleClick);
button.dispatchEvent('click'); // no output, listener removed
console.log('Click listeners left:', button.listenerCount('click'));
