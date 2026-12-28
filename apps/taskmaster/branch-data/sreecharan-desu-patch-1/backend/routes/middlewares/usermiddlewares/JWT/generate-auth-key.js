const jwt = require('jsonwebtoken');

const JWT_KEY = process.env.JWT_SECRET || 'replace-with-a-long-random-string';

const generate_JWT_key = (username)=>{
    const key  =  jwt.sign(username,JWT_KEY);
    return key;
}

module.exports = {
    generate_JWT_key,
    JWT_KEY
}