// test.js
import { handler } from './index.js';
import dotenv from 'dotenv';

dotenv.config(); // Load environment variables from .env

handler()
  .then((result) => {
    console.log('Lambda Result:', result);
  })
  .catch((error) => {
    console.error('Error:', error);
  });
