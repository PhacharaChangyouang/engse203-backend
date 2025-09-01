// server.js
const express = require('express');
require('dotenv').config(); // << เพิ่มบรรทัดนี้ที่ด้านบน
const PORT = process.env.PORT || 3002;

const app = express();
const APP_NAME = process.env.APP_NAME;
const cors = require('cors'); // << เพิ่มImport corsมา

const helmet = require('helmet'); // << อันนี้เพิ่มความปลอดภัน
const Joi = require('joi'); // << เพิ่มยามเฝ้าประตู
const http = require('http'); // << Import http ของ Node
const { Server } = require("socket.io"); // << Import Server จาก socket.io


const server = http.createServer(app); // << สร้าง server ด้วย http
const io = new Server(server, { // << ผูก socket.io กับ http server
    cors: { origin: "*" } // อนุญาตการเชื่อมต่อจากทุกที่
});
app.use(express.json());
app.use(cors());
app.get('/', (req, res) => {
  res.send(`<h1>Hello from ${APP_NAME}!</h1>`);
});

app.get('/api/data', (req, res) => {
    res.json({ message: 'This data is open for everyone!' });
});
app.use(helmet()); // << เพิ่มบรรทัดนี้: ใส่เกราะป้องกัน!
app.use(cors());


const userSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    password: Joi.string().pattern(new RegExp('^[a-zA-Z0-9]{3,30}$')).required(),
    birth_year: Joi.number().integer().min(1900).max(new Date().getFullYear())
});
// Route สำหรับสร้าง user
app.post('/api/users', (req, res) => {
    const { error, value } = userSchema.validate(req.body);

    if (error) {
        // ถ้าข้อมูลไม่ถูกต้อง ส่ง 400 Bad Request กลับไปพร้อมรายละเอียด
        return res.status(400).json({ message: 'Invalid data', details: error.details });
    }

    // ถ้าข้อมูลถูกต้อง
    console.log('Validated data:', value);
    res.status(201).json({ message: 'User created successfully!', data: value });
});
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// จัดการ Event เมื่อมีคนเชื่อมต่อเข้ามา
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // เมื่อได้รับ event 'chat message' จาก client
    socket.on('chat message', (msg) => {
        console.log('message: ' + msg);
        // ส่ง event 'chat message' กลับไปให้ client ทุกคนที่เชื่อมต่ออยู่
        io.emit('chat message', `[${socket.id} says]: ${msg}`);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

server.listen(PORT, () => {
    console.log(`🚀 Server with WebSocket running on http://localhost:${PORT}`);
});
