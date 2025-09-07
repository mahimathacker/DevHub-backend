import cron from 'node-cron';
import { fetchAndInsertData } from '../handlers/sheets.handler';

const insertDataFromSheet = () => {
    cron.schedule('0 0 * * *', async () => {
        console.log('Fetching and inserting data from Google Sheet');
        await fetchAndInsertData();
    });
}
export { insertDataFromSheet };

