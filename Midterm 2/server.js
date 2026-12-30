// Exp 6: Express server serving HTML files using the fs module
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

function sendPage(res, file, status = 200) {
  fs.readFile(path.join(__dirname, 'views', file), 'utf8', (err, html) => {
    if (err) {
      return res.status(500).send('Internal Server Error');
    }
    res.status(status).type('html').send(html);
  });
}

app.get('/', (req, res) => sendPage(res, 'index.html'));
app.get('/about', (req, res) => sendPage(res, 'about.html'));
app.get('/contact', (req, res) => sendPage(res, 'contact.html'));

// Any other route
app.use((req, res) => sendPage(res, '404.html', 404));

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
