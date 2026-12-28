const jwt = require('jsonwebtoken');

const JWT_KEY = process.env.JWT_SECRET;
if (!JWT_KEY) {
  throw new Error('JWT_SECRET is not set');
}

const generate_JWT_key = (username)=>{
    const key  =  jwt.sign(username,JWT_KEY);
    return key;
}

module.exports = {
    generate_JWT_key,
    JWT_KEY
}