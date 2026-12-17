import express from 'express'
import app from './api/index.js'
app.use(express.static('dist'))
app.get('/{*path}', (req, res) => res.sendFile('dist/index.html', { root: process.cwd() }))
app.listen(process.env.PORT || 3000, () =>
  console.log('Festival listening on port', process.env.PORT || 3000),
)
