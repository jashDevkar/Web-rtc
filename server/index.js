import express from 'express'

import { Server } from 'socket.io'



const app = express();

const io = new Server(8001, {
    cors: true
});

const PORT = process.env.PORT || 8000;


const emailToSocketMapping = new Map();
const socketToEmailMapping = new Map();

io.on("connection", socket => {
    socket.on("room:join", data => {
        const { emailId, roomId } = data;

        emailToSocketMapping.set(emailId, socket.id);
        socketToEmailMapping.set(socket.id, emailId);
        socket.join(roomId);
        socket.broadcast.to(roomId).emit("room:new-user", { emailId, socketId: socket.id })
        socket.emit("room:joined", { emailId, roomId,socketId:socket.id });
    })




    socket.on("call:user",data=>{
        const {to,offer,fromEmail}=data;

        io.to(to).emit("incomming:call",{from:socket.id,offer:offer,fromEmail:fromEmail});
    })



    socket.on("call:accepted",data=>{
        const {to,answer}=data

        io.to(to).emit("call:accepted",{from:socket.id,answer:answer});

    })


    socket.on("peer:nego:needed",data=>{
        const {to,offer} = data;

        io.to(to).emit("peer:nego:needed",{from:socket.id,offer});
    })


    socket.on("peer:nego:done",data=>{
        const {to,answer} = data;
        io.to(to).emit("peer:nego:done",{answer,from:socket.id});
    })
})






