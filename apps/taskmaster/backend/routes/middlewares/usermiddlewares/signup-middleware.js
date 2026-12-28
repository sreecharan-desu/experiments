const {fetchAccountsByUsername,accountExistenceCheck} = require('./helperFNs/helper_functions');

const verifyUserExistence = async(req,res,next)=>{
    const {username,password}  = req.body;

    if(!(await fetchAccountsByUsername(username))){
        next()
    }else{
        res.json({msg : `Sorry, ${username} is already taken please try a newOne!`,success : false})
    }

}


module.exports = {
    verifyUserExistence,
}