import { google } from 'googleapis';
import { env } from "../utils/env";
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import fs from 'fs';
import { learningResourceSchema } from '../models/sheets.model';

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets.readonly'];



const credentials = {
    client_email: env.GOOGLE_CLIENT_EMAIL,
    private_key: env.PRIVATE_KEY!.replace(/\\n/g, '\n'),
    client_id: env.GOOGLE_CLIENT_ID,
    project_id: env.PROJECT_ID,
    type: "service_account"
}

const supabaseUrl = env.SUPABASE_URL;
const supabaseKey = env.SUPABASE_KEY;


const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: SCOPES
})

const supabase = createClient(supabaseUrl, supabaseKey);

async function getSheetData() {
    const sheets = google.sheets({ version: 'v4', auth });
    const response = await sheets.spreadsheets.values.get({
        spreadsheetId: env.SPREADSHEET_ID,
        range: env.SHEET_RANGE
    })
    return response.data.values;
}

async function insertIntoSupabase(data: any) {
    const failedData: any = [];

    const validateData = data.map((row: any) => {
        try {
            const validateRow = learningResourceSchema.parse(row);
            return validateRow
        } catch (error: any) {
            console.error("Invalid data at row:", row);
            console.error("Validation error:", error.errors);
            failedData.push({
                row,
                error: error.errors
            });
            return null;
        }
    }).filter((row: any) => row !== null);

    const { data: insertData, error } = await supabase
        .from('learning_resources')
        .upsert(validateData, { onConflict: 'url' })
    // .select();

    if (error) {
        console.error('Error inserting data: ', error);
        failedData.push(...validateData);
    } else {
        console.log('Data inserted successfully', insertData);
    }

    if (failedData.length > 0) {
        await saveFailedJsonData(failedData);
    }
}


async function fetchAndInsertData() {
    try {


        const googleSheetData = await getSheetData();
        const datawithoutheaders = googleSheetData?.slice(1);

        const formattedData = datawithoutheaders?.map(row => ({
            title: row[0],
            description: row[1],
            url: row[2],
            image_url: row[3],
            platform: row[4],
            content_by: row[5],
            language_id: parseInt(row[6]),
            type_id: parseInt(row[7]),
            tags: row[8] ? row[8].split(',').map((tag: any) => tag.trim()) : [],
            price_id: parseInt(row[9]),
            difficulty_level_id: parseInt(row[10]),
            additional_info: row[11],
            category_id: parseInt(row[12]),
            language: row[13],
            type_name: row[14],
            price_type: row[15],
            difficulty_level: row[16]
        }))


        await insertIntoSupabase(formattedData);


    } catch (error) {
        console.error('Error fetching and inserting data: ', error);
    }


}

async function saveFailedJsonData(failedData: any) {

    const tempFolderpath = path.join(process.cwd(), 'temp');


    if (!fs.existsSync(tempFolderpath)) {
        fs.mkdirSync(tempFolderpath, { recursive: true });
    }

    const filepath = path.join(tempFolderpath, 'failed_data.json')

    let existingData = []
    if (fs.existsSync(filepath)) {
        try {
            const fileContent = fs.readFileSync(filepath, 'utf-8');
            if (fileContent.trim()) {
                existingData = JSON.parse(fileContent);
            }
        } catch (err) {
            console.error('Error reading or parsing the JSON file:', err);
        }
    }

    existingData.push(...failedData);
    fs.writeFileSync(filepath, JSON.stringify(existingData, null, 2))

    console.log('Failed data has been saved to failed_data.json');
}
export { fetchAndInsertData };
