const port = process.env.PORT || 3000
const http = require('http');
const fsp = require('fs/promises');
const url = require('url');
const fs = require('fs')
const console = require('console');
const uuid = require('crypto')

const INDEX_FILE = './example.html'
const DATA_LIST_FILE = './data_input_output/dataStored.json';

async function readDataFile(datalistFile) {
    try {
        return await fsp.readFile(datalistFile, 'utf8');
    } catch (err) {
        console.error(err);
        return [];
    }
}



async function writeOrAppendDataFile(datalistFile, data) {

    let fileContent = await readDataFile(datalistFile);
    let dataListData;
    try {
         dataListData = JSON.parse(fileContent);
         if (!Array.isArray(dataListData)) {
            dataListData = []; // Force array if file contains something else
        }
    } catch (error) {
        dataListData = [];
    }
    let jsD = JSON.parse(data);
    let sequence = 0;

    // If no ID, generate one (new entry)
    if (!jsD.id) {
        jsD.id = uuid.randomUUID();
    }
    dataListData.map((ent)=>ent.id ? ent:{...ent,id: uuid.randomUUID()})
    // Check if entry exists
    const index = dataListData.findIndex(ent => ent.id === jsD.id);

    if (index !== -1) {
        // Update existing entry
        dataListData[index] = { ...dataListData[index], ...jsD };
    } else {
        // Add new entry
        dataListData.push(jsD);
    }

    // Save updated list
    await fsp.writeFile(datalistFile, JSON.stringify(dataListData, null, 2));

    console.log("Finished writing");
    return 1;
}


function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
}

function validateEntry(entry) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        return ['Body must be a JSON object.'];
    }

    const problems = [];
    const name = entry.name;
    const email = entry.email;

    if (typeof name !== 'string' || name.trim() === '') {
        problems.push('Field "name" is required.');
    } else if (name.trim().length > 100) {
        problems.push('Field "name" must be 100 characters or fewer.');
    }

    if (typeof email !== 'string' || email.trim() === '') {
        problems.push('Field "email" is required.');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        problems.push('Field "email" is not a valid email address.');
    }

    if (entry.gotAdmission !== undefined && !['Yes', 'No', 'on'].includes(entry.gotAdmission)) {
        problems.push('Field "gotAdmission" must be "Yes" or "No".');
    }

    return problems;
}


const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url);
    const pathName = parsedUrl.path;
    const queryUrl = parsedUrl.query;

    if (req.method === 'GET' && req.url === '/') {
        // Await the file BEFORE writing anything, so the HTML is complete
        // and the doctype stays first in the response body.
        const html = await readDataFile(INDEX_FILE);
        console.log(`${req.method} ${req.url} -> path: ${pathName}, query: ${queryUrl}`);

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
    }
    if (req.method === 'GET' && req.url === '/showSubmittedData') {
        // Await the file BEFORE writing anything, so the HTML is complete
        // and the doctype stays first in the response body.
        const jsonSubmittedDetails = await readDataFile(DATA_LIST_FILE);
        const jsonSubDe = JSON.parse(jsonSubmittedDetails);

        res.writeHead(200, { 'Content-Type': 'application/json; ' });
        res.end(jsonSubmittedDetails);
        return;
    }
    if (req.method === 'POST' && req.url === '/api/submit') {
        let body = '';
        console.log('in post');
        req.on('data', (chunk) => {
            body += chunk;
        })
        req.on('end', async () => {
            console.log(`Data has been collected: ${body}`);

            let jsData;
            try {
                jsData = JSON.parse(body);
            } catch (err) {
                console.error(`Invalid JSON body: ${err.message}`);
                sendJson(res, 400, { success: false, error: 'Request body is not valid JSON.' });
                return;
            }

            const problems = validateEntry(jsData);
            if (problems.length) {
                console.error(`Validation failed: ${problems.join(' ')}`);
                sendJson(res, 400, { success: false, error: problems.join(' ') });
                return;
            }

            try {
                await writeOrAppendDataFile(DATA_LIST_FILE, body);
                console.log('file has been updated');
                sendJson(res, 200, { success: true });
            } catch (err) {
                console.error('Failed to save entry:', err);
                sendJson(res, 500, { success: false, error: 'Could not save the entry.' });
            }
        })
        return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found..');
});

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}/`);
});
