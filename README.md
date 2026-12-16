<<<<<<< HEAD
# WhatsApp Clone (Full-Stack)

A full-stack WhatsApp Web clone built with **React, Vite, Tailwind CSS v4, Zustand, Axios, Socket.IO Client** on the frontend and **Node.js, Express, MongoDB (Mongoose), JWT, Multer, Socket.IO** on the backend (`backend/`).

## Features
- **Authentication**: Signup, login, logout, and persistent session via JWT (`httpOnly` cookie + Bearer fallback).
- **Real-time Messaging**: 1-on-1 & Group chats via Socket.IO with live typing indicators, online/last-seen status, and sent/delivered/read ticks.
- **Rich Media & Voice Notes**: Send images, file attachments, and recorded voice messages stored on the backend (`/uploads`).
- **Message Actions**: Reply to messages, emoji picker, quick emoji reactions, copy text, delete for me / delete for everyone, pin chats, clear messages, and in-chat message search.
- **Profile Management**: Edit display name, about text, and upload avatar photo.
- **Audio & Video Calling**: WebRTC peer-to-peer calling signaled over Socket.IO.

## Run locally

1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/whatsapp-clone`), or update `backend/.env`.
2. Install dependencies:

```bash
npm install
npm --prefix backend install
```

3. Start the backend server (Terminal 1):

```bash
npm run dev:backend
```

4. Start the frontend dev server (Terminal 2):

```bash
npm run dev
```

## Demo accounts
On first startup with an empty database, sample users are seeded automatically (password: `password123`), including `alex@demo.com` and `sophia@demo.com`. You can also register new accounts on `/signup`.
=======
# whatsApp
>>>>>>> c4566796c3cdcd963ea3a6b69f39d183d4525ae6
