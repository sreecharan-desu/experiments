const jwt = require('jsonwebtoken');
const { JWT_KEY } = require('../usermiddlewares/JWT/generate-auth-key');
const { Admin } = require('../../../db/db');


const auth_admin = async (req,res,next)=>{
    const authorization = req.headers.authorization;
    if(!authorization){
        return res.status(401).json({
            msg : 'Authorization failed (No token provided)',
            success : false
        })
    }
    const token = authorization.split(' ')[1];

    let payload;
    try{
        payload = jwt.verify(token,JWT_KEY);
    }catch(e){
        return res.json({
            msg : 'Authorization failed (Invalid token)'
        })
    }

    // User tokens are signed with the same key, so only accept tokens issued by admin signin
    if(!payload || typeof payload !== 'object' || payload.role !== 'admin'){
        return res.status(403).json({
            msg : 'Authorization failed (Admin access required)',
            success : false
        })
    }

    try{
        const admin = await Admin.findOne({ Username: payload.username });
        if(!admin){
            return res.status(403).json({
                msg : 'Authorization failed (Admin access required)',
                success : false
            })
        }
    }catch(e){
        return res.status(500).json({ msg : 'Internal server error', success : false })
    }
    next();
}


module.exports = {
    auth_admin
}
