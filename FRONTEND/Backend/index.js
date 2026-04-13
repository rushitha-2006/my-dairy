const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const mysql = require('mysql2');

const app = express();
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Chitti@12345',
    database: 'myDiary'
});

connection.connect((err) => {
    if (err) {
        console.error('DB Connection FAILED:', err.message);
        return;
    }
    console.log('Connected to database SUCCESSFULLY');
});


app.get('/', (req, res) => {
    res.status(200).json({ message: 'Successfully Connected' });
});

app.post('/registerUser', async (req, res) => {
    const { email, Password } = req.body;
    console.log('Register request:', req.body);

    if (!email || !Password) {
        return res.status(400).json({ message: 'Email and Password are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(Password, 10);
        connection.query(
            'INSERT INTO Users (EmailID, hashedPassword) VALUES (?, ?)',
            [email, hashedPassword],
            (error, results) => {
                if (error) {
                    console.error('Register DB ERROR:', error.message);
                    return res.status(500).json({ message: error.message });
                }
                res.status(200).json({ message: 'User Registered Successfully' });
            }
        );
    } catch (error) {
        console.error('Register CATCH ERROR:', error.message);
        res.status(500).json({ message: error.message });
    }
});

app.post('/userLogin', async (req, res) => {
    const { email, password } = req.body;
    console.log('Login request:', req.body);

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        connection.query(
            'SELECT UserID, hashedPassword FROM Users WHERE EmailID = ?',
            [email],
            async (error, results) => {
                if (error) {
                    console.error('Login DB ERROR:', error.message);
                    return res.status(500).json({ message: error.message });
                }

                if (results.length === 0) {
                    return res.status(404).json({ message: 'User not found' });
                }

                const { UserID, hashedPassword } = results[0];
                const isMatch = await bcrypt.compare(password, hashedPassword);

                if (isMatch) {
                    res.status(200).json({ message: 'Login successful', userID: UserID });
                } else {
                    res.status(401).json({ message: 'Invalid credentials' });
                }
            }
        );
    } catch (error) {
        console.error('Login CATCH ERROR:', error.message);
        res.status(500).json({ message: error.message });
    }
});

app.post('/newPost', async (req, res) => {
    const { postTittle, postDescription, userID } = req.body;
    console.log('New post request:', req.body);

    if (!postTittle || !postDescription) {
        return res.status(400).json({ message: 'Title and Description are required' });
    }

    if (!userID) {
        return res.status(400).json({ message: 'User ID is required' });
    }

    try {
        connection.query(
            'INSERT INTO Posts (UserID, postTittle, postDescription) VALUES (?, ?, ?)',
            [userID, postTittle, postDescription],
            (error, results) => {
                if (error) {
                    console.error('NewPost DB ERROR:', error.message);
                    return res.status(500).json({ message: error.message });
                }
                res.status(200).json({ message: 'Post saved successfully' });
            }
        );
    } catch (error) {
        console.error('NewPost CATCH ERROR:', error.message);
        res.status(500).json({ message: error.message });
    }
});

// GET all posts for a user
app.get('/getPosts', (req, res) => {
    const { userID } = req.query;
    console.log('Get posts request for userID:', userID);

    if (!userID) {
        return res.status(400).json({ message: 'User ID is required' });
    }

    connection.query(
        'SELECT PostID, postTittle, postDescription FROM Posts WHERE UserID = ? ORDER BY PostID DESC',
        [userID],
        (error, results) => {
            if (error) {
                console.error('GetPosts DB ERROR:', error.message);
                return res.status(500).json({ message: error.message });
            }
            res.status(200).json({ posts: results });
        }
    );
});

// NEW: GET single post by PostID
app.get('/getPost', (req, res) => {
    const { postID } = req.query;
    console.log('Get single post request for postID:', postID);

    if (!postID) {
        return res.status(400).json({ message: 'Post ID is required' });
    }

    connection.query(
        'SELECT PostID, postTittle, postDescription FROM Posts WHERE PostID = ?',
        [postID],
        (error, results) => {
            if (error) {
                console.error('GetPost DB ERROR:', error.message);
                return res.status(500).json({ message: error.message });
            }

            if (results.length === 0) {
                return res.status(404).json({ message: 'Post not found' });
            }

            res.status(200).json({ post: results[0] });
        }
    );
});

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});