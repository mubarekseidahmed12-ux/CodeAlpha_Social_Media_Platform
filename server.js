const express = require('express');
const mysql = require('mysql2');
const app = express();
const PORT = 4000; // ታስክ 1 ከ 3000 ጋር እንዳይጋጭ በ 4000 እንጀምረው!

app.use(express.static('public'));
app.use(express.json());

// 1. የ MySQL ዳታቤዝ ግንኙነት (muba_social_net)
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'muba_social_net'
});

db.connect((err) => {
    if (err) {
        console.error('ከማህበራዊ ሚዲያ ዳታቤዝ ጋር መገናኘት አልተቻለም:', err);
        return;
    }
    console.log('ከ muba_social_net ዳታቤዝ ጋር በተሳካ ሁኔታ ተገናኝቷል! 🚀');
});

// 2. 🔐 የተጠቃሚዎች ምዝገባ (Register)
app.post('/api/register', (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ success: false, message: "እባክዎ ሁሉንም ሳጥኖች በትክክል ይሙሉ!" });
    }

    const checkQuery = 'SELECT * FROM users WHERE email = ? OR username = ?';
    db.query(checkQuery, [email, username], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: "የዳታቤዝ ስህተት!" });
        if (results.length > 0) return res.status(400).json({ success: false, message: "ይህ ኢሜይል ወይም ዩዘርኔም ቀድሞ ተወስዷል!" });

        const insertQuery = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
        db.query(insertQuery, [username, email, password], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: "ምዝገባው አልተሳካም!" });
            res.json({ success: true, message: "ምዝገባዎ በተሳካ ሁኔታ ተጠናቋል! 👤" });
        });
    });
});

// 3. 🔑 የተጠቃሚዎች መግቢያ (Login)
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const query = 'SELECT * FROM users WHERE email = ? AND password = ?';
    db.query(query, [email, password], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: "የዳታቤዝ ስህተት!" });
        if (results.length > 0) {
            res.json({ 
                success: true, 
                message: "እንኳን ደህና መጡ!", 
                user: { id: results[0].id, username: results[0].username, email: results[0].email } 
            });
        } else {
            res.status(401).json({ success: false, message: "የገቡት ኢሜይል ወይም የይለፍ ቃል የተሳሳተ ነው!" });
        }
    });
});

// 4. 📝 አዲስ ፖስት መፃፊያ API (Create Post)
app.post('/api/posts', (req, res) => {
    const { user_id, content, image } = req.body;
    if (!user_id || !content) return res.status(400).json({ success: false, message: "ፖስት ለመፃፍ ይዘት ያስፈልጋል!" });

    const query = 'INSERT INTO posts (user_id, content, image) VALUES (?, ?, ?)';
    db.query(query, [user_id, content, image || null], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "ፖስቱን መጫን አልተቻለም!" });
        res.json({ success: true, message: "ፖስትዎ በተሳካ ሁኔታ ወጥቷል! 📢" });
    });
});

// 5. 📜 ሁሉንም ፖስቶች ከነፃፋሪው ስም አምጥቶ የሚልክ API (Get All Posts)
app.get('/api/posts', (req, res) => {
    // ከ users ሰንጠረዥ ጋር Join በማድረግ የፃፈውን ሰው ስም (username) አብረን እናመጣለን
    const query = `
        SELECT posts.*, users.username, users.profile_pic 
        FROM posts 
        JOIN users ON posts.user_id = users.id 
        ORDER BY posts.created_at DESC`;
        
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ message: "ፖስቶችን ማምጣት አልተቻለም!" });
        res.json(results);
    });
});

// 6. 💬 ለፖስት አስተያየት (Comment) መስጫ API
app.post('/api/comments', (req, res) => {
    const { post_id, user_id, comment_text } = req.body;
    if (!comment_text) return res.status(400).json({ success: false, message: "ባዶ አስተያየት መላክ አይቻልም!" });

    const query = 'INSERT INTO comments (post_id, user_id, comment_text) VALUES (?, ?, ?)';
    db.query(query, [post_id, user_id, comment_text], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "አስተያየቱን ማስቀመጥ አልተቻለም!" });
        res.json({ success: true, message: "አስተያየትዎ ተቀምጧል! 💬" });
    });
});

// 7. 🔍 የአንድን ፖስት ኮሜንቶች ብቻ ለይቶ ማምጫ API
app.get('/api/posts/:id/comments', (req, res) => {
    const postId = req.params.id;
    const query = `
        SELECT comments.*, users.username 
        FROM comments 
        JOIN users ON comments.user_id = users.id 
        WHERE comments.post_id = ? 
        ORDER BY comments.created_at ASC`;

    db.query(query, [postId], (err, results) => {
        if (err) return res.status(500).json({ message: "ኮሜንቶችን ማምጣት አልተቻለም!" });
        res.json(results);
    });
});

app.listen(PORT, () => {
    console.log(`የማህበራዊ ሚዲያ ሰርቨሩ በ http://localhost:${PORT} ላይ በተሳካ ሁኔታ ተነስቷል!`);
});