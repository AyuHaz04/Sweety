import 'dotenv/config';
import { app } from './app.js';
app.listen(process.env.PORT || 4000, () => console.log('API on port', process.env.PORT || 4000));
