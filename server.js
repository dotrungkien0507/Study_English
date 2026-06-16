const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const url = require('url');
const zlib = require('zlib');
const https = require('https');

const PORT = 3000;
const HOST = '0.0.0.0';
const fsp = fs.promises;

const USERS_FILE = path.join(__dirname, 'users.json');
if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify({}));
}

const configPath = path.join(__dirname, 'API_KEY', 'config.json');
let GEMINI_API_KEY = '';

function loadConfig(isInitial = false) {
    try {
        if (fs.existsSync(configPath)) {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            if (GEMINI_API_KEY !== config.API_KEY_GENINI) {
                GEMINI_API_KEY = config.API_KEY_GENINI;
                if (!isInitial) {
                    console.log("🔄 Đã phát hiện thay đổi trong config.json. Đang cập nhật API Key...");
                    verifyGeminiKey();
                }
            }
        }
    } catch (e) {
        console.error("❌ Lỗi khi đọc file config.json:", e.message);
    }
}

// Tải cấu hình lần đầu khi khởi động
loadConfig(true);

// Theo dõi sự thay đổi của file config.json để tự động tải lại
fs.watch(path.dirname(configPath), (eventType, filename) => {
    if (filename === 'config.json' && eventType === 'change') {
        loadConfig();
    }
});

async function saveBase64Image(username, base64Data) {
    if (!base64Data || !base64Data.startsWith('data:image')) return base64Data;

    const matches = base64Data.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) return base64Data;

    let ext = matches[1];
    if (ext === 'jpeg') ext = 'jpg';
    if (ext === 'svg+xml') ext = 'svg';

    const data = Buffer.from(matches[2], 'base64');
    const uploadsDir = path.join(__dirname, 'uploads');
    await fsp.mkdir(uploadsDir, { recursive: true });
    const fileName = `img_${username}_${Date.now()}.${ext}`;
    await fsp.writeFile(path.join(uploadsDir, fileName), data);
    return `/uploads/${fileName}`;
}

/**
 * Middleware-like helper để gửi phản hồi đã được nén
 */
function sendResponse(req, res, statusCode, data, contentType = 'application/json') {
    const acceptEncoding = req.headers['accept-encoding'] || '';
    // Chuyển đổi data thành Buffer
    const body = (typeof data === 'string' || Buffer.isBuffer(data)) ? data : JSON.stringify(data);
    const buffer = Buffer.isBuffer(body) ? body : Buffer.from(body);

    res.setHeader('Content-Type', contentType);

    // Chỉ nén nếu trình duyệt hỗ trợ gzip và dữ liệu > 1024 bytes
    if (buffer.length > 1024 && acceptEncoding.includes('gzip')) {
        const compressed = zlib.gzipSync(buffer);
        res.setHeader('Content-Encoding', 'gzip');
        res.writeHead(statusCode);
        res.end(compressed);
    } else {
        res.writeHead(statusCode);
        res.end(buffer);
    }
}

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    let pathname = parsedUrl.pathname;

    // --- XỬ LÝ API (Đăng nhập, Đăng ký, Dữ liệu) ---
    if (pathname.startsWith('/api/')) {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        
        if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => body += chunk.toString());
            req.on('end', async () => {
                try {
                    const data = JSON.parse(body);
                    if (data.username) {
                        data.username = String(data.username).toLowerCase(); // Chuẩn hóa tên đăng nhập
                    }
                    const users = JSON.parse(await fsp.readFile(USERS_FILE, 'utf8'));
                    
                    if (pathname === '/api/register') {
                        if (!data.username || !data.password) {
                            res.writeHead(400); return res.end(JSON.stringify({error: 'Vui lòng nhập đủ thông tin!'}));
                        }
                        if (users[data.username]) {
                            res.writeHead(400); return res.end(JSON.stringify({error: 'Tên tài khoản đã tồn tại!'}));
                        }
                        
                        // Lưu người dùng mới
                        users[data.username] = {
                            password: data.password,
                            fullName: data.fullName || '',
                            email: data.email || ''
                        };
                        await fsp.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
                        
                        // Tạo database riêng bằng cách copy từ file mẫu data.json
                        const templatePath = path.join(__dirname, 'data.json');
                        const userDataPath = path.join(__dirname, `data_${data.username}.json`);
                        
                        if (!fs.existsSync(userDataPath)) { // Chốt chặn: KHÔNG BAO GIỜ ghi đè nếu file đã tồn tại
                            if (fs.existsSync(templatePath)) {
                                await fsp.copyFile(templatePath, userDataPath);
                            } else {
                                await fsp.writeFile(userDataPath, JSON.stringify({vocabulary: []}));
                            }
                        }
                        
                        sendResponse(req, res, 200, {success: true});
                    } else if (pathname === '/api/login') {
                        const user = users[data.username];
                        const isValid = user && (typeof user === 'string' ? user === data.password : user.password === data.password);
                        if (isValid) {
                            sendResponse(req, res, 200, {success: true});
                        } else {
                            sendResponse(req, res, 401, {error: 'Sai tài khoản hoặc mật khẩu!'});
                        }
                    } else if (pathname === '/api/add_word') {
                        if (!data.username || !data.word) {
                            return sendResponse(req, res, 400, {error: 'Dữ liệu không hợp lệ!'});
                        }
                        const userDataPath = path.join(__dirname, `data_${data.username}.json`);
                        if (fs.existsSync(userDataPath)) {
                            const userData = JSON.parse(await fsp.readFile(userDataPath, 'utf8'));
                            const newWord = data.word;
                            if (newWord.image) {
                                newWord.image = await saveBase64Image(data.username, newWord.image);
                            }
                            newWord.id = userData.vocabulary.length > 0 ? Math.max(...userData.vocabulary.map(w => w.id)) + 1 : 1;
                            userData.vocabulary.push(newWord);
                            await fsp.writeFile(userDataPath, JSON.stringify(userData, null, 2));
                            sendResponse(req, res, 200, {success: true});
                        } else {
                            sendResponse(req, res, 404, {error: 'Không tìm thấy dữ liệu người dùng'});
                        }
                    } else if (pathname === '/api/delete_word') {
                        if (!data.username || !data.id) {
                            return sendResponse(req, res, 400, {error: 'Dữ liệu không hợp lệ!'});
                        }
                        const userDataPath = path.join(__dirname, `data_${data.username}.json`);
                        if (fs.existsSync(userDataPath)) {
                            const userData = JSON.parse(await fsp.readFile(userDataPath, 'utf8'));
                            const oldWord = userData.vocabulary.find(w => w.id === data.id);
                            if (oldWord && oldWord.image && oldWord.image.startsWith('/uploads/')) {
                                const oldPath = path.join(__dirname, oldWord.image);
                                if (fs.existsSync(oldPath)) await fsp.unlink(oldPath);
                            }
                            userData.vocabulary = userData.vocabulary.filter(w => w.id !== data.id);
                            await fsp.writeFile(userDataPath, JSON.stringify(userData, null, 2));
                            sendResponse(req, res, 200, {success: true});
                        } else {
                            sendResponse(req, res, 404, {error: 'Không tìm thấy dữ liệu người dùng'});
                        }
                    } else if (pathname === '/api/edit_word') {
                        if (!data.username || !data.word || !data.word.id) {
                            return sendResponse(req, res, 400, {error: 'Dữ liệu không hợp lệ!'});
                        }
                        const userDataPath = path.join(__dirname, `data_${data.username}.json`);
                        if (fs.existsSync(userDataPath)) {
                            const userData = JSON.parse(await fsp.readFile(userDataPath, 'utf8'));
                            const index = userData.vocabulary.findIndex(w => w.id === data.word.id);
                            if (index !== -1) {
                                if (data.word.image && data.word.image.startsWith('data:image')) {
                                    data.word.image = await saveBase64Image(data.username, data.word.image);
                                    const oldWord = userData.vocabulary[index];
                                    if (oldWord.image && oldWord.image.startsWith('/uploads/')) {
                                        const oldPath = path.join(__dirname, oldWord.image);
                                        if (fs.existsSync(oldPath)) await fsp.unlink(oldPath);
                                    }
                                }
                                userData.vocabulary[index] = data.word;
                                await fsp.writeFile(userDataPath, JSON.stringify(userData, null, 2));
                                sendResponse(req, res, 200, {success: true});
                            } else {
                                sendResponse(req, res, 404, {error: 'Không tìm thấy từ vựng!'});
                            }
                        } else {
                            sendResponse(req, res, 404, {error: 'Không tìm thấy dữ liệu người dùng'});
                        }
                    } else if (pathname === '/api/change_password') {
                        if (!data.username || !data.oldPassword || !data.newPassword) {
                            return sendResponse(req, res, 400, {error: 'Vui lòng nhập đủ thông tin!'});
                        }
                        const user = users[data.username];
                        const isValid = user && (typeof user === 'string' ? user === data.oldPassword : user.password === data.oldPassword);
                        
                        if (!isValid) {
                            return sendResponse(req, res, 401, {error: 'Mật khẩu cũ không chính xác!'});
                        }
                        if (typeof user === 'string') {
                            users[data.username] = { password: data.newPassword };
                        } else {
                            users[data.username].password = data.newPassword;
                        }
                        await fsp.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
                        sendResponse(req, res, 200, {success: true});
                    } else if (pathname === '/api/change_avatar') {
                        if (!data.username || !data.avatar) {
                            return sendResponse(req, res, 400, {error: 'Dữ liệu không hợp lệ!'});
                        }
                        const user = users[data.username];
                        if (!user) {
                            return sendResponse(req, res, 404, {error: 'Người dùng không tồn tại!'});
                        }
                        
                        // Xóa ảnh cũ nếu có
                        if (user.avatar && user.avatar.startsWith('/uploads/')) {
                            const oldPath = path.join(__dirname, user.avatar);
                            if (fs.existsSync(oldPath)) await fsp.unlink(oldPath);
                        }
                        
                        const newAvatarPath = await saveBase64Image(data.username + '_avatar', data.avatar);
                        
                        if (typeof user === 'string') {
                            users[data.username] = { password: user, avatar: newAvatarPath };
                        } else {
                            users[data.username].avatar = newAvatarPath;
                        }
                        
                        await fsp.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
                        sendResponse(req, res, 200, {success: true, avatar: newAvatarPath});
                    } else if (pathname === '/api/rename_category') {
                        if (!data.username || !data.type || !data.oldName || !data.newName) {
                            return sendResponse(req, res, 400, {error: 'Dữ liệu không hợp lệ!'});
                        }
                        const userDataPath = path.join(__dirname, `data_${data.username}.json`);
                        if (fs.existsSync(userDataPath)) {
                            const userData = JSON.parse(await fsp.readFile(userDataPath, 'utf8'));
                            const categoryKey = data.type === 'topic' ? 'topic' : 'lesson';
                            
                            userData.vocabulary.forEach(word => {
                                if (word[categoryKey] === data.oldName) {
                                    word[categoryKey] = data.newName;
                                }
                            });
                            
                            await fsp.writeFile(userDataPath, JSON.stringify(userData, null, 2));
                            sendResponse(req, res, 200, {success: true});
                        } else {
                            sendResponse(req, res, 404, {error: 'Không tìm thấy dữ liệu người dùng'});
                        }
                    } else if (pathname === '/api/analyze_image') {
                        if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
                            return sendResponse(req, res, 400, { error: 'Chưa cấu hình API Key cho AI Vision.' });
                        }

                        const base64Image = data.image.split(',')[1];
                        const payload = JSON.stringify({
                            contents: [{
                                parts: [
                                    { text: "Provide a single, most accurate English word representing the primary object in this image. Output only the word, no punctuation, lowercase." },
                                    { inline_data: { mime_type: "image/jpeg", data: base64Image } }
                                ]
                            }]
                        });

                        const options = {
                            hostname: 'generativelanguage.googleapis.com',
                            path: `/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Content-Length': payload.length
                            }
                        };

                        const aiReq = https.request(options, (aiRes) => {
                            let aiBody = '';
                            aiRes.on('data', (d) => aiBody += d);
                            aiRes.on('end', () => {
                                try {
                                    const aiResult = JSON.parse(aiBody);
                                    const suggestedWord = aiResult.candidates[0].content.parts[0].text.trim().toLowerCase();
                                    sendResponse(req, res, 200, { word: suggestedWord });
                                } catch (e) {
                                    console.error("AI Error:", aiBody);
                                    sendResponse(req, res, 500, { error: 'AI không thể nhận diện được ảnh này.' });
                                }
                            });
                        });

                        aiReq.on('error', (e) => {
                            console.error(e);
                            sendResponse(req, res, 500, { error: 'Lỗi kết nối AI Service.' });
                        });

                        aiReq.write(payload);
                        aiReq.end();
                    }
                } catch (e) {
                    sendResponse(req, res, 500, {error: 'Lỗi máy chủ nội bộ'});
                }
            });
        } else if (req.method === 'GET' && pathname === '/api/data') {
            const username = String(parsedUrl.query.username || '').toLowerCase();
            const userDataPath = path.join(__dirname, `data_${username}.json`);
            if (fs.existsSync(userDataPath)) {
                const content = await fsp.readFile(userDataPath);
                sendResponse(req, res, 200, content, 'application/json');
            } else {
                sendResponse(req, res, 404, {error: 'Không tìm thấy dữ liệu'});
            }
        } else if (req.method === 'GET' && pathname === '/api/user_info') {
            const username = String(parsedUrl.query.username || '').toLowerCase();
            const users = JSON.parse(await fsp.readFile(USERS_FILE, 'utf8'));
            const user = users[username];
            if (user) {
                const avatar = typeof user === 'object' && user.avatar ? user.avatar : 'https://ui-avatars.com/api/?name=' + username + '&background=random';
                const fullName = typeof user === 'object' && user.fullName ? user.fullName : username;
                sendResponse(req, res, 200, { avatar, fullName });
            } else {
                sendResponse(req, res, 404, {error: 'Không tìm thấy'});
            }
        }
        return; // Dừng tại đây, không tìm file HTML/CSS bên dưới
    }

    // --- XỬ LÝ TRẢ VỀ FILE GIAO DIỆN ---
    let reqUrl = pathname === '/' ? '/index.html' : pathname;
    let filePath = path.join(__dirname, reqUrl);

    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = MIME_TYPES[extname] || 'application/octet-stream';

    try {
        const content = await fsp.readFile(filePath);
        sendResponse(req, res, 200, content, contentType);
    } catch (error) {
        if (error.code === 'ENOENT') {
            sendResponse(req, res, 404, `Loi 404: Khong tim thay file ${reqUrl}`, 'text/plain');
        } else {
            sendResponse(req, res, 500, `Loi Server: ${error.code}`, 'text/plain');
        }
    }
});

/**
 * Kiểm tra tính hợp lệ của Gemini API Key
 */
async function verifyGeminiKey() {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
        console.warn("⚠️  Cảnh báo: GEMINI_API_KEY chưa được cấu hình hoặc để mặc định trong config.json. Tính năng AI Vision sẽ không hoạt động.");
        return;
    }

    const options = {
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models?key=${GEMINI_API_KEY}`,
        method: 'GET'
    };

    const req = https.request(options, (res) => {
        if (res.statusCode === 200) {
            console.log("✅ Gemini API Key hợp lệ. Tính năng AI Vision đã sẵn sàng.");
        } else {
            console.error(`❌ Gemini API Key không hợp lệ hoặc hết hạn (Status: ${res.statusCode}). Vui lòng kiểm tra lại file API_KEY/config.json.`);
        }
    });

    req.on('error', (e) => {
        console.error("❌ Không thể kết nối đến Google AI Studio để xác thực Key:", e.message);
    });

    req.end();
}

server.listen(PORT, HOST, () => {
    const localUrl = `http://localhost:${PORT}/`;
    console.log(`🚀 Local server đang chạy tại: ${localUrl}`);
    
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                console.log(`📱 Truy cập qua WiFi (Điện thoại/Máy tính khác): http://${iface.address}:${PORT}/`);
            }
        }
    }

    console.log(`👉 Nhấn Ctrl + C để dừng server.`);

    // Kiểm tra API Key ngay khi khởi động
    verifyGeminiKey();

    // Tự động mở trình duyệt
    const openCommand = process.platform === 'win32' ? 'start' : process.platform === 'darwin' ? 'open' : 'xdg-open';
    exec(`${openCommand} ${localUrl}`);
});