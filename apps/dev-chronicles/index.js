const express = require('express')
const {Admin} = require('./db/db')
const app = express()
app.use(express.json())

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.post('/add-admin', async(req, res) => {
  const { username, password } = req.body || {}
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'username and password are required' })
  }
  try {
    const otp = Math.floor(100000 + Math.random() * 900000);
    await Admin.create({ username: username.trim(), password, otp })
    res.json({ received: { username: username.trim() } })
  } catch (err) {
    console.error('Error creating admin:', err)
    res.status(500).json({ error: 'Could not create admin' })
  }
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})