import React, { useCallback, useEffect, useState } from 'react'
import './homePage.css'
import { useSocket } from '../Providers/SocketProvider'
import { Navigate, useNavigate } from 'react-router-dom'

function HomePage() {

    const [emailId, setEmailId] = useState("")
    const [roomId, setRoomId] = useState("")

    const navigate = useNavigate()
    const socket = useSocket();


    const handleJoin = useCallback(({ roomId, emailId, socketId }) => {
        console.log("successfully joined the room", emailId, roomId)
        navigate(`/room/${roomId}`, {
            state: {
                emailId: emailId,
                socketId: socketId
            }

        })
    }, [])



    useEffect(() => {
        socket.on('room:joined', handleJoin)

        return () => {
            socket.off('room:joined', handleJoin)
        }
    }, [socket])


    const handleSumit = useCallback(() => {

        socket.emit("room:join", { emailId: emailId, roomId: roomId });

    }, [emailId, socket, roomId])


    return (
        <div className='home-page-container'>
            <div className='input-container'>

                <input placeholder='Enter email' type='email' onChange={(e) => setEmailId(e.target.value)} />
                <input placeholder='Enter room id' type='text' onChange={(e) => setRoomId(e.target.value)} />
                <button onClick={() => handleSumit()}>Submit</button>

            </div>
        </div>
    )
}

export default HomePage