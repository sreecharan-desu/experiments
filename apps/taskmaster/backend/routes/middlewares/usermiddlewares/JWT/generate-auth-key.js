const jwt = require('jsonwebtoken');

const JWT_KEY = process.env.JWT_SECRET;
if (!JWT_KEY) {
  throw new Error('JWT_SECRET is not set');
}

// admin tokens use their own key so a user token can't pass the admin check
const ADMIN_JWT_KEY = JWT_KEY + ':admin';

const generate_JWT_key = (username)=>{
    const key  =  jwt.sign(username,JWT_KEY);
    return key;
}

const generate_admin_JWT_key = (username)=>{
    return jwt.sign(username,ADMIN_JWT_KEY);
}

module.exports = {
    generate_JWT_key,
    generate_admin_JWT_key,
    JWT_KEY,
    ADMIN_JWT_KEY
}