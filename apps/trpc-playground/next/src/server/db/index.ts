import mongoose from "mongoose";
// Define mongoose schemas
const todoSchema = new mongoose.Schema({
    title: {type: String},
    description: String,
    done: Boolean,
    userId: String
  });

const userSchema = new mongoose.Schema({
  username: {type: String},
  password: String,
});
  

/**
 * Todo utility.
 */
export const Todo = mongoose.models.Todo || mongoose.model('Todo', todoSchema);
  
/**
 * User utility.
 */
export const User = mongoose.models.User || mongoose.model('User', userSchema);