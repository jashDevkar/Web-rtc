import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useSocket } from '../Providers/SocketProvider'
import { useLocation } from 'react-router-dom';
import ReactPlayer from 'react-player'
import peer from '../Providers/peer';


function Room() {

  const socket = useSocket();
  const location = useLocation();

  const [remoteEmail, setRemoteEmail] = useState(null);
  const [userEmail, setUserEmail] = useState(null);

  const [userSocket, setUserSocket] = useState(null);
  const [remoteSocket, setRemoteSocket] = useState();


  const [myStream, setMyStream] = useState(null);
  const [remoteStream, setMyRemoteStream] = useState(null);

  const myVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);




  //register as soon as new user joins in
  const handleNewUserJoined = useCallback((data) => {
    const { emailId, socketId } = data;
    console.log(emailId, "joined the room")
    setRemoteEmail(emailId);
    setRemoteSocket(socketId)

  }, [remoteEmail, remoteSocket])


  const handleIncommingCall = useCallback(async (data) => {
    const { from, offer, fromEmail } = data;
    setRemoteSocket(from);
    setRemoteEmail(fromEmail)
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true
    })



    setMyStream(stream);



    console.log("incoming message from socket", from, "email", fromEmail, "having", offer);
    const answer = await peer.getAnswer(offer);
    console.log("answer generated from", userEmail, "answer", answer);
    socket.emit("call:accepted", { to: from, answer: answer });

  }, [socket, userEmail])



  const handleCallUser = useCallback(async () => {

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true
    })



    setMyStream(stream);



    const offer = await peer.getOffer();
    if (remoteEmail) {
      console.log("calling user", remoteEmail, "with offer", offer);
    }
    socket.emit("call:user", { to: remoteSocket, offer: offer, fromEmail: userEmail });


  }, [socket, remoteSocket, remoteEmail])



  const sendStream = useCallback(() => {

    if(!myStream)return;

    for (const track of myStream.getTracks()) {
      peer.peer.addTrack(track, myStream);
    }


  }, [myStream]);

  const handleCallAccepted = useCallback(async (data) => {

    const { from, answer } = data;

    console.log("answer recieved from", from, "answer", answer);

    await peer.setLocalDescription(answer);
    sendStream()

  }, [])


  const handleTrack = useCallback((ev) => {
    const [stream] = ev.streams;
    setMyRemoteStream(stream);
  }, [])






  useEffect(() => {
    peer.peer.addEventListener("track", handleTrack);


    return () => {
      peer.peer.removeEventListener("track", handleTrack)
    }
  }, [handleTrack]);


  const handleNegotiation = useCallback(async () => {

    if (peer.peer.signalingState !== "stable") return;

    const offer = await peer.getOffer();

    console.log("negotiation needed, sending offer again from", userEmail, "to", remoteEmail, "having socket", remoteSocket);
    socket.emit("peer:nego:needed", { offer, to: remoteSocket });
  }, [remoteSocket, socket])





  const handleIncommingNegotiation = useCallback(async (data) => {
    const { from, offer } = data;

    if (from == remoteSocket) {
      console.log("recieved nego offer from", remoteEmail, "having offer", offer);

    }

    const ans = await peer.getAnswer(offer);
    socket.emit("peer:nego:done", { to: from, answer: ans });
  }, [socket])



  const handlePeerNegoDone = useCallback(async (data) => {
    const { from, answer } = data;
    if (from == remoteSocket) {
      console.log("handshake done from", remoteEmail, "having final answer", answer);
    }
    await peer.setLocalDescription(answer);
  }, [])



  useEffect(() => {
    peer.peer.addEventListener("negotiationneeded", handleNegotiation);

    return () => {
      peer.peer.removeEventListener("negotiationneeded", handleNegotiation);
    }

  }, [handleNegotiation])



  //socket listner
  useEffect(() => {
    socket.on("room:new-user", handleNewUserJoined);
    socket.on("incomming:call", handleIncommingCall);
    socket.on("call:accepted", handleCallAccepted);
    socket.on("peer:nego:needed", handleIncommingNegotiation);
    socket.on("peer:nego:done", handlePeerNegoDone);

    return () => {
      socket.off("room:new-user", handleNewUserJoined);
      socket.off("incomming:call", handleIncommingCall);
      socket.off("call:accepted", handleCallAccepted);
      socket.off("peer:nego:needed", handleIncommingNegotiation);
      socket.off("peer:nego:done", handlePeerNegoDone);
    }
  }, [socket, handleNewUserJoined, handleIncommingCall, handleCallAccepted, handleIncommingNegotiation, handlePeerNegoDone])



  useEffect(() => {
    if (myVideoRef.current && myStream) {
      myVideoRef.current.srcObject = myStream;
    }
  }, [myStream]);



  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream])



  //set userEmail
  useEffect(() => {
    setUserEmail(location.state.emailId)
    setUserSocket(location.state.socketId)

  }, [])







  return (
    <div>
      <h1>Room {userEmail}</h1>

      {remoteSocket && <div>{remoteEmail} in the room with socket id {remoteSocket}</div>}

      {remoteSocket && <button onClick={() => handleCallUser()}>Call</button>}


      {myStream && <button onClick={() => sendStream()}>send stream</button>}

      {myStream && (
        <video
          ref={myVideoRef}
          autoPlay
          muted
          playsInline
          style={{ height: '400px', width: '400px', backgroundColor: 'black' }}
        />
      )}


      {remoteStream && (
        <video
          ref={remoteVideoRef}
          autoPlay
          muted
          playsInline
          style={{ height: '400px', width: '400px', backgroundColor: 'black' }}
        />
      )}
    </div>
  )
}

export default Room